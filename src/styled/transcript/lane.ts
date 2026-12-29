import type { SubagentChunkData } from "../../types";
import type { AgentTranscript } from "../../types/transcript";
import { stripCitationMarkers } from "../../utils/citations";
import { humanizeToolName } from "../reasoning/tool-label";
import { specialistCalls, type WorkUnit } from "./flow";
import type { ActivityLabels } from "./labels";
import { plainText, sentences } from "./plain-text";
import { stepKind } from "./step-kind";
import type { ToolActivity } from "./ToolActivity";

/** A running step says how long it has been only once that is worth knowing. */
export const LONG_STEP_SECONDS = 20;

export type RunStatus = AgentTranscript["status"];
export type LaneStatus = "queued" | "running" | "waiting" | "done" | "failed" | "interrupted";

export function laneStatus(unit: WorkUnit, run: RunStatus, activity?: ToolActivity): LaneStatus {
	if (activity) return activity.status;
	if (unit.kind === "tool" ? unit.chunk.success === false : unit.data.status === "failed") return "failed";
	if (unit.finished) return "done";
	if (run === "waiting") return "waiting";
	if (run !== "running") return "interrupted";
	if (unit.kind === "tool" && unit.chunk.status !== "executing" && unit.startedAt == null) return "queued";
	return "running";
}

/** Seconds a unit ran, live against `now` while it runs. */
export function laneSeconds(unit: WorkUnit, status: LaneStatus, now: number): number | undefined {
	if (unit.startedAt != null) {
		const end = unit.endedAt ?? (status === "running" ? now : undefined);
		if (end != null && end >= unit.startedAt) return (end - unit.startedAt) / 1000;
	}
	const ms = unit.kind === "subagent" ? unit.data.durationMs : undefined;
	return ms != null && ms > 0 ? ms / 1000 : undefined;
}

/**
 * The one-line reason a failed step shows on its row. A tool result opens with
 * the citation key the model cites it by (`[ref:create_artifact_1]`) and the
 * executor wraps a refusal as "Tool execution failed: Tool 'x' failed: ...";
 * neither is for a reader, so the row skips both and shows the refusal itself
 * (V4-BUG-072).
 */
export function failureSummary(text?: string): string {
	const line =
		stripCitationMarkers(text ?? "")
			.split("\n")
			.map((l) => l.trim())
			.find((l) => l.length > 0) ?? "";
	const reason = line.replace(/^Tool execution failed:\s*/i, "").replace(/^Tool '[^']+' failed:\s*/i, "");
	return reason.length > 160 ? `${reason.slice(0, 159).trimEnd()}…` : reason;
}

/** A step cut off because the reply was stopped is not a failure, and does not
 *  read as one; it says what the reply's own last line says. */
export const cutOff = (run: RunStatus, labels: ActivityLabels) => (run === "stopped" ? labels.stopped : labels.interrupted);

/** The first thing a specialist came back with. One that answered the reader
 *  itself has said it already. */
function finding(data: SubagentChunkData, title: string): string {
	if (!data.result || data.transferred) return "";
	const line = (sentences(plainText(data.result), true)[0] ?? "").replace(/^(?:key )?(?:findings?|results?|summary|answer)\s*:\s*/i, "");
	// The platform is already the row label. Keep it when it qualifies a noun.
	if (!title || !line.startsWith(title)) return line;
	const rest = line.slice(title.length);
	return /^(?:\s*[:–—]\s+|\s+spent\s)/.test(rest) ? rest.replace(/^\s*[:–—]?\s*/, "") || line : line;
}

export function describeSpecialist(data: SubagentChunkData, status: LaneStatus, run: RunStatus, labels: ActivityLabels) {
	const title = labels.specialist(data.subagentType);
	const calls = specialistCalls(data);
	const current = calls[calls.length - 1];
	const action =
		status === "done"
			? finding(data, title)
			: status === "failed"
				? failureSummary(data.result) || labels.stepFailed
				: status === "interrupted"
					? cutOff(run, labels)
					: status === "waiting"
						? labels.awaitingApproval
						: current
							? current.toolActive || current.toolDescription || humanizeToolName(current.toolName)
							: labels.working;
	return { title, action, kind: stepKind(current?.toolName, current?.toolWrites) };
}

export function describe(unit: WorkUnit, status: LaneStatus, run: RunStatus, labels: ActivityLabels) {
	if (unit.kind === "subagent") {
		return describeSpecialist(unit.data, status, run, labels);
	}
	const chunk = unit.chunk;
	const approvalLabel = chunk.approvalOutcome === "approved"
		? labels.approved
		: chunk.approvalOutcome === "denied" ? labels.declined : null;
	const action = status === "failed"
		? failureSummary(chunk.content) || labels.stepFailed
		: approvalLabel ?? (
			status === "interrupted"
				? cutOff(run, labels)
				: status === "waiting"
					? labels.awaitingApproval
					// Not begun: the dim picture says so, and the row says it aloud. It
					// lasts a moment, and a word that came and went would only flicker.
					: ""
	);
	// Only a running step is said to be under way, and only one that came back
	// is said to have happened; every other state keeps the plain phrase.
	const said = status === "running" ? chunk.toolActive : status === "done" ? chunk.toolDone : null;
	const title = said || chunk.toolDescription || humanizeToolName(chunk.toolName);
	return { title, action };
}
