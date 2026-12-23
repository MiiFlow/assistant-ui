import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { HOLD_POSITION } from "./scroll-rules";
import { stripCitationMarkers } from "../utils/citations";
import { injectBeamerKeyframes } from "../utils/beamer";
import { usePrefersReducedMotion } from "../hooks/use-reduced-motion";
import { useSmoothText } from "../hooks/use-smooth-text";
import type { AgentTranscript } from "../types/transcript";
import type { StreamingChunk } from "../types";
import { MarkdownContent } from "./MarkdownContent";
import { formatElapsed } from "./reasoning/atoms";
import { pieces, useSpoken } from "./transcript/announce";
import { buildFlow, type FlowItem } from "./transcript/flow";
import { FoldedWork } from "./transcript/FoldedWork";
import { DEFAULT_ACTIVITY_LABELS, type ActivityLabels, type ActivityMarkRenderer } from "./transcript/labels";
import { LiveEdge, type EdgeState } from "./transcript/LiveEdge";
import { Phrase } from "./transcript/Phrase";
import { RunMark } from "./transcript/RunMark";
import { LONG_STEP_SECONDS, WorkLanes, laneStatus } from "./transcript/WorkLanes";
import { useToolActivity, isToolActivityActive } from "./transcript/ToolActivity";

/** Text that has not grown for this long is finished speech, not typing. */
const TEXT_QUIET_MS = 1200;
/** When "Thinking" becomes "Thinking it through". */
const LONG_THINK_SECONDS = 8;
/** An earlier turn folds its notes only when it has more than this many. */
const NOTES_KEPT_OPEN = 4;

/** Set inside a turn: a transcript shown in one of its steps has no mark of its own. */
const InsideTurn = createContext(false);

const packageMark: ActivityMarkRenderer = (state, { live }) => <RunMark state={state} live={live} />;

export function formatRunDuration(seconds: number | undefined): string | null {
	if (seconds == null || seconds <= 0) return null;
	return seconds < 60 ? `${Math.floor(seconds)}s` : `${Math.floor(seconds / 60)}m ${Math.floor(seconds % 60)}s`;
}

/** Speech as it is written, released evenly while it is the live edge. `open`:
 *  more may still come, so unfinished Markdown is not shown raw. */
function Speech({ text, live, open, render }: { text: string; live: boolean; open: boolean; render: (text: string, live?: boolean) => ReactNode }) {
	const shown = useSmoothText(text, live);
	return <>{render(stripCitationMarkers(shown), open)}</>;
}

/**
 * One turn, in the order it happened: speech, work and the answer.
 *
 * Nothing on screen moves when something new happens or when the run ends: the
 * answer stays where it was written, and new things are only added below it.
 * Work between two sentences is one line that opens. One mark follows the live
 * edge (`LiveEdge`); it is the only thing that loops.
 */
