import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "../../hooks/use-reduced-motion";
import { injectBeamerKeyframes } from "../../utils/beamer";
import { EASE, MONO_STACK, formatDuration, ink } from "./atoms";
import { durationSeconds } from "./build-steps";
import { WriteMark } from "./icons";
import type { RunStepTool } from "./types";

/**
 * One tool call, inline in the flow of the thought that justified it.
 *
 * ## Two states, not three
 *
 * Only a declared WRITE is marked. Reads and undeclared tools share one quiet
 * treatment, because both are honestly described by "nothing notable happened
 * here" — and because a mark per category produced a row of competing glyphs
 * that said nothing. Every run that predates the `writes` declaration reaching
 * the wire has no declaration at all, so a distinct "unknown" mark would have
 * stamped a loud diamond on the entire history for a signal with no content.
 *
 * ## Why there is no border
 *
 * A 1px outline plus an internal divider made these read as broken form
 * controls at 12px. A soft fill with no edge is one shape instead of three,
 * which is what lets a paragraph carry four of them without looking like a
 * toolbar. The duration recedes inside the same shape rather than sitting in a
 * compartment of its own.
 */
export function ToolChip({ tool, plain = false }: { tool: RunStepTool; plain?: boolean }) {
	const ref = useRef<HTMLSpanElement>(null);
	const reducedMotion = usePrefersReducedMotion();
	const [hover, setHover] = useState(false);
	useEffect(() => {
		injectBeamerKeyframes(ref.current);
	}, []);

	const isRunning = tool.status === "running" || tool.status === "pending";
	const isFailed = tool.status === "failed";
	// Open when the run ended: not a failure, and emphatically not a success.
	const isInterrupted = tool.status === "interrupted";
	const isWrite = tool.kind === "write";
	const seconds = durationSeconds(tool.startedAt, tool.endedAt);

	// One-shot acknowledgement the moment a WRITE lands. A change to a live
	// account is the one event in this panel worth a beat of its own; reads get
	// nothing, or the emphasis means nothing.
	const [committed, setCommitted] = useState(false);
	const wasRunning = useRef(isRunning);
	useEffect(() => {
		const justLanded = wasRunning.current && !isRunning;
		wasRunning.current = isRunning;
		// An interrupted write transitions running → interrupted, which looks
		// exactly like landing. Celebrating it would animate a confirmation for
		// a change nobody can confirm happened.
		if (!justLanded || !isWrite || isFailed || isInterrupted || reducedMotion) return;
		setCommitted(true);
		const id = setTimeout(() => setCommitted(false), 820);
		return () => clearTimeout(id);
	}, [isRunning, isWrite, isFailed, isInterrupted, reducedMotion]);

	const tone = isInterrupted
		? {
				// Warning, not error: the call did not fail, its outcome is
				// unknown. A muted amber reads as "unresolved" rather than "bad".
				fill: "color-mix(in srgb, var(--chat-warning, #b45309) 7%, transparent)",
				label: "color-mix(in srgb, var(--chat-warning, #b45309) 50%, var(--chat-text))",
				figure: "color-mix(in srgb, var(--chat-warning, #b45309) 50%, var(--chat-text))",
			}
		: isFailed
		? {
				fill: "color-mix(in srgb, var(--chat-error) 8%, transparent)",
				label: "color-mix(in srgb, var(--chat-error) 82%, var(--chat-text))",
				figure: "color-mix(in srgb, var(--chat-error) 82%, var(--chat-text))",
				weight: 500,
			}
		: isWrite
			? {
					fill: ink(hover ? 13 : 10),
					label: ink(94),
					figure: ink(74),
					weight: 580,
				}
			: {
					fill: ink(hover ? 8 : 5),
					label: ink(74),
					figure: ink(74),
					weight: 450,
				};

	return (
		<span
			ref={ref}
			title={tool.activeLabel ? tool.label : tool.name}
			className="mf-chip"
			onMouseEnter={plain ? undefined : () => setHover(true)}
			onMouseLeave={plain ? undefined : () => setHover(false)}
			style={{
				position: "relative",
				display: "inline-flex",
				alignItems: "center",
				gap: isWrite ? 6 : 0,
				// `baseline` would hang the chip off the text baseline and leave a
				// line of prose with chips in it visibly ragged; a small negative
				// offset centres it on the x-height instead.
				verticalAlign: "-0.22em",
				maxWidth: "100%",
				minWidth: 0,
				padding: plain ? 0 : "3px 9px",
				borderRadius: 6,
				background: plain ? undefined : tone.fill,
				// A 1px rise on hover. Small enough that a paragraph of chips does
				// not ripple as the pointer crosses it, big enough that they read as
				// things you can point at rather than as printed labels.
				transform: hover && !reducedMotion ? "translateY(-1px)" : undefined,
				transition: reducedMotion
					? undefined
					: `background 180ms ${EASE}, transform 180ms ${EASE}`,
				animation: reducedMotion ? undefined : `mf-chip-in 240ms ${EASE} both`,
			}}
		>
			{/* Commit pulse: one expanding ring that dissipates. Painted behind
			    the chip and non-interactive, so it cannot shift layout. */}
			{committed && (
				<span
					aria-hidden
					style={{
						position: "absolute",
						inset: -2,
						borderRadius: 8,
						animation: `mf-commit 820ms ${EASE} forwards`,
						pointerEvents: "none",
					}}
				/>
			)}

			{isWrite && (
				<span aria-hidden style={{ display: "inline-flex", color: ink(88) }}>
					<WriteMark size={12} />
				</span>
			)}

			<span
				style={{
					// A call with no description is labelled with its humanized name
					// ("Render table"), which is prose, so it shares the sans face.
					// The raw slug stays in the hover title.
					fontSize: 12.5,
					lineHeight: 1.45,
					letterSpacing: "-0.004em",
					fontWeight: tone.weight,
					color: tone.label,
					textDecoration: isFailed && !plain ? "line-through" : undefined,
					textDecorationThickness: isFailed ? "1px" : undefined,
					textDecorationColor: isFailed
						? "color-mix(in srgb, var(--chat-error) 45%, transparent)"
						: undefined,
					// These labels are whole sentences, and a chip cannot be opened or
					// focused to read the rest: a long one wraps, never cuts.
					minWidth: 0,
					maxWidth: 420,
					overflowWrap: "anywhere",
					transition: reducedMotion ? undefined : `color 180ms ${EASE}`,
				}}
			>
				{(isRunning && tool.activeLabel) || tool.label}
				{plain && isFailed && " · Failed"}
			</span>

			{isRunning ? (
				<span
					aria-hidden
					className="mf-chip-caret"
					style={{
						marginLeft: 7,
						width: 2,
						height: 10,
						borderRadius: 1,
						background: ink(52),
						animation: reducedMotion ? undefined : `mf-caret 1.05s ${EASE} infinite`,
						opacity: reducedMotion ? 0.6 : undefined,
						flexShrink: 0,
					}}
				/>
			) : (
				seconds !== undefined && (
					<span
						style={{
							marginLeft: 8,
							fontFamily: MONO_STACK,
							fontVariantNumeric: "tabular-nums",
							fontVariantLigatures: "none",
							fontSize: 12,
							letterSpacing: "0.01em",
							color: tone.figure,
							flexShrink: 0,
							animation: reducedMotion ? undefined : `mf-figure-in 300ms ${EASE} both`,
						}}
					>
						{formatDuration(seconds)}
					</span>
				)
			)}
		</span>
	);
}
