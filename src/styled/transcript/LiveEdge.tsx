import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { injectBeamerKeyframes } from "../../utils/beamer";
import type { ActivityDoing, ActivityMarkRenderer, ActivityState, ActivityWork } from "./labels";
import { NOTICE_PX, look, rest } from "./look";

/**
 * How the run stands, as its mark shows it.
 *
 * `run` something is happening, `wait` it is the reader's turn, `rest`
 * finished, `off` ended early, `fail` broke off. `none` draws nothing.
 */
export type EdgeState = "run" | "wait" | "rest" | "off" | "fail" | "none";

const MARK_STATE: Record<Exclude<EdgeState, "none">, ActivityState> = {
	run: "running",
	wait: "waiting",
	rest: "done",
	off: "stopped",
	fail: "failed",
};

/** The last character of the text being written, unless it sits in code or a
 *  table, where a cursor would read as part of the content. */
function textEnd(host: Element): DOMRect | null {
	let node: Node | null = host;
	while (node && node.nodeType !== Node.TEXT_NODE) {
		let child: Node | null = node.lastChild;
		while (child && !child.textContent?.trim()) child = child.previousSibling;
		node = child;
	}
	if (!node || node.parentElement?.closest("pre, table")) return null;
	const length = node.textContent!.trimEnd().length;
	const range = document.createRange();
	if (!length || typeof range.getClientRects !== "function") return null;
	range.setStart(node, length - 1);
	range.setEnd(node, length);
	const rects = range.getClientRects();
	return rects[rects.length - 1] ?? null;
}

/** The send button of the chat this element belongs to. */
function sendButton(from: Element): Element | null {
	for (let el: Element | null = from; el; el = el.parentElement) {
		const found = el.querySelector("[data-chat-send]");
		if (found) return found;
	}
	return null;
}

/** An act stays this long, so short steps do not make the mark change its mind. */
const ACT_MS = 1200;
/** A pause between two steps is only thinking once it lasts. */
const PAUSE_MS = 700;

/** What the mark shows of a running reply: what it does now, at a pace to follow. */
function useAct(doing: ActivityDoing, work: ActivityWork | undefined, state: EdgeState) {
	const on = state === "run";
	const [shown, setShown] = useState({ doing, work });
	const since = useRef(0);
	const same = shown.doing === doing && shown.work === work;
	// Off, it keeps up, so turning on does not bring back an old act. Fading
	// out, it stays as it was.
	if (!on && state !== "none" && !same) setShown({ doing, work });
	useEffect(() => {
		since.current = performance.now();
	}, [shown]);
	useEffect(() => {
		if (!on || same) return;
		const left = since.current + ACT_MS - performance.now();
		const timer = setTimeout(() => setShown({ doing, work }), Math.max(left, doing === "thinking" ? PAUSE_MS : 0));
		return () => clearTimeout(timer);
	}, [on, same, doing, work]);
	return shown;
}

/** How far short of its place a pushed mark starts: within the gap above the slot. */
const PUSHED_PX = 4;

interface Point {
	x: number;
	y: number;
}

/** Moves the mark toward the slot its state names and stops when it is there,
 *  and keeps the cursor at the end of the words while they are written. */
function createFollower(greet: () => void) {
	let el: HTMLElement | null = null;
	let caret: HTMLElement | null = null;
	let state: EdgeState = "none";
	let writing = false;
	let still = false;
	let pointer: Point | null = null;
	let at: Point | null = null;
	let last = 0;
	let frame = 0;

	/** This turn's own slot, or the one in the message's footer: a transcript
	 *  inside an opened step has slots of its own. */
	const slot = (selector: string, root: Element) => {
		const own = el?.closest(".mf-tx");
		return [...root.querySelectorAll(selector)].find((found) => (found.closest(".mf-tx") ?? own) === own);
	};

	const glance = (x: number, y: number) => {
		if (!el) return;
		if (!pointer || still) return rest(el);
		const came = look(el, pointer.x - x, pointer.y - y);
		if (came && state === "rest") greet();
	};

	function step(now: number) {
		frame = 0;
		const parent = el?.offsetParent;
		if (!el || !parent) return;
		const root = el.closest("[data-live-root]") ?? parent;
		const origin = parent.getBoundingClientRect();
		const box = state === "none" ? undefined : slot(`[data-live-edge="${state}"]`, root)?.getBoundingClientRect();
		const words = writing ? slot("[data-live-text]", root) : undefined;
		const end = words && textEnd(words);
		if (caret) {
			caret.style.opacity = end ? "1" : "0";
			if (end) caret.style.transform = `translate(${(end.right - origin.left + 4).toFixed(1)}px,${(end.top - origin.top + end.height / 2).toFixed(1)}px)`;
		}
		el.style.opacity = box ? "1" : "0";
		// A frame is stamped when it began, which may be before it was asked for.
		const dt = Math.max(0, now - last);
		last = now;
		let moving = false;
		if (box) {
			const to = { x: box.left - origin.left + box.width / 2, y: box.top - origin.top + box.height / 2 };
			if (!at || still || dt > 250) at = to;
			else {
				const ease = 1 - Math.exp(-Math.min(50, dt) / 48);
				// What arrives takes the mark's place and pushes it down ahead of
				// itself: gliding all the way, the mark would lie over new words.
				const y = Math.max(at.y, to.y - PUSHED_PX);
				at = { x: at.x + (to.x - at.x) * ease, y: y + (to.y - y) * ease };
			}
			moving = Math.hypot(to.x - at.x, to.y - at.y) > 0.1;
			if (!moving) at = to;
			el.style.transform = `translate(${at.x.toFixed(2)}px,${at.y.toFixed(2)}px)`;
			glance(origin.left + at.x, origin.top + at.y);
		}
		// Words are released between renders, so the cursor watches while it writes.
		if (writing || moving) frame = requestAnimationFrame(step);
	}

	const kick = () => {
		if (frame || typeof requestAnimationFrame !== "function") return;
		last = performance.now();
		frame = requestAnimationFrame(step);
	};

	return {
		kick,
		update(next: EdgeState, writes: boolean, reducedMotion: boolean) {
			state = next;
			writing = writes;
			still = reducedMotion;
			kick();
		},
		/** Attach, starting from the send button when the message was just sent. */
		attach(element: HTMLElement, cursor: HTMLElement | null, fromSend: boolean) {
			el = element;
			caret = cursor;
			const parent = el.offsetParent;
			const button = fromSend && !still ? sendButton(el) : null;
			if (!parent || !button) return;
			const origin = parent.getBoundingClientRect();
			const from = button.getBoundingClientRect();
			// Inside the scroller's edge: past it, the mark would add scroll height.
			let scroller: HTMLElement | null = el.parentElement;
			while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
			const floor = scroller ? scroller.getBoundingClientRect().bottom - 12 : from.top;
			at = {
				x: from.left + from.width / 2 - origin.left,
				y: Math.min(from.top + from.height / 2, floor) - origin.top,
			};
		},
		detach() {
			cancelAnimationFrame(frame);
			frame = 0;
			el = null;
			caret = null;
		},
		point(x: number, y: number) {
			const box = el?.getBoundingClientRect();
			const within = !!box && Math.hypot(x - box.left, y - box.top) < NOTICE_PX + 20;
			if (!within && !pointer) return;
			pointer = within ? { x, y } : null;
			kick();
		},
		ignorePointer() {
			pointer = null;
			if (el) rest(el);
		},
	};
}

