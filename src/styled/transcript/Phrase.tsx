import { useEffect, useRef, useState } from "react";

/** Long enough on screen to have been read. */
const READABLE_MS = 600;
/** A running phrase fades in only after this; a step that ends sooner never shows one. */
export const PHRASE_DELAY_MS = 400;

/** How much of the start two phrases share; short accidents do not count. */
export function sharedStart(from: string, to: string): number {
	let n = 0;
	while (n < from.length && n < to.length && from[n] === to[n]) n++;
	return n < 3 ? 0 : n;
}

/** How long `value`'s replacement must wait so that a phrase, once visible, can be read. */
export function readableDelay(shownFor: number, first: boolean): number {
	if (first && shownFor < PHRASE_DELAY_MS) return 0;
	return Math.max(0, READABLE_MS + (first ? PHRASE_DELAY_MS : 0) - shownFor);
}

/** `value`, changing no faster than it can be read. Off: `value` as is. */
export function useReadable<T extends { key: string }>(value: T, on: boolean): T {
	const [shown, setShown] = useState(value);
	const since = useRef<{ at: number; first: boolean }>({ at: 0, first: true });
	const next = useRef(value);
	// Off, it keeps up, so turning on does not bring back an old value.
	if (!on && shown.key !== value.key) setShown(value);
	useEffect(() => {
		next.current = value;
	});
	useEffect(() => {
		since.current = { at: performance.now(), first: true };
	}, []);
	useEffect(() => {
		if (!on || value.key === shown.key) return;
		const timer = setTimeout(() => {
			since.current = { at: performance.now(), first: false };
			setShown(next.current);
		}, readableDelay(performance.now() - since.current.at, since.current.first));
		return () => clearTimeout(timer);
	}, [on, value.key, shown.key]);
	return on && value.key !== shown.key ? shown : value;
}

/**
 * Words that change in place: the letters both phrases start with stay, the
 * rest is exchanged ("Search|ing the web" → "Search|ed 14 websites").
 */
export function Phrase({ text, animate }: { text: string; animate: boolean }) {
	const [change, setChange] = useState<{ text: string; from: string | null; n: number }>({ text, from: null, n: 0 });
	let current = change;
	if (change.text !== text) {
		current = { text, from: change.text, n: change.n + 1 };
		setChange(current);
	}
	if (!animate || current.from === null) return <span className="mf-tx-phrase">{text}</span>;
	const kept = sharedStart(current.from, text);
	return (
		<span className="mf-tx-phrase" data-changing="">
			{text.slice(0, kept)}
			<span key={current.n} className="mf-tx-new" onAnimationEnd={() => setChange((c) => ({ ...c, from: null }))}>
				{text.slice(kept)}
			</span>
			<span key={`old-${current.n}`} className="mf-tx-old" aria-hidden>
				<span style={{ visibility: "hidden" }}>{current.from.slice(0, kept)}</span>
				{current.from.slice(kept)}
			</span>
		</span>
	);
}
