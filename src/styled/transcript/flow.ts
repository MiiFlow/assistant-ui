import type { StreamingChunk, SubagentChunkData } from "../../types";
import type { AgentTranscript, TranscriptBlock } from "../../types/transcript";
import { isInternalTool } from "../reasoning/build-steps";

interface WorkUnitBase {
	id: string;
	/** Its place in the turn. */
	index: number;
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
	/** `quiet` work only looked something up; consecutive quiet work is one line.
	 *  Specialists sent out one after another are one team. `moved`: the reply
	 *  went on after it, even if what it said was then taken back. */
	| { type: "work"; id: string; index: number; quiet: boolean; units: WorkUnit[]; moved: boolean };

function toolUnit(block: TranscriptBlock, index: number): WorkUnit | null {
	const chunk = block.chunk;
	if (!chunk || chunk.toolHidden || isInternalTool(chunk.toolName)) return null;
	return {
		id: block.id,
		index,
		kind: "tool",
		block,
		chunk,
		step: block.step,
		startedAt: chunk.startedAt,
		endedAt: chunk.endedAt,
		finished: chunk.status === "completed" || chunk.success === false,
	};
}

function subagentUnit(block: TranscriptBlock, index: number, chunks: readonly StreamingChunk[]): WorkUnit | null {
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
		index,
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

/** A call the run moved on from without ever starting it: the server turned it
 *  down (wrong arguments, say) and the agent tried something else. Nothing was
 *  done, so there is nothing to show, least of all as interrupted work. */
function neverHappened(block: TranscriptBlock, latestStep: number): boolean {
	const chunk = block.chunk;
	return (
		block.kind === "tool" && chunk?.status === "planned" && chunk.startedAt == null && chunk.success === undefined &&
		!chunk.approvalOutcome && typeof block.step === "number" && block.step < latestStep
	);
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
	// Counted from the end: a turn that went on after an approval starts over.
	const latestStepAfter: number[] = [];
	for (let i = blocks.length - 1, latest = 0; i >= 0; i--) {
		latestStepAfter[i] = latest;
		const step = blocks[i]!.step;
		if (typeof step === "number") latest = Math.max(latest, step);
	}
	// The line a call had to itself before it was left out. The work that takes
	// its place takes the line over, so what is on screen is not built again.
	let vacant: { id: string; index: number; at: number } | undefined;
	const goOn = () => {
		const last = items[items.length - 1];
		if (last?.type === "work") last.moved = true;
	};
	blocks.forEach((block, index) => {
		if (block.withdrawn) return goOn();
		if (block.kind === "text" || block.kind === "reasoning") {
			goOn();
			items.push({ type: block.kind, id: block.id, index, block });
			return;
		}
		const unit = block.kind === "tool" ? toolUnit(block, index) : subagentUnit(block, index, chunks);
		if (!unit) return;
		const quiet = isQuiet(unit, ownsLine);
		const last = items[items.length - 1];
		const joins = last?.type === "work" && (quiet ? last.quiet : unit.kind === "subagent" && last.units[0]!.kind === "subagent");
		const at = items.length;
		if (neverHappened(block, latestStepAfter[index]!)) {
			if (!joins && vacant?.at !== at) vacant = { id: block.id, index, at };
		} else if (joins) {
			last.units.push(unit);
			last.moved = false;
		} else {
			goOn();
			const line = unit.kind === "tool" && vacant?.at === at ? vacant : { id: block.id, index };
			items.push({ type: "work", id: line.id, index: line.index, quiet, units: [unit], moved: false });
		}
	});
	return items;
}

/** Tool calls a specialist made, excluding machinery. */
export function specialistCalls(data: SubagentChunkData): StreamingChunk[] {
	return (data.nestedChunks ?? []).filter((c) => c.type === "tool" && !c.toolHidden && !isInternalTool(c.toolName));
}
