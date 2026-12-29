import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { createPortal } from "react-dom";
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
import { buildFlow, type FlowItem, type WorkUnit } from "./transcript/flow";
import { FoldedWork } from "./transcript/FoldedWork";
import { ActivityFace } from "./transcript/ActivityFace";
import { DEFAULT_ACTIVITY_LABELS, type ActivityLabels, type ActivityMarkRenderer, type SpecialistMarkRenderer } from "./transcript/labels";
import { LONG_STEP_SECONDS, laneStatus } from "./transcript/lane";
import { LiveEdge, type EdgeState } from "./transcript/LiveEdge";
import { Phrase } from "./transcript/Phrase";
import { stepKind } from "./transcript/step-kind";
import { WorkLanes } from "./transcript/WorkLanes";
import { useToolActivity, isToolActivityActive } from "./transcript/ToolActivity";

/** Explicit disclosure only. A low trigger needs enough room below it to
 * show the start of its evidence, without scrolling the trigger away. */
function revealDetail(step: HTMLElement, viewport: HTMLElement) {
	requestAnimationFrame(() => {
		if (!viewport.contains(step) || step.getAttribute("aria-expanded") !== "true") return;
		const frame = viewport.getBoundingClientRect();
		const trigger = step.getBoundingClientRect();
		const detail = step.nextElementSibling ?? step.parentElement?.nextElementSibling;
		if (!detail) return;
		// A team opens over 240ms. Measure its contents, not the collapsing grid.
		const height = detail.classList.contains("mf-tx-mates") ? detail.firstElementChild?.scrollHeight : detail.scrollHeight;
		const preview = Math.min(height ?? 0, 108);
		const shift = Math.min(trigger.top - frame.top - 8, trigger.bottom + preview + 8 - frame.bottom);
		if (shift > 0) viewport.scrollTop += shift;
	});
}

/** Text that has not grown for this long is finished speech, not typing. */
const TEXT_QUIET_MS = 1200;
/** An earlier turn folds its notes only when it has more than this many. */
const NOTES_KEPT_OPEN = 4;

/** Set inside a turn: a transcript shown in one of its steps has no mark of its own. */
const InsideTurn = createContext(false);

const packageMark: ActivityMarkRenderer = (state, { live, doing }) => (
	<ActivityFace className="mf-tx-mark" mood={state === "running" ? (doing ?? "thinking") : state} live={live} />
);

export function formatRunDuration(seconds: number | undefined): string | null {
	if (seconds == null || seconds <= 0) return null;
	return seconds < 60 ? `${Math.floor(seconds)}s` : `${Math.floor(seconds / 60)}m ${Math.floor(seconds % 60)}s`;
}

/** `cutOff`: the run ended while this text was being written. */
type RenderText = (text: string, streaming?: boolean, cutOff?: boolean) => ReactNode;

/** Speech as it is written, released evenly while it is the live edge. `open`:
 *  more may still come, so unfinished Markdown is not shown raw. */
function Speech({ text, live, open, cut, render }: { text: string; live: boolean; open: boolean; cut: boolean; render: RenderText }) {
	const shown = useSmoothText(text, live);
	return <>{render(stripCitationMarkers(shown), open, cut)}</>;
}

/** One item's place in the flow. It enters once, if it was added in front of
 *  the reader: a loaded turn that goes on later must not enter again. */
function Entry({ enter, className, ...rest }: ComponentProps<"div"> & { enter: boolean }) {
	const [enters] = useState(enter);
	return <div className={enters ? `${className} mf-tx-enter` : className} {...rest} />;
}

