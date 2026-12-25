import { useState, type ReactNode } from "react";
import type { LaneStatus } from "./lane";
import type { StepKind } from "./step-kind";

/** Each picture's moving parts are `<g>`s, numbered in the order they play. */
const PICTURES: Record<StepKind | "team", ReactNode> = {
	team: <><g><circle cx="6" cy="5.4" r="2.3" /><path d="M2 12.8c.3-2.5 1.9-3.9 4-3.9s3.7 1.4 4 3.9" /></g><g><path d="M10.4 3.3a2.2 2.2 0 0 1 0 4.2M11.8 9.4c1.3.5 2.1 1.7 2.3 3.4" /></g></>,
	search: <g><circle cx="7" cy="7" r="4" /><path d="M10 10l3.2 3.2" /></g>,
	web: <><circle cx="8" cy="8" r="5.6" /><path d="M2.4 8h11.2" /><g><ellipse cx="8" cy="8" rx="2.5" ry="5.6" /></g></>,
	chart: <><g><path d="M3.5 13V8.5" /></g><g><path d="M8 13V3.5" /></g><g><path d="M12.5 13V6.5" /></g></>,
	table: <><rect x="2.5" y="3" width="11" height="10" rx="2" /><g><path d="M2.5 6.4h11" /></g><g><path d="M2.5 9.7h11" /></g></>,
	list: <><path d="M3 4.2v.01M3 8v.01M3 11.8v.01" /><g><path d="M6 4.2h7.2" /></g><g><path d="M6 8h7.2" /></g><g><path d="M6 11.8h7.2" /></g></>,
	doc: <><path d="M4.5 2.4h4.8l3 3v6.7a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 12.1V3.9a1.5 1.5 0 0 1 1.5-1.5z" /><g><path d="M5.6 8h4" /></g><g><path d="M5.6 10.7h3" /></g></>,
	image: <><rect x="2.4" y="3" width="11.2" height="10" rx="2" /><path d="M2.8 11.3l3-3 2.2 2.2 1.8-1.7 3.4 3.3" /><g><circle cx="10.6" cy="6" r=".9" /></g></>,
	write: <g><path d="M3 13l.7-2.9 6.9-6.9a1.5 1.5 0 0 1 2.2 2.2L5.9 12.3z" /></g>,
	tool: <><path d="M2.5 5.2h11M2.5 10.8h11" /><g><circle cx="10" cy="5.2" r="1.7" fill="var(--mf-tx-glyph)" /></g><g><circle cx="6" cy="10.8" r="1.7" fill="var(--mf-tx-glyph)" /></g></>,
};

const BADGES: Partial<Record<LaneStatus | "partial", string>> = {
	done: "M4.4 8.3l2.5 2.4 4.7-5",
	failed: "M5.3 5.3l5.4 5.4M10.7 5.3l-5.4 5.4",
	partial: "M8 4.5v4M8 11.3v.01",
	interrupted: "M5 8h6",
};

/** One picture. It fades in only if it was put there in front of the reader. */
function Picture({ kind, enter }: { kind: StepKind | "team"; enter: boolean }) {
	const [enters] = useState(enter);
	return (
		<svg className="mf-tx-picture" data-enters={enters ? "" : undefined} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
			{PICTURES[kind]}
		</svg>
	);
}

/** How something ended, on the corner of its picture. */
export function Ending({ status, partial = false, draw }: { status: LaneStatus; partial?: boolean; draw: boolean }) {
	const badge = BADGES[partial ? "partial" : status];
	if (!badge) return null;
	return (
		<svg key={badge} className="mf-tx-icon" data-status={status} data-partial={partial ? "" : undefined} data-draw={draw ? "" : undefined} viewBox="0 0 16 16" fill="none" aria-hidden>
			<circle cx="8" cy="8" r="8" />
			<path d={badge} pathLength={1} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
		</svg>
	);
}

/** The picture of a step. It acts out the work while the step runs. Finishing
 *  is what steps do, so its tick shows for a moment and goes; only an ending
 *  the reader should know about stays. */
export function StepGlyph({
	kind,
	status,
	partial,
	draw,
	enter,
}: {
	kind: StepKind | "team";
	status: LaneStatus;
	partial: boolean;
	/** It ended in front of the reader: draw the ending. */
	draw: boolean;
	/** The turn is watched: a new picture fades in. */
	enter: boolean;
}) {
	return (
		<span className="mf-tx-glyph" data-kind={kind} data-status={status}>
			{/* Keyed by its subject: another kind of work is another picture, faded in. */}
			<Picture key={kind} kind={kind} enter={enter} />
			{(status !== "done" || partial || draw) && <Ending status={status} partial={partial} draw={draw} />}
		</span>
	);
}
