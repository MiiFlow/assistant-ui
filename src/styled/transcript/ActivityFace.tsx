import type { CSSProperties, ReactNode } from "react";

/** What a face is doing. `queued` sleeps until its turn comes. */
export type FaceMood = "queued" | "thinking" | "working" | "writing" | "waiting" | "done" | "failed" | "stopped";

/**
 * A small character that shows how an agent is getting on, in place of words
 * such as "Thinking".
 *
 * It looks where `--mf-look-x` / `--mf-look-y` (-1 to 1) point; whoever places
 * it sets them. Everything else follows from `mood`. Colours come from
 * `--mf-face` and `--mf-face-ink`. It is decoration: the row around it says the
 * same thing in words for a screen reader.
 */
export function ActivityFace({
	mood,
	live,
	size = 28,
	index = 0,
	body = <rect x="2.5" y="2.5" width="27" height="27" rx="9.5" />,
	badge,
	className,
	style,
}: {
	mood: FaceMood;
	/** On screen while it ran: it may play its completion. */
	live: boolean;
	size?: number;
	/** Faces side by side blink at different times. */
	index?: number;
	/** The head, drawn in a 32 by 32 box around features at its centre. */
	body?: ReactNode;
	badge?: ReactNode;
	className?: string;
	style?: CSSProperties;
}) {
	return (
		<span
			className={className ? `mf-face ${className}` : "mf-face"}
			data-mood={mood}
			data-live={live ? "" : undefined}
			style={{ width: size, height: size, "--mf-face-n": index, ...style } as CSSProperties}
			aria-hidden
		>
			<svg viewBox="0 0 32 32" width={size} height={size}>
				<g className="mf-face-head">
					<g fill="var(--mf-face)">{body}</g>
					<g className="mf-face-look">
						<g className="mf-face-glance">
							<g className="mf-face-lids">
								<g className="mf-face-eyes" fill="var(--mf-face-ink)">
									<rect x="10" y="10" width="2.8" height="5.2" rx="1.4" />
									<rect x="19.2" y="10" width="2.8" height="5.2" rx="1.4" />
								</g>
							</g>
							<g fill="none" stroke="var(--mf-face-ink)" strokeWidth="1.8" strokeLinecap="round">
								<path className="mf-face-smile" d="M12 18.4Q16 22 20 18.4" />
								<path className="mf-face-flat" d="M13.6 19.8H18.4" />
							</g>
						</g>
					</g>
				</g>
			</svg>
			{badge && <span className="mf-face-badge">{badge}</span>}
		</span>
	);
}