/**
 * One turn, in the order it happened: speech, work and the answer.
 *
 * Nothing on screen moves when something new happens or when the run ends: the
 * answer stays where it was written, and new things are only added below it.
 * Work between two sentences is one line that opens, and specialists sent out
 * together are one team. One mark (`LiveEdge`) stays under the newest thing and
 * shows what the agent is doing; steps and specialists show how they stand
 * themselves. Only what is under way moves.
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
	specialistMark,
	statusLine,
	tailHost,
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
	renderText: RenderText;
	/** Host mark for the live edge; the package's unbranded mark otherwise. */
	activityMark?: ActivityMarkRenderer;
	/** Host faces for specialists; the package draws plain ones otherwise. */
	specialistMark?: SpecialistMarkRenderer;
	/** What the host has to say while the reply is under way, such as "Stopping…". */
	statusLine?: string;
	/** Where the last line goes when files or sources follow the text: an
	 *  element under them, or `null` until it is there. Omitted: after the text. */
	tailHost?: HTMLElement | null;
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

	// The live edge: the one place where something is happening.
	const isRunning = (unit: WorkUnit) =>
		laneStatus(unit, status, unit.kind === "tool" ? resolveActivity(unit.chunk) : undefined) === "running";
	const current = latest ?? true;
	const underWay = running || backgroundActive ? flow.flatMap((item) => (item.type === "work" ? item.units.filter(isRunning) : [])).pop() : undefined;
	const work = underWay && (underWay.kind === "subagent" ? "team" : underWay.chunk.toolWrites ? "write" : stepKind(underWay.chunk.toolName));
	const writing = running && !reconnecting && !underWay && last?.type === "text" && !quiet;
	const doing = writing ? "writing" : underWay ? "working" : "thinking";
	let edge: EdgeState = "none";
	// Words beside the mark, only when they say something it cannot. `null`: no line.
	let tail: string | null = null;
	if (running && reconnecting) [edge, tail] = ["run", labels.reconnecting];
	else if (running) [edge, tail] = ["run", statusLine || (!underWay && waited >= LONG_STEP_SECONDS ? formatElapsed(waited) : "")];
	else if (needsAttention && current) [edge, tail] = ["wait", labels.needsAttention];
	else if (backgroundActive) [edge, tail] = ["run", labels.background];
	else if (status === "waiting" && current) [edge, tail] = [waitsForHost ? "run" : "wait", labels.waiting];
	else if (status === "failed") [edge, tail] = [current ? "fail" : "none", labels.failed];
	else if (status === "stopped" && (current || !(last?.type === "text" && last.block.interrupted)))
		[edge, tail] = [current ? "off" : "none", labels.stopped];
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
	// What entered has entered for good: also when the message sent after this
	// turn is taken back, and it is the last one again.
	const [settled, setSettled] = useState(latest === false);
	if (latest === false && !settled) setSettled(true);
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

	const line = { run: status, now, labels, animate, specialistMark };
	const renderItem = (item: FlowItem) => {
		const live = writing && item === last;
		return (
			<Entry
				key={item.id}
				enter={animate && item.type === "work" && !atMount.has(item.id)}
				id={`${regionId}-${item.index}`}
				data-transcript-block={item.id}
				className={`mf-tx-item mf-tx-k-${item.type}`}
				data-live-text={live ? "" : undefined}
				hidden={hidden && folds(item)}
			>
				{item.type === "text" ? (
					<>
						<Speech text={item.block.text || ""} live={live} open={running && item === last} cut={!running && !!item.block.interrupted} render={renderText} />
						{/* The last line of a stopped reply says so already. */}
						{item.block.interrupted && !(status === "stopped" && current) && <p className="mf-tx-note">{labels.responseInterrupted}</p>}
					</>
				) : item.type === "reasoning" ? (
					<details className="mf-tx-reasoning">
						<summary>{labels.reasoning}</summary>
						<div className="mf-tx-reasoning-body">
							<MarkdownContent isStreaming={running && item === last}>{item.block.text || ""}</MarkdownContent>
						</div>
					</details>
				) : (
					<WorkLanes {...line} quiet={item.quiet} units={item.units} moved={item.moved} />
				)}
			</Entry>
		);
	};

	const tailLine = tail !== null && (tail || !nested) && tailHost !== null && (
		<div
			className="mf-tx-tail"
			data-run-line={edge}
			data-running={running ? "" : undefined}
			data-failed={status === "failed" ? "" : undefined}
		>
			<span className="mf-tx-tail-slot" data-live-edge={nested ? undefined : edge} aria-hidden>
				{(edge === "none" || nested) && <span className="mf-tx-dot" data-failed={status === "failed" ? "" : undefined} />}
			</span>
			<Phrase text={tail} animate={animate} />
		</div>
	);

	const duration = formatRunDuration(executionTime);
	return (
		<InsideTurn.Provider value>
		<div
			ref={root}
			className="mf-tx"
			data-agent-transcript="1"
			data-run-status={status}
			data-watched={animate ? "" : undefined}
			data-settled={settled ? "" : undefined}
			onClickCapture={(event) => {
				// A step the reader opened stays where it is.
				const step = (event.target as HTMLElement).closest("[data-step-toggle], [data-work-toggle], .mf-tx-reasoning > summary");
				const viewport = step && stopFollowing();
				if (viewport && step instanceof HTMLElement && step.matches('[data-step-toggle][aria-expanded="false"]')) {
					revealDetail(step, viewport);
				}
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
				{!tailHost && tailLine}
			</div>
			{watched && !nested && (
				<span className="sr-only" role="status" aria-atomic="true">
					{spoken}
				</span>
			)}
			{tailHost && createPortal(tailLine, tailHost)}
			{!nested && <LiveEdge
				state={edge}
				doing={doing}
				work={work}
				alone={flow.length === 0}
				mark={activityMark ?? (waitingMark ? () => waitingMark : packageMark)}
				watched={watched}
				fresh={fresh}
				reducedMotion={reducedMotion}
			/>}
		</div>
		</InsideTurn.Provider>
	);
}
