import { type ReactNode, useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../hooks/use-reduced-motion";
import { injectBeamerKeyframes } from "../utils/beamer";
import { cn } from "../utils/cn";

export interface ThinkingIndicatorProps {
	/**
	 * Brand mark shown while the agent starts up. Supplied by the host, which
	 * owns its own logo and its own image loader; this package renders the
	 * motion around whatever it is given. Omit it for the plain form.
	 */
	mark?: ReactNode;
	/** Status line, e.g. "Getting started…". */
	label?: string | null;
	className?: string;
}

/**
 * The waiting state before the first token.
 *
 * A mark with a breathing halo, beside a line of plain text.
 */
export function ThinkingIndicator({ mark, label, className }: ThinkingIndicatorProps) {
	const ref = useRef<HTMLDivElement>(null);
	const reducedMotion = usePrefersReducedMotion();
	useEffect(() => {
		injectBeamerKeyframes(ref.current);
	}, []);

	return (
		<div ref={ref} className={cn("inline-flex items-center gap-2.5 px-4 py-3", className)}>
			<span
				aria-hidden
				style={{
					position: "relative",
					display: "inline-flex",
					alignItems: "center",
					justifyContent: "center",
					width: 22,
					height: 22,
					flexShrink: 0,
				}}
			>
				{/* Halo. The one branded note: `--chat-primary` is set per-org by the
				    host's theming, so this is the customer's own colour rather than a
				    hue picked here. */}
				<span
					style={{
						position: "absolute",
						inset: -7,
						borderRadius: "50%",
						background:
							"radial-gradient(closest-side, color-mix(in srgb, var(--chat-primary) 26%, transparent), transparent 72%)",
						animation: reducedMotion
							? undefined
							: "mf-halo-breathe 2.6s cubic-bezier(.16,1,.3,1) infinite",
						opacity: reducedMotion ? 0.5 : undefined,
						pointerEvents: "none",
					}}
				/>
				<span
					style={{
						display: "inline-flex",
						alignItems: "center",
						justifyContent: "center",
						width: 20,
						height: 20,
						animation: reducedMotion
							? undefined
							: "mf-mark-breathe 2.6s cubic-bezier(.16,1,.3,1) infinite",
					}}
				>
					{mark ?? <FallbackMark />}
				</span>
			</span>

			{label ? (
				<span className="text-sm text-[var(--chat-text-subtle)]">{label}</span>
			) : null}
		</div>
	);
}

/** Used when the host supplies no mark: a filled dot, not a spinner. */
function FallbackMark() {
	return (
		<span
			style={{
				width: 7,
				height: 7,
				borderRadius: "50%",
				background: "color-mix(in srgb, var(--chat-text) 55%, transparent)",
			}}
		/>
	);
}
