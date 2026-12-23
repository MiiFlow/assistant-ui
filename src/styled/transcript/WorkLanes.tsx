import { useState, type ReactNode } from "react";
import type { AgentTranscript } from "../../types/transcript";
import { formatDuration, formatElapsed } from "../reasoning/atoms";
import { Chevron } from "../reasoning/icons";
import { SubagentBody, humanizeHandle } from "../reasoning/SubagentBlock";
import { humanizeToolName } from "../reasoning/tool-label";
import { stripCitationMarkers } from "../../utils/citations";
import { specialistCalls, type WorkUnit } from "./flow";
import type { ActivityLabels } from "./labels";
import { Phrase, useReadable } from "./Phrase";
import { useToolActivity, type ToolActivity } from "./ToolActivity";

type RunStatus = AgentTranscript["status"];
type LaneStatus = "queued" | "running" | "waiting" | "done" | "failed" | "interrupted";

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
function laneSeconds(unit: WorkUnit, status: LaneStatus, now: number): number | undefined {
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
const cutOff = (run: RunStatus, labels: ActivityLabels) => (run === "stopped" ? labels.stopped : labels.interrupted);

function describe(unit: WorkUnit, status: LaneStatus, run: RunStatus, labels: ActivityLabels) {
	if (unit.kind === "subagent") {
		const data = unit.data;
		const calls = specialistCalls(data);
		const current = calls[calls.length - 1];
		const action =
			status === "done"
				? ""
				: status === "failed"
					? failureSummary(data.result) || labels.stepFailed
					: status === "interrupted"
						? cutOff(run, labels)
						: status === "waiting"
							? labels.awaitingApproval
							: current
								? current.toolActive || current.toolDescription || humanizeToolName(current.toolName)
								: status === "running" ? labels.working : labels.queued;
		return { title: humanizeHandle(data.subagentType), action };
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
					: status === "queued"
						? labels.queued
						: ""
	);
	// Only a running step is said to be under way, and only one that came back
	// is said to have happened; every other state keeps the plain phrase.
	const said = status === "running" ? chunk.toolActive : status === "done" ? chunk.toolDone : null;
	const title = said || chunk.toolDescription || humanizeToolName(chunk.toolName);
	return { title, action };
}

/** What a step was asked, in words: "Campaigns: Brand, PMax · Window: 7d". */
function askedFor(args: Record<string, unknown> | undefined): string {
	return Object.entries(args ?? {})
		.map(([key, value]) => {
			const values = (Array.isArray(value) ? value : [value]).filter(
				(v) => (typeof v === "string" && v.trim()) || typeof v === "number" || typeof v === "boolean",
			);
			// Ids and the call's own description say nothing to a reader.
			if (!values.length || key.startsWith("_") || /(^|_)ids?$/i.test(key)) return "";
			const text = values.map((v) => (v === true ? "yes" : v === false ? "no" : String(v))).join(", ");
			return `${humanizeToolName(key)}: ${text.length > 120 ? `${text.slice(0, 120)}…` : text}`;
		})
		.filter(Boolean)
		.slice(0, 6)
		.join(" · ");
}

function ToolOutput({ unit, status }: { unit: WorkUnit; status: LaneStatus }) {
	const { toolArgs, content } = unit.chunk;
	const asked = askedFor(toolArgs);
	const pending = status === "running" || status === "queued";
	return (
		<div className="mf-tx-term">
			{asked && <><span className="mf-tx-term-args">{asked}</span>{"\n"}</>}
			<span className="mf-tx-term-out">
				{content ? stripCitationMarkers(content).trim() || "No result." : pending ? "The result appears here when this step finishes." : "No result."}
			</span>
		</div>
	);
}

/** A running step says how long it has been only once that is worth knowing. */
export const LONG_STEP_SECONDS = 20;

/** The tick, cross or dot in a line's icon slot. The live mark sits over an
 *  empty slot, so nothing is drawn under it. */
function StepIcon({ status, partial, draw }: { status: LaneStatus; partial: boolean; draw: boolean }) {
	const path = partial
		? "M8 3v6M8 12.5v.1"
		: status === "done"
			? "M3 8.6l3.4 3.3L13 4.6"
			: status === "failed"
				? "M4 4l8 8M12 4l-8 8"
				: status === "interrupted"
					? "M4 8h8"
					: null;
	if (!path) return <span className="mf-tx-dot" data-on={status === "running" ? "" : undefined} />;
	return (
		<svg className="mf-tx-icon" data-draw={draw ? "" : undefined} viewBox="0 0 16 16" fill="none" aria-hidden>
			<path d={path} pathLength={1} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
		</svg>
	);
}

interface LineProps {
	run: RunStatus;
	now: number;
	labels: ActivityLabels;
	/** On screen while it ran: its changes may move. */
	animate: boolean;
	/** The live mark sits in this line's slot. */
	marked?: boolean;
	/** What the agent does while this line is the last thing that happened. */
	note?: string;
}

/** Everything a line shows that must change together. */
interface LineView {
	key: string;
	title: string;
	action: string;
	status: LaneStatus;
	/** Some of the lookups the line stands for failed. */
	partial?: boolean;
	/** Cut off because the reply was stopped. */
	stopped?: boolean;
}

/** One line, and what it opens to. */
function Line({
	view,
	lead = false,
	animate,
	marked = false,
	note,
	time,
	writes,
	doneLabel,
	defaultOpen = false,
	children,
}: {
	view: LineView;
	/** A specialist: its name leads the line. */
	lead?: boolean;
	animate: boolean;
	marked?: boolean;
	note?: string;
	time?: string;
	writes?: string | null;
	doneLabel?: string;
	defaultOpen?: boolean;
	children: ReactNode;
}) {
	const [expanded, setExpanded] = useState<boolean | null>(null);
	const open = expanded ?? defaultOpen;
	const shown = useReadable(view, animate);
	// What the line was when it appeared never performs; what it becomes does.
	const [bornAs] = useState(view.status);
	// Its words come in late only the first time it runs. Another lookup joining
	// a finished line exchanges words that are already there.
	const [arriving, setArriving] = useState(animate && view.status === "running");
	if (arriving && shown.status !== "running") setArriving(false);
	const live = marked && shown.status === "running";
	const icon = marked ? null : <StepIcon status={shown.status} partial={!!shown.partial} draw={animate && shown.status !== bornAs} />;
	return (
		<div
			className="mf-tx-lane"
			data-status={shown.status}
			data-live={live ? "" : undefined}
			data-lead={lead ? "" : undefined}
			data-partial={shown.partial ? "" : undefined}
			data-stopped={shown.stopped ? "" : undefined}
			data-arrived={arriving ? "" : undefined}
		>
			<button
				type="button"
				className="mf-tx-lane-row mf-focus"
				title={[shown.title, shown.action].filter(Boolean).join(": ")}
				aria-expanded={open}
				onClick={() => setExpanded(!open)}
			>
				<span className="mf-tx-slot" data-live-edge={marked ? "run" : undefined} aria-hidden>
					{icon}
				</span>
				<span className="mf-tx-lane-text">
					<span className="mf-tx-lane-title" data-lead={lead ? "" : undefined}>
						<Phrase text={shown.title} animate={animate} />
					</span>
					{/* Spaces and dots are text, so the line also reads right aloud. */}
					{writes && <>{" "}<span className="mf-tx-tag">{writes}</span></>}
					{/* A specialist's name does not say it finished; the tick does, to the eye. */}
					{lead && shown.status === "done" && <span className="sr-only"> {doneLabel}</span>}
					{shown.action && <span className="mf-tx-lane-act">{lead ? " " : " · "}{shown.action}</span>}
					{note && <span className="mf-tx-note"> · {note}</span>}
					{time && <span className="mf-tx-lane-time"> · {time}</span>}
					<span className="mf-tx-chev" aria-hidden>
						<Chevron size={11} />
					</span>
				</span>
			</button>
			{open && <div className="mf-tx-lane-body">{children}</div>}
		</div>
	);
}

/** One unit of work on its own line. `detail` lists it inside an opened line. */
function Lane({ unit, run, now, labels, animate, marked, note, detail = false }: LineProps & { unit: WorkUnit; detail?: boolean }) {
	const resolveActivity = useToolActivity();
	const activity = unit.kind === "tool" ? resolveActivity(unit.chunk) : undefined;
	const status = laneStatus(unit, run, activity);
	const { title, action } = describe(unit, status, run, labels);
	const seconds = activity ? undefined : laneSeconds(unit, status, now);
	const running = status === "running";
	const time =
		seconds == null
			? undefined
			: running
				? seconds >= LONG_STEP_SECONDS || detail
					? formatElapsed(seconds)
					: undefined
				: detail
					? formatDuration(seconds)
					: undefined;
	const view = { title: activity?.title ?? title, action: activity?.label ?? action, status, stopped: !activity && status === "interrupted" && run === "stopped" };
	return (
		<Line
			view={{ ...view, key: `${status}|${view.title}|${view.action}` }}
			lead={unit.kind === "subagent"}
			doneLabel={labels.done}
			animate={animate}
			marked={marked}
			note={note}
			time={time}
			writes={unit.kind === "tool" && unit.chunk.toolWrites ? labels.write : null}
			defaultOpen={activity?.defaultExpanded}
		>
			{activity?.details ??
				(unit.kind === "subagent" ? (
					<SubagentBody data={unit.data} interrupted={status === "interrupted"} />
				) : (
					<ToolOutput unit={unit} status={status} />
				))}
		</Line>
	);
}

/**
 * The lookups between two sentences, as one line: what is being looked up now,
 * then the last thing found and how many more there were. It opens to each.
 */
function LookupLine({ units, run, now, labels, animate, marked, note }: LineProps & { units: WorkUnit[] }) {
	const states = units.map((unit) => laneStatus(unit, run));
	const running = units.filter((_, i) => states[i] === "running");
	const failed = states.filter((s) => s === "failed").length;
	const only = units.length === 1;
	// Speak for the newest step under way, else the newest that came back.
	const subject = running[running.length - 1] ?? units[states.indexOf("waiting")] ?? units[states.lastIndexOf("done")] ?? units[units.length - 1]!;
	const subjectStatus = states[units.indexOf(subject)]!;
	const status: LaneStatus =
		!running.length && states.includes("interrupted") ? "interrupted" : subjectStatus;
	const said = describe(subject, subjectStatus, run, labels);
	const others = (running.length || units.length) - 1;
	const title = others > 0 ? labels.andMore(said.title, others) : said.title;
	const action = !only && failed ? labels.someFailed(failed) : status === subjectStatus ? said.action : cutOff(run, labels);
	const longest = Math.max(0, ...running.map((unit) => laneSeconds(unit, "running", now) ?? 0));
	return (
		<Line
			view={{ key: `${status}|${title}|${action}`, title, action, status, partial: !only && failed > 0 && status === "done", stopped: status === "interrupted" && run === "stopped" && (only || !failed) }}
			animate={animate}
			marked={marked}
			note={note}
			time={longest >= LONG_STEP_SECONDS ? formatElapsed(longest) : undefined}
		>
			{only ? (
				<ToolOutput unit={subject} status={subjectStatus} />
			) : (
				units.map((unit) => (
					<Lane key={unit.id} unit={unit} run={run} now={now} labels={labels} animate={false} detail />
				))
			)}
		</Line>
	);
}

/** Work in the flow of the conversation: one line per item. */
export function WorkLanes({ quiet, units, ...line }: LineProps & { quiet: boolean; units: WorkUnit[] }) {
	return quiet ? <LookupLine units={units} {...line} /> : <Lane unit={units[0]!} {...line} />;
}