export function TranscriptFlow({
	transcript,
	chunks,
	isStreaming,
	renderText,
	executionTime,
	streamStartedAt,
	activityMark,
	activityLabels,
	waitingMark,
	latest,
	waitsForHost = false,
	reconnecting = false,
}: {
	transcript: AgentTranscript;
	chunks?: StreamingChunk[];
	isStreaming?: boolean;
	executionTime?: number;
	streamStartedAt?: number;
	renderText: (text: string, streaming?: boolean) => ReactNode;
	/** Host mark for the live edge; the package's unbranded mark otherwise. */
	activityMark?: ActivityMarkRenderer;
	/** Overrides for any string. */
	activityLabels?: Partial<ActivityLabels>;
	/** A host's static waiting mark; stands in for `activityMark` when that is absent. */
	waitingMark?: ReactNode;
	/** Whether this is the conversation's last turn. An earlier turn folds long
	 *  notes and no longer waits for anyone. Omitted: a turn that was watched
	 *  live counts as the last one, and a loaded one does not fold away a wait. */
	latest?: boolean;
	/** The run is paused on background work, not on the reader. */
	waitsForHost?: boolean;
	/** The stream was lost; the run itself may well be going on. */
	reconnecting?: boolean;
}) {
	const resolveActivity = useToolActivity();
	const nested = useContext(InsideTurn);
	const activities = transcript.blocks.flatMap((b) => {
		const activity = b.chunk && resolveActivity(b.chunk);
		return activity ? [activity] : [];
	});
	const backgroundActive = activities.some(isToolActivityActive);
	const needsAttention = activities.some((a) => a.status === "waiting" && !isToolActivityActive(a));
	const status = transcript.status === "running" && !isStreaming ? "stopped" : transcript.status;
	const running = status === "running";
	const labels = useMemo(() => ({ ...DEFAULT_ACTIVITY_LABELS, ...activityLabels }), [activityLabels]);
	const reducedMotion = usePrefersReducedMotion();
	const root = useRef<HTMLDivElement>(null);
	const regionId = useId();
	useEffect(() => {
		injectBeamerKeyframes(root.current);
	}, []);

	// Whether this message was on screen while it ran. Only then may anything
	// move; a loaded transcript mounts settled.
	const [watched, setWatched] = useState(running);
	if (running && !watched) setWatched(true);
	const animate = watched && !reducedMotion;
	const [fresh] = useState(running && transcript.blocks.length === 0);
	const [atMount] = useState(() => new Set(transcript.blocks.map((block) => block.id)));

	const flow = buildFlow(transcript.blocks, chunks ?? [], (chunk) => !!resolveActivity(chunk));
	const last = flow[flow.length - 1];

	// Time since the transcript last changed, for the words that depend on it.
	const signature = `${flow.length}:${last?.type === "text" ? last.block.text?.length : ""}:${
		last?.type === "work" ? last.units.map((unit) => `${unit.id}${unit.finished}`).join() : ""
	}`;
	const [now, setNow] = useState(Date.now);
	const [still, setStill] = useState<{ signature: string; since: number } | null>(null);
	const sentAt = fresh && transcript.blocks.length === 0 ? streamStartedAt : undefined;
	useEffect(() => {
		if (!running) return;
		const since = sentAt || Date.now();
		const timer = setTimeout(() => setStill({ signature, since }), TEXT_QUIET_MS);
		return () => clearTimeout(timer);
	}, [running, signature, sentAt]);
	useEffect(() => {
		if (!running && !backgroundActive) return;
		const timer = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(timer);
	}, [running, backgroundActive]);
	const quiet = still?.signature === signature;
	const waited = quiet ? Math.max(0, (now - still.since) / 1000) : 0;
	const thought = waited >= LONG_THINK_SECONDS ? labels.thinkingLong : labels.thinking;
	const thinking = waited >= LONG_STEP_SECONDS ? `${thought} · ${formatElapsed(waited)}` : thought;

	// The live edge: the one place where something is happening.
	const isRunning = (item: FlowItem) =>
		item.type === "work" &&
		item.units.some((unit) => laneStatus(unit, status, unit.kind === "tool" ? resolveActivity(unit.chunk) : undefined) === "running");
	const current = latest ?? true;
	const underWay = running || backgroundActive ? flow.find(isRunning) : undefined;
	const writing = running && !reconnecting && !underWay && last?.type === "text" && !quiet;
	const holding = running && !underWay && last?.type === "work" && last.quiet ? last : undefined;
	const marked = running && reconnecting ? undefined : (underWay ?? holding);
	let edge: EdgeState = "none";
	let tail: string | null = null;
	if (running && reconnecting) [edge, tail] = ["off", labels.reconnecting];
	else if (writing) edge = "write";
	else if (marked) edge = "run";
	else if (running) [edge, tail] = ["run", thinking];
	else if (needsAttention && current) [edge, tail] = ["wait", labels.needsAttention];
	else if (backgroundActive) [edge, tail] = ["run", labels.background];
	else if (status === "waiting" && current) [edge, tail] = [waitsForHost ? "run" : "wait", labels.waiting];
	else if (status === "failed") [edge, tail] = ["none", labels.failed];
	else if (status === "stopped" && current) [edge, tail] = ["off", labels.stopped];
	else if (status === "completed" && latest) edge = "rest";

	// The answer is what the server marked final; older snapshots mark nothing,
	// and their last uninterrupted speech is it.
	const explicitFinal = transcript.blocks.some((b) => b.isFinal);
	const lastText = transcript.blocks.reduce(
		(at, b, i) => (b.kind === "text" && !b.interrupted && !b.withdrawn ? i : at), -1);
	const isAnswer = (item: FlowItem) =>
		item.type === "text" && status === "completed" && (explicitFinal ? !!item.block.isFinal : item.index === lastText);

	// An earlier turn's notes fold into one line. Changes and decisions stay.
	const folds = (item: FlowItem) =>
		!isAnswer(item) && !(item.type === "work" && !item.quiet && item.units.some((unit) => unit.kind === "tool"));
	const notes = flow.filter(folds);
	const foldedWork = notes.flatMap((item) => (item.type === "work" ? item.units : []));
	const foldedFailures = foldedWork.filter((unit) => laneStatus(unit, status) === "failed").length;
	const earlier = latest === undefined ? !watched : !latest;
	const canFold =
		earlier && status === "completed" && flow.some(isAnswer) && notes.length > NOTES_KEPT_OPEN &&
		!backgroundActive && !needsAttention;
	const [folded, setFolded] = useState(canFold);
	const [opened, setOpened] = useState(false);
	const foldPending = canFold && !folded && !opened;
	useEffect(() => {
		// Fold only out of sight: text the reader can see never moves.
		if (!foldPending || !root.current || typeof IntersectionObserver === "undefined") return;
		const observer = new IntersectionObserver(([entry]) => {
			if (entry && !entry.isIntersecting) setFolded(true);
		});
		observer.observe(root.current);
		return () => observer.disconnect();
	}, [foldPending]);
	const hidden = canFold && folded && !opened;

	// What is pressed opens downwards and stays under the pointer.
	const stopFollowing = () => {
		root.current?.dispatchEvent(new CustomEvent(HOLD_POSITION, { bubbles: true }));
		let viewport = root.current?.parentElement ?? null;
		while (viewport && !/(auto|scroll)/.test(getComputedStyle(viewport).overflowY)) viewport = viewport.parentElement;
		return viewport;
	};
	const toggle = useRef<HTMLButtonElement>(null);
	const held = useRef<{ viewport: HTMLElement; y: number } | null>(null);
	const holdToggle = () => {
		const viewport = stopFollowing();
		if (!viewport || !toggle.current) return;
		held.current = { viewport, y: toggle.current.getBoundingClientRect().top };
	};
	useLayoutEffect(() => {
		const at = held.current;
		held.current = null;
		if (!at) return;
		const restore = () => {
			if (toggle.current) at.viewport.scrollTop += toggle.current.getBoundingClientRect().top - at.y;
		};
		restore();
		const frame = requestAnimationFrame(restore);
		return () => cancelAnimationFrame(frame);
	}, [hidden]);

	const spoken = useSpoken(pieces(flow, status, labels, reconnecting), watched && !nested);

	const line = { run: status, now, labels, animate };
	const renderItem = (item: FlowItem) => {
		const live = writing && item === last;
		return (
			<div
				key={item.id}
				id={`${regionId}-${item.index}`}
				data-transcript-block={item.id}
				className={`mf-tx-item mf-tx-k-${item.type}${animate && item.type === "work" && !atMount.has(item.id) ? " mf-tx-enter" : ""}`}
				data-live-text={live ? "" : undefined}
				hidden={hidden && folds(item)}
			>
				{item.type === "text" ? (
					<>
						<Speech text={item.block.text || ""} live={live} open={running && item === last} render={renderText} />
						{item.block.interrupted && <p className="mf-tx-note">{labels.responseInterrupted}</p>}
					</>
				) : item.type === "reasoning" ? (
					<details className="mf-tx-reasoning">
						<summary>{labels.reasoning}</summary>
						<div className="mf-tx-reasoning-body">
							<MarkdownContent isStreaming={running && item === last}>{item.block.text || ""}</MarkdownContent>
						</div>
					</details>
				) : (
					<WorkLanes
						{...line}
						quiet={item.quiet}
						units={item.units}
						marked={!nested && item === marked}
						note={item === holding && quiet ? thinking : undefined}
					/>
				)}
			</div>
		);
	};

	const duration = formatRunDuration(executionTime);
	return (
		<InsideTurn.Provider value>
		<div
			ref={root}
			className="mf-tx"
			data-agent-transcript="1"
			data-run-status={status}
			data-watched={animate ? "" : undefined}
			onClickCapture={(event) => {
				// A step the reader opened stays where it is.
				const step = (event.target as HTMLElement).closest("button.mf-tx-lane-row, .mf-tx-reasoning > summary");
				if (step) stopFollowing();
				if (step && !folded && !step.hasAttribute("data-work-toggle")) setOpened(true);
			}}
		>
			{canFold && (folded || opened) && notes.length > 0 && (
				<FoldedWork
					label={[
						labels.worked(duration),
						foldedWork.length > 0 && labels.steps(foldedWork.length),
						foldedFailures > 0 && labels.someFailed(foldedFailures),
					].filter(Boolean).join(" · ")}
					open={!hidden}
					controls={notes.map((item) => `${regionId}-${item.index}`).join(" ")}
					title={hidden ? labels.expand : labels.collapse}
					ref={toggle}
					onToggle={() => {
						holdToggle();
						setFolded(true);
						setOpened(hidden);
					}}
				/>
			)}
			{/* Read out by the status below, a sentence at a time, not by the token. */}
			<div className="mf-tx-flow" aria-live={watched ? "off" : undefined}>
				{flow.map(renderItem)}
				{tail && (
					<div className="mf-tx-lane-row mf-tx-tail" data-run-line={edge} data-failed={edge === "none" ? "" : undefined} data-live={edge === "run" && !nested ? "" : undefined}>
						<span className="mf-tx-slot" data-live-edge={nested ? undefined : edge} aria-hidden>
							{(edge === "none" || nested) && <span className="mf-tx-dot" data-failed={edge === "none" ? "" : undefined} />}
						</span>
						<span className="mf-tx-lane-text">
							<span className="mf-tx-lane-title">
								<Phrase text={tail} animate={animate} />
							</span>
						</span>
					</div>
				)}
			</div>
			{watched && !nested && (
				<span className="sr-only" role="status" aria-atomic="true">
					{spoken}
				</span>
			)}
			{!nested && <LiveEdge
				state={edge}
				mark={activityMark ?? (waitingMark ? () => waitingMark : packageMark)}
				watched={watched}
				fresh={fresh}
				reducedMotion={reducedMotion}
			/>}
		</div>
		</InsideTurn.Provider>
	);
}
