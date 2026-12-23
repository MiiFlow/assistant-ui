import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ActivityMarkRenderer, ActivityState } from "./labels";

/**
 * Where the one mark is and what it says.
 *
 * `run` something is happening, `write` text is arriving, `wait` it is the
 * reader's turn, `rest` finished, `off` ended early. `none` draws nothing.
 */
export type EdgeState = "run" | "write" | "wait" | "rest" | "off" | "none";

const MARK_STATE: Record<EdgeState, ActivityState> = {
	run: "running",
	write: "running",
	wait: "waiting",
	rest: "done",
	off: "stopped",
	none: "done",
};

/** The mark leans up to this far toward a pointer within `NOTICE_PX`. */
const LEAN_PX = 3;
const NOTICE_PX = 180;
/** Half the width of an icon slot: the mark is centred on this. */
const SLOT_CENTER_PX = 9;

/** How far a mark at the origin leans toward a pointer at (dx, dy). */
export function lean(dx: number, dy: number): { x: number; y: number } {
	const distance = Math.hypot(dx, dy);
	if (distance >= NOTICE_PX) return { x: 0, y: 0 };
	const pull = (Math.min(1, (NOTICE_PX - distance) / 80) / Math.max(24, distance)) * LEAN_PX;
	return { x: dx * pull, y: dy * pull };
}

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

interface Point {
	x: number;
	y: number;
}

/** Moves one element toward the slot its state names, and stops when it is there. */
function createFollower(greet: () => void) {
	let el: HTMLElement | null = null;
	let state: EdgeState = "none";
	let still = false;
	let pointer: Point | null = null;
	let at: Point | null = null;
	let wrote = false;
	let near = false;
	let last = 0;
	let frame = 0;

	const target = (origin: DOMRect, root: Element): Point | null => {
		if (state === "none") return null;
		const writing = state === "write";
		// The turn's own slot, or the one in the message's footer: a transcript
		// inside an opened step has slots of its own.
		const own = el?.closest(".mf-tx");
		const slot = [...root.querySelectorAll(writing ? "[data-live-text]" : `[data-live-edge="${state}"]`)].find(
			(found) => (found.closest(".mf-tx") ?? own) === own,
		);
		const box = slot && (writing ? textEnd(slot) : slot.getBoundingClientRect());
		if (!box) return null;
		const x = box.left - origin.left + (writing ? box.width + 4 : SLOT_CENTER_PX);
		const y = box.top - origin.top + box.height / 2;
		if (!pointer || still || (state !== "rest" && state !== "wait")) return { x, y };
		const dx = pointer.x - origin.left - x;
		const dy = pointer.y - origin.top - y;
		const close = Math.hypot(dx, dy) < 16;
		if (close && !near && state === "rest") greet();
		near = close;
		const offset = lean(dx, dy);
		return { x: x + offset.x, y: y + offset.y };
	};

	function step(now: number) {
		frame = 0;
		const parent = el?.offsetParent;
		if (!el || !parent) return;
		const to = target(parent.getBoundingClientRect(), el.closest("[data-live-root]") ?? parent);
		el.style.opacity = to ? "1" : "0";
		if (!to) return;
		const dt = now - last;
		last = now;
		const writing = state === "write";
		// Once it is the cursor it sits at the end of the words, never over them.
		if (!at || still || (writing && wrote) || dt > 250) at = to;
		else {
			const ease = 1 - Math.exp(-Math.min(50, dt) / 48);
			at = { x: at.x + (to.x - at.x) * ease, y: at.y + (to.y - at.y) * ease };
		}
		wrote = writing;
		el.style.transform = `translate(${at.x.toFixed(2)}px,${at.y.toFixed(2)}px)`;
		// Words are released between renders, so the cursor watches while it writes.
		if (writing || Math.hypot(to.x - at.x, to.y - at.y) > 0.1) frame = requestAnimationFrame(step);
	}

	const kick = () => {
		if (frame || typeof requestAnimationFrame !== "function") return;
		last = performance.now();
		frame = requestAnimationFrame(step);
	};

	return {
		kick,
		update(next: EdgeState, reducedMotion: boolean) {
			state = next;
			still = reducedMotion;
			kick();
		},
		/** Attach, starting from the send button when the message was just sent. */
		attach(element: HTMLElement, fromSend: boolean) {
			el = element;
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
		},
	};
}

/**
 * One mark that follows the live edge of a reply: it leaves the send button,
 * sits beside the step under way, narrows into the writing cursor, moves to a
 * question that needs the reader, and settles under the finished reply.
 *
 * It is positioned over slots (`data-live-edge`) that are always in the
 * layout, so moving it never moves anything else. It animates only until it
 * reaches its slot, and while it writes; an idle mark costs no frames.
 */
export function LiveEdge({
	state,
	mark,
	watched,
	fresh,
	reducedMotion,
}: {
	state: EdgeState;
	mark: ActivityMarkRenderer;
	/** On screen while it ran: only then may it perform its completion. */
	watched: boolean;
	/** The run has just been sent: start from the send button. */
	fresh: boolean;
	reducedMotion: boolean;
}) {
	const element = useRef<HTMLSpanElement>(null);
	// Coming close to a resting mark makes it draw its last stroke again.
	const [greeting, setGreeting] = useState(0);
	const [follower] = useState(() => createFollower(() => setGreeting((n) => n + 1)));
	const [fromSend] = useState(fresh);

	useLayoutEffect(() => {
		if (element.current) follower.attach(element.current, fromSend);
		return follower.detach;
	}, [follower, fromSend]);

	// Every render may have moved the edge: a token, a step, a phrase.
	useLayoutEffect(() => follower.update(state, reducedMotion));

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

	const notices = (state === "rest" || state === "wait") && !reducedMotion;
	useEffect(() => {
		if (!notices) return;
		const move = (event: PointerEvent) => {
			if (event.pointerType === "mouse") follower.point(event.clientX, event.clientY);
		};
		window.addEventListener("pointermove", move, { passive: true });
		return () => {
			window.removeEventListener("pointermove", move);
			follower.ignorePointer();
		};
	}, [notices, follower]);

	return (
		<span ref={element} className="mf-tx-edge" data-state={state} aria-hidden>
			<span className="mf-tx-edge-mark" key={greeting}>
				{mark(MARK_STATE[state], { live: (watched || greeting > 0) && !reducedMotion })}
			</span>
			<span className="mf-tx-edge-caret" />
		</span>
	);
}
