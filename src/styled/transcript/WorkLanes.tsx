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
import { StepGlyph } from "./StepGlyph";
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
	<ActivityFace className="mf-tx-mate-face" mood={state === "running" ? "working" : state} live={live} index={index} size={32} />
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
	/** Some of the lookups the line stands for failed. */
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
	more = false,
	time,
	writes,
	aside,
	defaultOpen = false,
	onToggle,
	children,
}: {
	view: LineView;
	run: RunStatus;
	animate: boolean;
	/** It stands for several steps. */
	more?: boolean;
	time?: string;
	writes?: string | null;
	/** What only the picture says, for a screen reader. */
	aside?: string;
	defaultOpen?: boolean;
	onToggle?: (open: boolean) => void;
	children: ReactNode;
}) {
	const { open, toggle, shown, performs } = useLine(view, run, animate, defaultOpen);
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
				title={[shown.title, shown.action].filter(Boolean).join(": ")}
				aria-expanded={open}
				onClick={() => {
					toggle();
					onToggle?.(!open);
				}}
			>
				<span className="mf-tx-slot" aria-hidden>
					<StepGlyph kind={shown.kind} status={shown.status} partial={!!shown.partial} draw={performs} enter={animate} more={more} />
				</span>
				<span className="mf-tx-lane-text">
					<span className="mf-tx-lane-title">
						<Phrase text={shown.title} animate={animate} />
					</span>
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

/**
 * The lookups between two sentences, as one line: what is being looked up now,
 * then the last thing found and how many more there were. It opens to each.
 */
function LookupLine({ units, ...line }: LineProps & { units: WorkUnit[] }) {
	const { run, now, labels, animate } = line;
	const states = units.map((unit) => laneStatus(unit, run));
	const running = units.filter((_, i) => states[i] === "running");
	const failed = states.filter((s) => s === "failed").length;
	const only = units.length === 1;
	// The one lookup the reader opened stays open when another joins it.
	const [reading, setReading] = useState<string | null>(null);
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
			view={{ key: `${status}|${title}|${action}`, title, action, status, kind: stepKind(subject.chunk.toolName), partial: !only && failed > 0 && status === "done", stopped: status === "interrupted" && run === "stopped" && (only || !failed) }}
			run={run}
			animate={animate}
			more={!only}
			aside={unsaid(status, action, subject.chunk.toolDone, labels)}
			onToggle={only ? (open) => setReading(open ? subject.id : null) : undefined}
			time={longest >= LONG_STEP_SECONDS ? formatElapsed(longest) : undefined}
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

/** One specialist: who it is, what it is doing, then what it found. */
function Teammate({ unit, index, run, now, labels, animate, specialistMark = packageSpecialist }: LineProps & { unit: WorkUnit & { kind: "subagent" }; index: number }) {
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
				onClick={toggle}
			>
				<span className="mf-tx-mate-mark" aria-hidden>
					{specialistMark(unit.data.subagentType, {
						state: shown.status === "interrupted" ? "stopped" : shown.status,
						live: performs,
						index,
					})}
				</span>
				<span className="mf-tx-mate-text">
					<span className="mf-tx-mate-name">{title}</span>
					{/* A name does not say it finished; the face does, to the eye. */}
					{shown.status === "done" && shown.action && <span className="sr-only"> {labels.done}</span>}
					{" "}
					<span className="mf-tx-lane-act">
						<Phrase text={shown.action || (shown.status === "done" ? labels.done : "")} animate={animate} />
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

/** The specialists sent out together, as one team. */
function Team({ units, ...line }: LineProps & { units: WorkUnit[] }) {
	return (
		<div
			className="mf-tx-team"
			// The faces look at a pointer that is among them.
			onPointerMove={line.animate ? (event) => event.pointerType === "mouse" && leanChildren(event.currentTarget, event.clientX, event.clientY) : undefined}
			onPointerLeave={line.animate ? (event) => restChildren(event.currentTarget) : undefined}
		>
			{units.map((unit, index) =>
				unit.kind === "subagent" ? <Teammate key={unit.id} unit={unit} index={index} {...line} /> : null,
			)}
		</div>
	);
}

type WorkProps = LineProps & { quiet: boolean; units: WorkUnit[] };

/** Finished work looks the same whatever the time is, so it is drawn once. */
function settled(before: WorkProps, after: WorkProps): boolean {
	return (
		before.run === after.run &&
		before.labels === after.labels &&
		before.animate === after.animate &&
		before.quiet === after.quiet &&
		before.specialistMark === after.specialistMark &&
		before.units.length === after.units.length &&
		after.units.every((unit, i) => {
			const was = before.units[i]!;
			return unit.finished && was.finished && unit.id === was.id && unit.chunk === was.chunk;
		})
	);
}

/** Work in the flow of the conversation: a line, or a team. */
export const WorkLanes = memo(function WorkLanes({ quiet, units, ...line }: WorkProps) {
	if (quiet) return <LookupLine units={units} {...line} />;
	return units[0]!.kind === "subagent" ? <Team units={units} {...line} /> : <Lane unit={units[0]!} {...line} />;
}, settled);
