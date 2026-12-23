import type { Ref } from "react";
import { Chevron } from "../reasoning/icons";

/** The one line an earlier turn's notes fold into. */
export function FoldedWork({
	ref,
	label,
	open,
	controls,
	title,
	onToggle,
}: {
	ref?: Ref<HTMLButtonElement>;
	label: string;
	open: boolean;
	controls: string;
	title: string;
	onToggle: () => void;
}) {
	return (
		<button
			ref={ref}
			type="button"
			className="mf-tx-lane-row mf-tx-folded mf-focus"
			data-work-toggle
			aria-expanded={open}
			aria-controls={controls}
			title={title}
			onClick={onToggle}
		>
			<span className="mf-tx-slot" aria-hidden />
			<span className="mf-tx-lane-text">
				<span>{label}</span>
				<span className="mf-tx-chev" aria-hidden>
					<Chevron size={11} />
				</span>
			</span>
		</button>
	);
}
