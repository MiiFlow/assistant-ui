import { memo, useState, type ReactNode } from "react";
import { formatDuration, formatElapsed } from "../reasoning/atoms";
import { Chevron } from "../reasoning/icons";
import { SubagentBody } from "../reasoning/SubagentBlock";
import { humanizeToolName } from "../reasoning/tool-label";
import { stripCitationMarkers } from "../../utils/citations";
import { ActivityFace } from "./ActivityFace";
import type { WorkUnit } from "./flow";
import type { ActivityLabels, SpecialistMarkRenderer } from "./labels";
import { LONG_STEP_SECONDS, cutOff, describe, laneSeconds, laneStatus, type LaneStatus, type RunStatus } from "./lane";
import { leanChildren, restChildren } from "./look";
import { Phrase, useReadable } from "./Phrase";
import { stepKind, type StepKind } from "./step-kind";
import { Ending, StepGlyph } from "./StepGlyph";
import { useToolActivity } from "./ToolActivity";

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

/** The package's own face for a specialist. */
const packageSpecialist: SpecialistMarkRenderer = (_, { state, live, index }) => (
	<ActivityFace className="mf-tx-mate-face" mood={state === "running" ? "working" : state} live={live} index={index} size={24} />
);

/** What the picture alone says about a step whose words stay the same. */
const unsaid = (status: LaneStatus, action: string, toolDone: string | null | undefined, labels: ActivityLabels) =>
	status === "queued" ? labels.queued : status === "done" && !action && !toolDone ? labels.done : undefined;

interface LineProps {
	run: RunStatus;
	now: number;
	labels: ActivityLabels;
	/** On screen while it ran: its changes may move. */
	animate: boolean;
	/** The host's faces for specialists. */
	specialistMark?: SpecialistMarkRenderer;
}

/** Everything a line shows that must change together. */
interface LineView {
	key: string;
	title: string;
	action: string;
	status: LaneStatus;
	/** How many lookups the line stands for. */
	count?: number;
	/** All it stands for, said in words. */
	spoken?: string;
	/** Some of them failed. */
	partial?: boolean;
	/** Cut off because the reply was stopped. */
	stopped?: boolean;
	/** The picture beside it. */
	kind: StepKind;
}

/**
 * What a line shows now, and whether it is open. While the reply runs, each
 * state is held long enough to read. Once it ends there is only one to show.
 */
function useLine(view: LineView, run: RunStatus, animate: boolean, defaultOpen: boolean) {
	const [expanded, setExpanded] = useState<boolean | null>(null);
	const open = expanded ?? defaultOpen;
	const shown = useReadable(view, animate && run === "running");
	// What the line was when it appeared never performs; what it becomes does.
	const [bornAs] = useState(view.status);
	return { open, toggle: () => setExpanded(!open), shown, performs: animate && shown.status !== bornAs };
}

