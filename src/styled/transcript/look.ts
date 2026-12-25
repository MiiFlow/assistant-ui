/** A face notices a pointer this close. */
export const NOTICE_PX = 180;

/** This close, the pointer has come to it. It counts once, until the pointer is gone. */
const NEAR_PX = 40;

/** Which way something at the origin looks at a pointer at (dx, dy): at most 1
 *  in all, softer near the centre and at the edge of its attention. */
export function lean(dx: number, dy: number): { x: number; y: number } {
	const distance = Math.hypot(dx, dy);
	if (distance >= NOTICE_PX) return { x: 0, y: 0 };
	const pull = Math.min(1, (NOTICE_PX - distance) / 80) / Math.max(24, distance);
	return { x: dx * pull, y: dy * pull };
}

/** Point the face in or around `el` at (x, y) of its own centre, or nowhere.
 *  True when the pointer has just come to it. */
export function look(el: HTMLElement, dx: number, dy: number): boolean {
	const distance = Math.hypot(dx, dy);
	if (distance >= NOTICE_PX) {
		rest(el);
		return false;
	}
	const to = lean(dx, dy);
	el.style.setProperty("--mf-look-x", to.x.toFixed(3));
	el.style.setProperty("--mf-look-y", to.y.toFixed(3));
	el.toggleAttribute("data-noticed", true);
	if (distance >= NEAR_PX || el.hasAttribute("data-near")) return false;
	el.toggleAttribute("data-near", true);
	return true;
}

export function rest(el: HTMLElement) {
	if (!el.hasAttribute("data-noticed")) return;
	el.style.removeProperty("--mf-look-x");
	el.style.removeProperty("--mf-look-y");
	el.removeAttribute("data-noticed");
	el.removeAttribute("data-near");
}

const faces = (host: Element) => host.querySelectorAll<HTMLElement>(".mf-tx-mate-mark");

export function leanChildren(host: Element, x: number, y: number) {
	const boxes = [...faces(host)].map((el) => [el, el.getBoundingClientRect()] as const);
	for (const [el, box] of boxes) look(el, x - box.left - box.width / 2, y - box.top - box.height / 2);
}

export function restChildren(host: Element) {
	for (const el of faces(host)) rest(el);
}
