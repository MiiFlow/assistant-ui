import type { ReactNode } from "react";

/** The run's state as its mark shows it. */
export type ActivityState = "running" | "waiting" | "done" | "failed" | "stopped";

/** What a running reply is busy with. */
export type ActivityDoing = "thinking" | "working" | "writing";

/**
 * A host's mark for a run, drawn per state. It is the only thing that says the
 * agent is thinking, so it should look like it.
 *
 * `live` is true when this message was on screen while it ran, so a mark can
 * play its completion once. It is false for a message loaded already finished,
 * which must not perform. `doing` is set while the run goes on.
 *
 * The mark inherits `--mf-look-x` and `--mf-look-y` (-1 to 1), the direction of
 * a pointer nearby; 0 when there is none.
 */
export type ActivityMarkRenderer = (state: ActivityState, meta: { live: boolean; doing?: ActivityDoing }) => ReactNode;

export type SpecialistState = "queued" | "running" | "waiting" | "done" | "failed" | "stopped";

/** A host's face for a specialist, by its handle. `index` is its place in the
 *  team, so that faces side by side need not move in step. */
export type SpecialistMarkRenderer = (
	handle: string,
	meta: { state: SpecialistState; live: boolean; index: number },
) => ReactNode;

/** Every string a turn's work renders. Override any subset. */
export interface ActivityLabels {
	/** Read out before the first output. To the eye, the mark says it. */
	thinking: string;
	/** The connection dropped and the reply is being fetched again. */
	reconnecting: string;
	working: string;
	/** The run stopped for the reader. */
	waiting: string;
	/** Host-owned work goes on after the reply. */
	background: string;
	needsAttention: string;
	/** Read out when the reply is complete. */
	complete: string;
	failed: string;
	stopped: string;
	/** `duration` is null when the run reported no time. */
	worked: (duration: string | null) => string;
	steps: (count: number) => string;
	/** A line that stands for several lookups: the latest one, and how many more. */
	andMore: (phrase: string, count: number) => string;
	/** A step that failed without saying why. */
	stepFailed: string;
	someFailed: (count: number) => string;
	queued: string;
	awaitingApproval: string;
	approved: string;
	declined: string;
	interrupted: string;
	done: string;
	reasoning: string;
	collapse: string;
	expand: string;
	/** Tag on a tool call that changes data. */
	write: string;
	/** Under speech a retry or failure cut short. */
	responseInterrupted: string;
}

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

export const DEFAULT_ACTIVITY_LABELS: ActivityLabels = {
	thinking: "Thinking",
	reconnecting: "Reconnecting",
	working: "Working",
	waiting: "Waiting for you",
	background: "Working in the background",
	needsAttention: "Needs attention",
	complete: "Reply complete",
	failed: "This reply stopped before it finished",
	stopped: "Stopped",
	worked: (duration) => (duration ? `Worked for ${duration}` : "Worked"),
	steps: (count) => plural(count, "step"),
	andMore: (phrase, count) => `${phrase} and ${count} more`,
	stepFailed: "Failed",
	someFailed: (count) => `${count} failed`,
	queued: "Queued",
	awaitingApproval: "Waiting for approval",
	approved: "Approved",
	declined: "Declined",
	interrupted: "Interrupted",
	done: "Done",
	reasoning: "Reasoning",
	collapse: "Hide the steps",
	expand: "Show the steps",
	write: "write",
	responseInterrupted: "Response interrupted",
};