/** One line, and what it opens to. */
function Line({
	view,
	run,
	animate,
	time,
	writes,
	aside,
	defaultOpen = false,
	onToggle,
	tokens,
	children,
}: {
	view: LineView;
	run: RunStatus;
	animate: boolean;
	time?: string;
	writes?: string | null;
	/** What only the picture says, for a screen reader. */
	aside?: string;
	defaultOpen?: boolean;
	onToggle?: (open: boolean) => void;
	/** The pictures of the first `count` lookups, in place of the step's own.
	 *  `alone`: how a lookup by itself stands, which changes with its words. */
	tokens?: (count: number, alone?: LaneStatus) => ReactNode;
	children: ReactNode;
}) {
	const { open, toggle, shown, performs } = useLine(view, run, animate, defaultOpen);
	// Held words may stand for a lookup that has since been left out.
	const count = Math.min(shown.count ?? 1, view.count ?? 1);
	// Its words come in late only the first time it runs. Another lookup joining
	// a finished line exchanges words that are already there.
	const [arriving, setArriving] = useState(animate && view.status === "running");
	if (arriving && shown.status !== "running") setArriving(false);
	return (
		<div
			className="mf-tx-lane"
			data-status={shown.status}
			data-partial={shown.partial ? "" : undefined}
			data-stopped={shown.stopped ? "" : undefined}
			data-arrived={arriving ? "" : undefined}
		>
			<button
				type="button"
				className="mf-tx-lane-row mf-focus"
				data-step-toggle=""
				data-tokens={tokens && (count > 1 ? "many" : "one")}
				title={[shown.spoken ?? shown.title, shown.action].filter(Boolean).join(": ")}
				aria-expanded={open}
				onClick={() => {
					toggle();
					onToggle?.(!open);
				}}
			>
				{tokens?.(count, shown.count === 1 ? shown.status : undefined) ?? (
					<span className="mf-tx-slot" aria-hidden>
						<StepGlyph kind={shown.kind} status={shown.status} partial={false} draw={performs} enter={animate} />
					</span>
				)}
				<span className="mf-tx-lane-text">
					<span className="mf-tx-lane-title" aria-hidden={shown.spoken ? true : undefined}>
						<Phrase text={shown.title} animate={animate} start={tokens && Math.min(count, MAX_TOKENS) * TOKEN_PX} />
					</span>
					{shown.spoken && <span className="sr-only">{shown.spoken}</span>}
					{/* Spaces and dots are text, so the line also reads right aloud. */}
					{writes && <>{" "}<span className="mf-tx-tag">{writes}</span></>}
					{shown.action && <span className="mf-tx-lane-act"> · {shown.action}</span>}
					{aside && <span className="sr-only"> · {aside}</span>}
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

/** One tool call on its own line. `detail` lists it inside an opened line. */
function Lane({ unit, run, now, labels, animate, detail = false, open = false }: LineProps & { unit: WorkUnit; detail?: boolean; open?: boolean }) {
	const resolveActivity = useToolActivity();
	const activity = resolveActivity(unit.chunk);
	const status = laneStatus(unit, run, activity);
	const { title, action } = describe(unit, status, run, labels);
	const seconds = activity ? undefined : laneSeconds(unit, status, now);
	const time =
		seconds == null
			? undefined
			: status === "running"
				? seconds >= LONG_STEP_SECONDS || detail
					? formatElapsed(seconds)
					: undefined
				: detail
					? formatDuration(seconds)
					: undefined;
	const view = { title: activity?.title ?? title, action: activity?.label ?? action, status, stopped: !activity && status === "interrupted" && run === "stopped" };
	const kind = stepKind(unit.chunk.toolName, unit.chunk.toolWrites);
	return (
		<Line
			view={{ ...view, kind, key: `${status}|${view.title}|${view.action}` }}
			run={run}
			animate={animate}
			time={time}
			writes={unit.chunk.toolWrites ? labels.write : null}
			aside={activity ? undefined : unsaid(status, action, unit.chunk.toolDone, labels)}
			defaultOpen={activity?.defaultExpanded ?? open}
		>
			{activity?.details ?? <ToolOutput unit={unit} status={status} />}
		</Line>
	);
}

/** How many pictures a line has room for, and how far apart they stand. */
const MAX_TOKENS = 5;
const TOKEN_PX = 28;

/** One lookup among others: what it is, and how it stands. */
function Token({ unit, status, said, animate }: { unit: WorkUnit; status: LaneStatus; said: string; animate: boolean }) {
	const [bornAs] = useState(status);
	return (
		<span title={said}>
			<StepGlyph kind={stepKind(unit.chunk.toolName)} status={status} partial={false} draw={animate && status !== bornAs} enter={animate} />
		</span>
	);
}

/** A picture for each lookup, in the order they began. */
function Tokens({ units, states, name, animate }: { units: WorkUnit[]; states: LaneStatus[]; name: (unit: WorkUnit, status: LaneStatus) => string; animate: boolean }) {
	const hidden = units.length > MAX_TOKENS ? units.length - MAX_TOKENS + 1 : 0;
	// They make room only for one that joins in front of the reader.
	const [before] = useState(hidden);
	return (
		<span className="mf-tx-slot mf-tx-tokens" data-slid={animate && hidden > before ? hidden % 2 : undefined} aria-hidden>
			{hidden > 0 && (
				<span className="mf-tx-glyph mf-tx-more" data-status={states.slice(0, hidden).includes("running") ? "running" : undefined}>
					+{hidden}
				</span>
			)}
			{units.slice(hidden).map((unit, i) => (
				<Token key={unit.id} unit={unit} status={states[hidden + i]!} said={name(unit, states[hidden + i]!)} animate={animate} />
			))}
		</span>
	);
}

/** The newest that came back. Those that ran together did not end in the order they began. */
function lastBack(units: WorkUnit[], states: LaneStatus[]): WorkUnit | undefined {
	return units.filter((_, i) => states[i] === "done").reduce<WorkUnit | undefined>(
		(last, unit) => (last?.endedAt != null && unit.endedAt != null && unit.endedAt < last.endedAt ? last : unit),
		undefined,
	);
}

/**
 * The lookups between two sentences, as one line: a picture for each, and the
 * words of the one under way, then of the last to come back. Those that run
 * together are lit together; one that follows another takes the next place. It
 * opens to each.
 */
function LookupLine({ units, ...line }: LineProps & { units: WorkUnit[] }) {
	const { run, now, labels, animate } = line;
	const states = units.map((unit) => laneStatus(unit, run));
	const running = units.filter((_, i) => states[i] === "running");
	const failed = states.filter((s) => s === "failed").length;
	const only = units.length === 1;
	// The one lookup the reader opened stays open when another joins it.
	const [reading, setReading] = useState<string | null>(null);
	// Speak for the newest step under way or about to be, else the newest that
	// came back: what just joined is the news, not what was there before it.
	const subject = running[running.length - 1] ?? units[states.lastIndexOf("queued")] ?? units[states.indexOf("waiting")] ?? lastBack(units, states) ?? units[units.length - 1]!;
	const subjectStatus = states[units.indexOf(subject)]!;
	const status: LaneStatus =
		!running.length && states.includes("interrupted") ? "interrupted" : subjectStatus;
	const said = describe(subject, subjectStatus, run, labels);
	const title = said.title;
	const count = units.length;
	const action = !only && failed ? labels.someFailed(failed) : status === subjectStatus ? said.action : cutOff(run, labels);
	const longest = Math.max(0, ...running.map((unit) => laneSeconds(unit, "running", now) ?? 0));
	return (
		<Line
			view={{ key: `${status}|${title}|${action}|${count}`, title, action, status, count, spoken: only ? undefined : labels.andMore(title, count - 1), kind: stepKind(subject.chunk.toolName), partial: !only && failed > 0 && status === "done", stopped: status === "interrupted" && run === "stopped" && (only || !failed) }}
			run={run}
			animate={animate}
			aside={unsaid(status, action, subject.chunk.toolDone, labels)}
			onToggle={only ? (open) => setReading(open ? subject.id : null) : undefined}
			time={longest >= LONG_STEP_SECONDS ? formatElapsed(longest) : undefined}
			tokens={(count, alone) => (
				<Tokens units={units.slice(0, count)} states={only && alone ? [alone] : states} name={(unit, state) => describe(unit, state, run, labels).title} animate={animate} />
			)}
		>
			{only ? (
				<ToolOutput unit={subject} status={subjectStatus} />
			) : (
				units.map((unit) => (
					<Lane key={unit.id} unit={unit} {...line} animate={false} detail open={unit.id === reading} />
				))
			)}
		</Line>
	);
}

/** One specialist, on one line: who it is, what it is doing, then what it
 *  found. The line looks the same throughout; its mark says how it stands. */
function Teammate({ unit, index, run, now, labels, animate, specialistMark = packageSpecialist, settled, onOpen }: LineProps & {
	unit: WorkUnit & { kind: "subagent" };
	index: number;
	/** All are back and the reply has moved on: who is back is no longer news. */
	settled: boolean;
	onOpen: () => void;
}) {
	const status = laneStatus(unit, run);
	const { title, action } = describe(unit, status, run, labels);
	const { open, toggle, shown, performs } = useLine(
		{ key: `${status}|${action}`, title, action, status, kind: "tool", stopped: status === "interrupted" && run === "stopped" },
		run,
		animate,
		false,
	);
	const seconds = status === "running" ? laneSeconds(unit, status, now) : undefined;
	const [enters] = useState(animate);
	return (
		<div
			className="mf-tx-lane mf-tx-mate"
			data-enters={enters ? "" : undefined}
			data-status={shown.status}
			data-stopped={shown.stopped ? "" : undefined}
		>
			<button
				type="button"
				className="mf-tx-lane-row mf-tx-mate-row mf-focus"
				data-step-toggle=""
				title={[title, shown.action].filter(Boolean).join(": ")}
				aria-expanded={open}
				onClick={() => {
					if (!open) onOpen();
					toggle();
				}}
			>
				<span className="mf-tx-slot" aria-hidden>
					<span className="mf-tx-mate-mark">
						<span className="mf-tx-mate-who">
							{specialistMark(unit.data.subagentType, {
								state: shown.status === "interrupted" ? "stopped" : shown.status,
								live: performs,
								index,
							})}
						</span>
						{(shown.status !== "done" || !settled) && <Ending status={shown.status} draw={performs} />}
					</span>
				</span>
				<span className="mf-tx-mate-text">
					<span className="mf-tx-mate-name">{title}</span>
					{/* A name does not say it finished; the mark does, to the eye. */}
					{shown.status === "done" && shown.action && <span className="sr-only"> {labels.done}</span>}
					{" "}
					<span className="mf-tx-lane-act">
						{/* Before its first step it has nothing to add to the heading. Only a
						    narrow line, which has a row of its own for this, shows it. */}
						{shown.action === labels.working ? (
							<span className="mf-tx-idle">{shown.action}</span>
						) : (
							<Phrase text={shown.action || (shown.status === "done" ? labels.done : "")} animate={animate} />
						)}
					</span>
				</span>
				<span className="mf-tx-mate-end">
					{seconds != null && seconds >= LONG_STEP_SECONDS && <span className="mf-tx-lane-time">{formatElapsed(seconds)}</span>}
					<span className="mf-tx-chev" aria-hidden>
						<Chevron size={11} />
					</span>
				</span>
			</button>
			{open && (
				<div className="mf-tx-lane-body">
					<SubagentBody data={unit.data} interrupted={status === "interrupted"} />
				</div>
			)}
		</div>
	);
}

/**
 * The specialists sent out together: a line that counts who is back, and one
 * line for each under it. Once all are back and the reply has moved on, they
 * fold into the first line, unless the reader is among them. A reply that ends
 * with them leaves them open: nothing moves because a reply is over.
 */
function Team({ units, moved, ...line }: LineProps & { units: WorkUnit[]; moved: boolean }) {
	const { run, labels, animate } = line;
	const states = units.map((unit) => laneStatus(unit, run));
	const count = (status: LaneStatus) => states.filter((s) => s === status).length;
	const failed = count("failed");
	const back = count("done") + failed;
	const over = back === units.length;
	const status: LaneStatus = over
		? failed === units.length ? "failed" : "done"
		: count("running") || count("queued") ? "running" : count("waiting") ? "waiting" : "interrupted";
	const first = describe(units[0]!, states[0]!, run, labels).title;
	const say = over ? labels.teamDone : status === "interrupted" ? labels.teamCutOff : labels.teamWorking;
	const title = say(units.length, first);
	const action = [
		status === "interrupted" && cutOff(run, labels),
		status === "waiting" && labels.awaitingApproval,
		!over && back > 0 && status !== "interrupted" && labels.teamBack(back),
		failed > 0 && labels.someFailed(failed),
	].filter(Boolean).join(" · ");
	const [chosen, setChosen] = useState<boolean | null>(null);
	const open = chosen ?? !(over && moved);
	// A reply loaded with them folded does not build what nobody has asked for.
	const [built, setBuilt] = useState(open);
	if (open && !built) setBuilt(true);
	const [bornAs] = useState(status);
	// As in `Line`: its words come in late once, not when another one joins.
	const [arriving, setArriving] = useState(animate && status === "running");
	if (arriving && status !== "running") setArriving(false);
	return (
		<div
			className="mf-tx-team"
			data-open={open ? "" : undefined}
			// The faces look at a pointer that is among them.
			onPointerMove={animate ? (event) => event.pointerType === "mouse" && leanChildren(event.currentTarget, event.clientX, event.clientY) : undefined}
			onPointerLeave={animate ? (event) => restChildren(event.currentTarget) : undefined}
		>
			<div
				className="mf-tx-lane"
				data-status={status}
				data-partial={failed > 0 && status === "done" ? "" : undefined}
				data-stopped={status === "interrupted" && run === "stopped" ? "" : undefined}
				data-arrived={arriving ? "" : undefined}
			>
				<button type="button" className="mf-tx-lane-row mf-focus" data-step-toggle="" aria-expanded={open} onClick={() => setChosen(!open)}>
					<span className="mf-tx-slot" aria-hidden>
						<StepGlyph kind="team" status={status} partial={failed > 0 && status === "done"} draw={animate && status !== bornAs && (status !== "done" || failed > 0)} enter={animate} />
					</span>
					<span className="mf-tx-lane-text">
						<span className="mf-tx-lane-title">
							<Phrase text={title} animate={animate} />
						</span>
						{action && <span className="mf-tx-lane-act"> · {action}</span>}
						<span className="mf-tx-chev" aria-hidden>
							<Chevron size={11} />
						</span>
					</span>
				</button>
			</div>
			{built && (
				// Folding would drop the focus of a reader who has come here by keyboard.
				<div className="mf-tx-mates" onFocus={() => setChosen((now) => now ?? true)}>
					<div>
						{units.map((unit, index) =>
							unit.kind === "subagent" ? <Teammate key={unit.id} unit={unit} index={index} {...line} settled={over && moved} onOpen={() => setChosen(true)} /> : null,
						)}
					</div>
				</div>
			)}
		</div>
	);
}

type WorkProps = LineProps & {
	quiet: boolean;
	units: WorkUnit[];
	/** Something came after this work. */
	moved: boolean;
};

/** Finished work looks the same whatever the time is, so it is drawn once. */
function settled(before: WorkProps, after: WorkProps): boolean {
	return (
		before.run === after.run &&
		before.labels === after.labels &&
		before.animate === after.animate &&
		before.quiet === after.quiet &&
		before.moved === after.moved &&
		before.specialistMark === after.specialistMark &&
		before.units.length === after.units.length &&
		after.units.every((unit, i) => {
			const was = before.units[i]!;
			return unit.finished && was.finished && unit.id === was.id && unit.chunk === was.chunk;
		})
	);
}

/** Work in the flow of the conversation: a line, or a team. */
export const WorkLanes = memo(function WorkLanes({ quiet, units, moved, ...line }: WorkProps) {
	if (quiet) return <LookupLine units={units} {...line} />;
	return units[0]!.kind === "subagent" ? <Team units={units} moved={moved} {...line} /> : <Lane unit={units[0]!} {...line} />;
}, settled);