/**
 * One mark that keeps a reply company: it leaves the send button, stays under
 * the newest thing in the reply, asks when the reader is needed, and rests
 * where it stood when the reply is finished. A cursor stands at the end of the
 * words while they are written.
 *
 * Both are positioned over slots that are always in the layout, so moving them
 * never moves anything else. The mark travels only until it reaches its slot;
 * an idle one costs no frames.
 */
export function LiveEdge({
	state,
	doing,
	work,
	mark,
	watched,
	fresh,
	alone,
	reducedMotion,
}: {
	state: EdgeState;
	/** What a running reply is busy with. */
	doing: ActivityDoing;
	/** The kind of work, while it is working. */
	work?: ActivityWork;
	mark: ActivityMarkRenderer;
	/** On screen while it ran: only then may it perform its completion. */
	watched: boolean;
	/** The run has just been sent: start from the send button. */
	fresh: boolean;
	/** Nothing else is in the reply yet. */
	alone: boolean;
	reducedMotion: boolean;
}) {
	const element = useRef<HTMLSpanElement>(null);
	const caret = useRef<HTMLSpanElement>(null);
	// Coming close to a resting mark makes it play its ending again.
	const [greeting, setGreeting] = useState(0);
	const [follower] = useState(() => createFollower(() => setGreeting((n) => n + 1)));
	const [fromSend] = useState(fresh);
	const writing = state === "run" && doing === "writing";
	// It fades out as it was: a reply that failed never turns into a finished one.
	const [shown, setShown] = useState(state === "none" ? "rest" : state);
	if (state !== "none" && state !== shown) setShown(state);
	const act = useAct(doing, work, state);

	useLayoutEffect(() => {
		// It measures where things are, so the first turn's styles must be in.
		injectBeamerKeyframes(element.current);
		if (element.current) follower.attach(element.current, caret.current, fromSend);
		return follower.detach;
	}, [follower, fromSend]);

	// Every render may have moved the edge: a token, a step, a phrase.
	useLayoutEffect(() => follower.update(state, writing, reducedMotion));

	useEffect(() => {
		const root = element.current?.closest("[data-live-root]");
		if (!root || typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver(follower.kick);
		observer.observe(root);
		// The list may hold a message at a minimum height, which hides a change
		// of its content.
		const turn = element.current?.offsetParent;
		if (turn) observer.observe(turn);
		return () => observer.disconnect();
	}, [follower]);

	const notices = (state === "run" || state === "wait" || state === "rest") && !reducedMotion;
	useEffect(() => {
		if (!notices) return;
		const move = (event: PointerEvent) => {
			if (event.pointerType === "mouse") follower.point(event.clientX, event.clientY);
		};
		const leave = (event: PointerEvent) => {
			if (!event.relatedTarget) follower.ignorePointer();
		};
		window.addEventListener("pointermove", move, { passive: true });
		window.addEventListener("pointerout", leave, { passive: true });
		return () => {
			window.removeEventListener("pointermove", move);
			window.removeEventListener("pointerout", leave);
			follower.ignorePointer();
		};
	}, [notices, follower]);

	return (
		<>
			<span ref={element} className="mf-tx-edge" data-state={state} data-alone={alone ? "" : undefined} aria-hidden>
				<span className="mf-tx-edge-mark" key={greeting}>
					{mark(MARK_STATE[shown], {
						live: (watched || greeting > 0) && !reducedMotion,
						doing: shown === "run" ? act.doing : undefined,
						work: shown === "run" ? act.work : undefined,
					})}
				</span>
			</span>
			<span ref={caret} className="mf-tx-caret" aria-hidden />
		</>
	);
}
