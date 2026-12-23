import type { StreamingChunk, SubagentChunkData } from "../../types";
import type { AgentTranscript, TranscriptBlock } from "../../types/transcript";
import { isInternalTool } from "../reasoning/build-steps";

interface WorkUnitBase {
	id: string;
	block: TranscriptBlock;
	chunk: StreamingChunk;
	step?: number | string;
	/** Epoch ms the unit actually started running, when known. */
	startedAt?: number;
	/** Epoch ms the unit returned, when known. */
	endedAt?: number;
	finished: boolean;
}

/** One unit of work on the rail: a tool call or a dispatched specialist. */
export type WorkUnit =
	| (WorkUnitBase & { kind: "tool" })
	| (WorkUnitBase & { kind: "subagent"; data: SubagentChunkData });

export type FlowItem =
	| { type: "text"; id: string; index: number; block: TranscriptBlock }
	| { type: "reasoning"; id: string; index: number; block: TranscriptBlock }
	/** `quiet` work only looked something up; consecutive quiet work is one line. */
	| { type: "work"; id: string; index: number; quiet: boolean; units: WorkUnit[] };

function toolUnit(block: TranscriptBlock): WorkUnit | null {
	const chunk = block.chunk;
	if (!chunk || chunk.toolHidden || isInternalTool(chunk.toolName)) return null;
	return {
		id: block.id,
		kind: "tool",
		block,
		chunk,
		step: block.step,
		startedAt: chunk.startedAt,
		endedAt: chunk.endedAt,
		finished: chunk.status === "completed" || chunk.success === false,
	};
}

function subagentUnit(block: TranscriptBlock, chunks: readonly StreamingChunk[]): WorkUnit | null {
	const chunk = chunks.find((c) => c.subagentData?.subagentId === block.subagentId);
	const data = chunk?.subagentData;
	if (!chunk || !data) return null;
	const finished = data.status !== "running";
	const endedAt =
		chunk.endedAt ??
		(finished && chunk.startedAt != null && data.durationMs != null
			? chunk.startedAt + data.durationMs
			: undefined);
	return {
		id: block.id,
		kind: "subagent",
		block,
		chunk,
		data,
		step: block.step ?? data.dispatchStep,
		startedAt: chunk.startedAt,
		endedAt,
		finished,
	};
}

/** A lookup: a tool that declares it changes nothing. One that declares nothing
 *  may well change something, so it is not passed off as a lookup. A change, a decision, a specialist or host-owned work is news of
 *  its own, so it always keeps its own line. */
function isQuiet(unit: WorkUnit, ownsLine: (chunk: StreamingChunk) => boolean): boolean {
	return unit.kind === "tool" && unit.chunk.toolWrites === false && !unit.chunk.approvalOutcome && !ownsLine(unit.chunk);
}

/**
 * The turn in transcript order: speech, reasoning, and work, with the lookups
 * between two sentences gathered into one line.
 */
export function buildFlow(
	blocks: AgentTranscript["blocks"],
	chunks: readonly StreamingChunk[],
	ownsLine: (chunk: StreamingChunk) => boolean = () => false,
): FlowItem[] {
	const items: FlowItem[] = [];
	blocks.forEach((block, index) => {
		if (block.withdrawn) return;
		if (block.kind === "text" || block.kind === "reasoning") {
			items.push({ type: block.kind, id: block.id, index, block });
			return;
		}
		const unit = block.kind === "tool" ? toolUnit(block) : subagentUnit(block, chunks);
		if (!unit) return;
		const quiet = isQuiet(unit, ownsLine);
		const last = items[items.length - 1];
		if (quiet && last?.type === "work" && last.quiet) last.units.push(unit);
		else items.push({ type: "work", id: block.id, index, quiet, units: [unit] });
	});
	return items;
}

/** Tool calls a specialist made, excluding machinery. */
export function specialistCalls(data: SubagentChunkData): StreamingChunk[] {
	return (data.nestedChunks ?? []).filter((c) => c.type === "tool" && !c.toolHidden && !isInternalTool(c.toolName));
}
