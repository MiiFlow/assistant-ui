import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "./use-reduced-motion";

/** The share of the backlog released each frame settles within about this long,
 *  so text is never more than a fraction of a second behind the stream. */
const CATCH_UP_MS = 110;
/** Slowest release, in characters per millisecond: a trickle still moves. */
const MIN_RATE = 0.06;
/** A frame this late means the tab was asleep: show everything, replay nothing. */
const STALE_FRAME_MS = 250;

/** The next release position, `dt` ms after `at`, towards `target`. */
export function advanceText(at: number, target: number, dt: number): number {
	if (at >= target || dt > STALE_FRAME_MS) return target;
	const backlog = target - at;
	return Math.min(target, at + Math.max(MIN_RATE * dt, backlog * (1 - Math.exp(-dt / CATCH_UP_MS))));
}

/** Chinese, Japanese and Korean are written without spaces: any character may end the cut. */
const UNSPACED = /[\s\u3000-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]/;

/** Where to cut `text` at or before `at`, so a word never appears in halves. */
export function wordBoundary(text: string, at: number): number {
	if (at >= text.length) return text.length;
	for (let i = Math.floor(at); i > 0; i--) if (UNSPACED.test(text[i - 1]!)) return i;
	return 0;
}

/**
 * `text` released at an even pace while it streams. Tokens arrive in bursts;
 * this spreads a burst over the next few frames. What is on screen at mount
 * shows at once, and so does everything when the stream ends.
 */
export function useSmoothText(text: string, live: boolean): string {
	const reducedMotion = usePrefersReducedMotion();
	const smooth = live && !reducedMotion && typeof requestAnimationFrame === "function";
	const [shown, setShown] = useState(text.length);
	const position = useRef(text.length);
	// Whatever has been on screen stays: the cut only ever moves forward.
	if (!smooth && shown !== text.length) setShown(text.length);
	useEffect(() => {
		if (!smooth) {
			position.current = text.length;
			return;
		}
		position.current = Math.min(position.current, text.length);
		if (position.current >= text.length) return;
		let frame = 0;
		let last = performance.now();
		const tick = (now: number) => {
			position.current = document.hidden
				? text.length
				: advanceText(position.current, text.length, Math.max(0, now - last));
			last = now;
			const cut = wordBoundary(text, position.current);
			setShown((before) => Math.max(before, cut));
			if (position.current < text.length) frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [text, smooth]);
	return smooth && shown < text.length ? text.slice(0, shown) : text;
}
