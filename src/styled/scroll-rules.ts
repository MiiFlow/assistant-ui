/** Bubbles from content the reader opens or closes: the list stops following the
 *  bottom, so what was pressed stays where it is while the content resizes. */
export const HOLD_POSITION = "chat-hold-position";

/** How close to the bottom counts as "at the live edge". */
export const EDGE_PX = 24;

/** The scroll geometry a decision reads; a scrolling element satisfies it. */
export type ScrollBox = Pick<HTMLElement, "scrollTop" | "scrollHeight" | "clientHeight">;

/**
 * Where the reader is after scrolling, and whether the transcript follows new
 * output from here.
 *
 * Sending pins the question near the top and holds it while the answer
 * streams in below. `pinTop` is the scroll offset of that pin, or null when
 * nothing is pinned. The hold ends only at the bottom of an answer that has
 * outgrown the screen. While the answer still fits, the bottom *is* the pin,
 * so following it would mean nothing and would drag the question away as soon
 * as the answer grows. Once the answer is longer, a reader who has scrolled
 * all the way down has caught up, and from there the transcript follows new
 * output. With no pin, reaching the bottom always resumes following.
 */
export function readScroll(
  { scrollTop, scrollHeight, clientHeight }: ScrollBox,
  pinTop: number | null,
): { atEdge: boolean; follow: boolean } {
  const atEdge = scrollHeight - scrollTop - clientHeight <= EDGE_PX;
  const outgrown = pinTop === null || scrollHeight - clientHeight > pinTop + EDGE_PX;
  return { atEdge, follow: atEdge && outgrown };
}

/**
 * Whether the viewport left the path of a programmatic smooth scroll toward
 * `target`. A glide moves monotonically from where it was last seen (`from`)
 * toward its target, so a position outside that range can only come from
 * something else scrolling the viewport. Stopping short on the path is not a
 * takeover: a busy main thread stalls a glide without the reader doing
 * anything, and the reader's own gestures are caught where they happen.
 */
export function glideOffPath({
  from,
  target,
  scrollTop,
}: {
  from: number;
  target: number;
  scrollTop: number;
}): boolean {
  const low = Math.min(from, target) - 1;
  const high = Math.max(from, target) + 1;
  return scrollTop < low || scrollTop > high;
}

/** Output this much taller than what was last seen is worth pointing at: about
 *  two lines, more than the "Stopped" and time that close a reply. */
export const UNSEEN_PX = 64;

// Not even its first line has been seen.
const NOTHING_SEEN = -UNSEEN_PX - 1;

/** The transcript's end: its last message with whatever a host shows after it. */
export interface Tail {
  id: string | undefined;
  /** How many messages the transcript has. */
  count: number;
  height: number;
  width: number;
}

/**
 * How much of the transcript's end the reader has seen, now that it measures
 * `now` and measured `before` a moment ago. `inView`: the end is on screen.
 * `own`: the reader opened or closed something.
 */
export function seenAfter(
  seen: Tail | null,
  before: Tail | null,
  now: Tail,
  { inView, own }: { inView: boolean; own: boolean },
): Tail {
  if (!seen || !before || inView) return now;
  const added = now.id !== before.id && now.count > before.count;
  if (added) return { ...now, height: NOTHING_SEEN };
  // Rewrapped text and opened details change the height without adding output.
  const reshaped = own || now.width !== before.width ? now.height - before.height : 0;
  // A shorter end was replaced or tidied; what grows from here is new.
  return { ...now, height: Math.max(NOTHING_SEEN, Math.min(seen.height + reshaped, now.height)) };
}

export const hasUnseenOutput = (seen: Tail, now: Tail): boolean =>
  now.height > seen.height + UNSEEN_PX;

/** Whether the browser pulled the viewport up from `last` because content got
 *  shorter: it sits at the bottom, above where it was. */
export function clampedTo(
  { scrollTop, scrollHeight, clientHeight }: ScrollBox,
  last: number,
): boolean {
  return scrollTop < last - 1 && scrollTop >= scrollHeight - clientHeight - 1;
}

/**
 * Whether the viewport is somewhere the list did not leave it (`expected`),
 * clamps aside. A move down while following is not a reason to stop: the
 * bottom is about to absorb it.
 */
export function movedByReader(scrollTop: number, expected: number, following: boolean): boolean {
  return Math.abs(scrollTop - expected) > 1 && !(following && scrollTop > expected);
}
