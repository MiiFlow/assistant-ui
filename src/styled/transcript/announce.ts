import { useEffect, useRef, useState } from "react";
import { stripCitationMarkers } from "../../utils/citations";
import type { AgentTranscript } from "../../types/transcript";
import { humanizeHandle } from "../reasoning/SubagentBlock";
import type { FlowItem } from "./flow";
import type { ActivityLabels } from "./labels";
import { failureSummary } from "./WorkLanes";

/** Something worth hearing, by the sentence. More may be added; what was already
 *  said is not repeated. */
export interface Piece {
	/** The place in the turn, not the block's id: ids change when a reply goes
	 *  on after an approval and again when it is saved. */
	key: string;
	said: string[];
}

/** Markdown as it is read aloud: no link targets, markers or code blocks. */
export function plainText(markdown: string): string {
	return stripCitationMarkers(markdown)
		.replace(/```[\s\S]*?(?:```|$)/g, "\n")
		.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replace(/\[(?:VIZ|MEDIA|ARTIFACT|SA):[^\]]*\]|[*`#|>]/g, "");
}

/** The sentences of plain text. One still being written is left out unless `over`. */
export function sentences(text: string, over: boolean): string[] {
	const found: string[] = [];
	let from = 0;
	for (const match of text.matchAll(/[.!?…](?=\s)|[。！？]|\n/g)) {
		found.push(text.slice(from, match.index + 1).trim());
		from = match.index + 1;
	}
	if (over) found.push(text.slice(from).trim());
	return found.filter(Boolean);
}

/** A step's own words may already end one. */
const sentence = (text: string) => (/[.!?…。！？]$/.test(text) ? text : `${text}.`);

/** What a turn says, in order: finished sentences, step results, and how it stands. */
export function pieces(
	flow: readonly FlowItem[],
	status: AgentTranscript["status"],
	labels: ActivityLabels,
	reconnecting = false,
): Piece[] {
	const said: Piece[] = flow.flatMap((item): Piece[] => {
		if (item.type === "text") {
			const text = item.block.text ?? "";
			const over = status !== "running" || item !== flow[flow.length - 1];
			return [{ key: `${item.index}`, said: sentences(plainText(text), over) }];
		}
		if (item.type !== "work") return [];
		return item.units.flatMap((unit, n) => {
			if (!unit.finished) return [];
			if (unit.kind === "subagent") {
				const { subagentType, status: ended, result } = unit.data;
				const outcome = ended === "failed" ? failureSummary(result) || labels.stepFailed : labels.done;
				return [{ key: `${item.index}.${n}`, said: [sentence(`${humanizeHandle(subagentType)}: ${outcome}`)] }];
			}
			const { toolDescription, toolDone, success, content } = unit.chunk;
			const text =
				success === false
					? [toolDescription, failureSummary(content) || labels.stepFailed].filter(Boolean).join(": ")
					: toolDone;
			return text ? [{ key: `${item.index}.${n}`, said: [sentence(text)] }] : [];
		});
	});
	const state =
		status === "running"
			? reconnecting
				? labels.reconnecting
				: flow.length
					? ""
					: labels.thinking
			: status === "completed"
				? labels.complete
				: labels[status];
	return [...said, { key: `run-${status}${reconnecting ? "-lost" : ""}`, said: state ? [state] : [] }];
}

/** What `all` says that `spoken` has not, which it then has. Counted in
 *  sentences: the server may rewrite a finished answer (names become links). */
export function unspoken(all: readonly Piece[], spoken: Map<string, number>): string {
	return all
		.flatMap(({ key, said }) => {
			const from = spoken.get(key) ?? 0;
			spoken.set(key, Math.max(from, said.length));
			return said.slice(from);
		})
		.join(" ");
}

/** Sentences that finish within this long are read out together. */
const GATHER_MS = 700;

/** Text for a polite status region. Nothing for a turn loaded finished, and
 *  only what is new for one joined midway. */
export function useSpoken(all: readonly Piece[], on: boolean): string {
	const [said, setSaid] = useState("");
	const newest = useRef(all);
	const spoken = useRef<Map<string, number> | null>(null);
	const joined = useRef(all.length > 1);
	useEffect(() => {
		newest.current = all;
	});
	const script = on ? all.map((piece) => `${piece.key}:${piece.said.length}`).join() : "";
	useEffect(() => {
		if (!script) return;
		if (!spoken.current) {
			spoken.current = new Map();
			if (joined.current) unspoken(newest.current, spoken.current);
		}
		const timer = setTimeout(() => {
			const text = unspoken(newest.current, spoken.current!);
			if (text) setSaid(text);
		}, GATHER_MS);
		return () => clearTimeout(timer);
	}, [script]);
	return said;
}
