import {
	useCallback,
	useEffect,
	useRef,
	useState,
	useSyncExternalStore,
	type ComponentType,
	type ReactNode,
} from "react";
import type { ToolApprovalData } from "../types";
import { cn } from "../utils/cn";

export interface ApprovalButtonSlotProps {
	onClick: () => void;
	disabled?: boolean;
	children: ReactNode;
}

export interface ApprovalChatInputSlotProps {
	value: string;
	onChange: (value: string) => void;
	onSubmit: () => void;
	onCancel: () => void;
	placeholder: string;
	disabled?: boolean;
	autoFocus?: boolean;
}

export interface ToolApprovalSlots {
	/** Opt in to footer placement; embedded hosts keep their existing sequence. */
	actionsAfterDetails?: boolean;
	/** Optional host header; default embeds retain their existing presentation. */
	Header?: ComponentType<{ title: string; label: string }>;
	AllowButton?: ComponentType<ApprovalButtonSlotProps>;
	/** The optional standing-approval action (`onApproveStanding`); a text button by default. */
	StandingApprovalButton?: ComponentType<ApprovalButtonSlotProps>;
	RejectButton?: ComponentType<ApprovalButtonSlotProps>;
	ChatButton?: ComponentType<ApprovalButtonSlotProps>;
	SendButton?: ComponentType<ApprovalButtonSlotProps>;
	CancelButton?: ComponentType<ApprovalButtonSlotProps>;
	ChatInput?: ComponentType<ApprovalChatInputSlotProps>;
}

export interface ToolApprovalPanelProps {
	approval: ToolApprovalData;
	onApprove: (modifiedInputs: Record<string, unknown>) => void;
	onReject: (reason?: string) => void;
	/**
	 * Approve this call AND every later call of the same tool for a scope the
	 * host decides (e.g. "for this conversation"). Rendered between Approve and
	 * Decline only when provided; the host decides which tools may offer it.
	 */
	onApproveStanding?: () => void;
	/** Label for the standing-approval action. Required to show it. */
	standingApprovalLabel?: ReactNode;
	disabled?: boolean;
	className?: string;
	/**
	 * Per-action component overrides. Pass any subset; unspecified slots fall
	 * back to the library's default Tailwind-styled renderings. Use this to
	 * align buttons and input with a host app's brand system.
	 */
	slots?: ToolApprovalSlots;
}

type Mode = "idle" | "chat";

const INLINE_STRING_LIMIT = 140;

function formatPrimitive(value: unknown): string {
	if (value === null || value === undefined) return "—";
	if (typeof value === "boolean") return value ? "yes" : "no";
	if (typeof value === "number") return String(value);
	return String(value);
}

function isPrimitive(value: unknown): value is string | number | boolean | null | undefined {
	return (
		value === null ||
		value === undefined ||
		typeof value === "string" ||
		typeof value === "number" ||
		typeof value === "boolean"
	);
}

function ValueCell({ value }: { value: unknown }) {
	const [expanded, setExpanded] = useState(false);

	if (isPrimitive(value)) {
		const text = formatPrimitive(value);
		const isLong = text.length > INLINE_STRING_LIMIT || text.includes("\n");
		if (!isLong) {
			return <span className="break-words">{text}</span>;
		}
		return (
			<div className="flex flex-col gap-1 min-w-0">
				{expanded ? (
					<pre className="whitespace-pre-wrap break-words text-xs font-mono bg-black/5 dark:bg-white/5 rounded px-2 py-1.5 max-h-60 overflow-auto">
						{text}
					</pre>
				) : (
					<span className="break-words text-current/80">{text.slice(0, INLINE_STRING_LIMIT)}…</span>
				)}
				<button
					type="button"
					onClick={() => setExpanded((e) => !e)}
					className="self-start text-xs underline-offset-2 hover:underline hover:opacity-100">
					{expanded ? "Show less" : "Show more"}
				</button>
			</div>
		);
	}

	if (Array.isArray(value) && value.every(isPrimitive)) {
		const text = value.map(formatPrimitive).join(", ") || "(empty)";
		return <span className="break-words">{text}</span>;
	}

	let pretty = "";
	try {
		pretty = JSON.stringify(value, null, 2);
	} catch {
		pretty = String(value);
	}

	return (
		<div className="flex flex-col gap-1 min-w-0">
			<button
				type="button"
				onClick={() => setExpanded((e) => !e)}
				className="self-start text-xs underline-offset-2 hover:underline hover:opacity-100">
				{expanded ? "Hide" : "Show"} {Array.isArray(value) ? "items" : "details"}
			</button>
			{expanded && (
				<pre className="whitespace-pre-wrap break-words text-xs font-mono bg-black/5 dark:bg-white/5 rounded px-2 py-1.5 max-h-60 overflow-auto">
					{pretty}
				</pre>
			)}
		</div>
	);
}

const DefaultAllowButton: ComponentType<ApprovalButtonSlotProps> = ({ onClick, disabled, children }) => (
	<button
		type="button"
		onClick={onClick}
		disabled={disabled}
		className={cn(
			"px-4 py-1.5 rounded-full text-sm font-medium transition-colors",
			"bg-[var(--chat-approve-bg,#1c1917)] hover:bg-[var(--chat-approve-bg-hover,#292524)] text-[var(--chat-approve-text,white)]",
			"disabled:opacity-50 disabled:cursor-not-allowed",
		)}>
		{children}
	</button>
);

const DefaultRejectButton: ComponentType<ApprovalButtonSlotProps> = ({ onClick, disabled, children }) => (
	<button
		type="button"
		onClick={onClick}
		disabled={disabled}
		className={cn(
			"px-4 py-1.5 rounded-full text-sm font-medium transition-colors",
			"bg-[var(--chat-reject-bg,#f5f5f4)] text-[var(--chat-reject-text,#44403c)] hover:bg-[var(--chat-reject-bg-hover,#e7e5e4)] dark:bg-[var(--chat-reject-bg-dark,rgba(255,255,255,0.06))] dark:text-[var(--chat-reject-text-dark,#e7e5e4)] dark:hover:bg-[var(--chat-reject-bg-hover-dark,rgba(255,255,255,0.1))]",
			"disabled:opacity-50 disabled:cursor-not-allowed",
		)}>
		{children}
	</button>
);

const DefaultGhostButton: ComponentType<ApprovalButtonSlotProps> = ({ onClick, disabled, children }) => (
	<button
		type="button"
		onClick={onClick}
		disabled={disabled}
		className={cn(
			"text-sm underline-offset-4 transition-colors",
			"text-[var(--chat-text-subtle,rgba(0,0,0,0.55))] hover:text-[var(--chat-text,#1c1917)] hover:underline",
			"dark:text-[var(--chat-text-subtle-dark,rgba(255,255,255,0.55))] dark:hover:text-[var(--chat-text-dark,#fafaf9)]",
			"disabled:opacity-50 disabled:cursor-not-allowed",
		)}>
		{children}
	</button>
);

const DefaultSendButton: ComponentType<ApprovalButtonSlotProps> = DefaultAllowButton;

const DefaultChatInput: ComponentType<ApprovalChatInputSlotProps> = ({
	value,
	onChange,
	onSubmit,
	onCancel,
	placeholder,
	disabled,
	autoFocus,
}) => (
	<textarea
		value={value}
		onChange={(e) => onChange(e.target.value)}
		onKeyDown={(e) => {
			if (e.key === "Enter" && !e.shiftKey) {
				e.preventDefault();
				onSubmit();
			} else if (e.key === "Escape") {
				e.preventDefault();
				onCancel();
			}
		}}
		placeholder={placeholder}
		disabled={disabled}
		autoFocus={autoFocus}
		rows={2}
		className="w-full text-sm bg-transparent border-b border-[var(--chat-border,rgba(0,0,0,0.12))] dark:border-[var(--chat-border-dark,rgba(255,255,255,0.15))] focus:border-[var(--chat-text,#1c1917)] dark:focus:border-[var(--chat-text-dark,#fafaf9)] py-1.5 resize-y disabled:opacity-50 placeholder:text-[var(--chat-text-subtle,rgba(0,0,0,0.4))] outline-none transition-colors"
	/>
);

const INLINE_CHIP_LIMIT = 3;
const INLINE_CHIP_VALUE_MAX = 32;

function formatChipValue(value: unknown): string {
	const text = formatPrimitive(value);
	if (text.length <= INLINE_CHIP_VALUE_MAX) return text;
	return `${text.slice(0, INLINE_CHIP_VALUE_MAX - 1)}…`;
}

/**
 * Tool approval — rendered as a raised CTA above the composer to communicate
 * that the agent is paused on a decision. Anatomy:
 *
 *   ┌─ Approve action ─ <tool identity> ─────────────────────┐
 *   │  <agent's prompt sentence>                              │
 *   │  [param: value]  [param: value]                         │
 *   │  [ Approve ]  [ Decline ]    ⏎ approve · Esc decline    │
 *   │  Show all details                                       │
 *   └─────────────────────────────────────────────────────────┘
 *
 * With `onApproveStanding`, a third action ("approve and stop asking", in the
 * host's words) sits between Approve and Decline.
 *
 * Buttons and the chat input are slottable via the `slots` prop so host apps
 * can swap in their own brand-aligned components.
 */
// Window-level ⏎/Esc decide an approval only while it is the only one
// waiting on the page. With two on screen (several client agents asking at
// once) one keypress would decide all of them, so none takes the keys and
// each is decided with its own buttons.
const armedPanels = new Set<symbol>();
const armedListeners = new Set<() => void>();
function setPanelArmed(id: symbol, armed: boolean) {
	if (armed) armedPanels.add(id);
	else armedPanels.delete(id);
	armedListeners.forEach((listener) => listener());
}
function subscribeArmedPanels(listener: () => void) {
	armedListeners.add(listener);
	return () => armedListeners.delete(listener);
}
const armedPanelCount = () => armedPanels.size;
const noArmedPanels = () => 0;

/** Whether an open dialog lies over the panel: one that says it is modal, or
 *  one that hid the rest of the page. A closed dialog that stays in the page is
 *  hidden itself, and one that holds the panel is where the reader is. */
function isBehindDialog(panel: HTMLElement | null): boolean {
	if (!panel) return false;
	if (panel.closest('[aria-hidden="true"], [inert]')) return true;
	return Array.from(document.querySelectorAll('[aria-modal="true"]')).some(
		(dialog) => !dialog.contains(panel) && !dialog.closest('[aria-hidden="true"]'),
	);
}

export function ToolApprovalPanel({
	approval,
	onApprove,
	onReject,
	onApproveStanding,
	standingApprovalLabel,
	disabled = false,
	className,
	slots,
}: ToolApprovalPanelProps) {
	const [mode, setMode] = useState<Mode>("idle");
	const [chatInput, setChatInput] = useState("");
	const [detailsOpen, setDetailsOpen] = useState(false);
	const [panelId] = useState(() => Symbol("tool-approval"));
	const armed = mode === "idle" && !disabled;
	useEffect(() => {
		if (!armed) return;
		setPanelArmed(panelId, true);
		return () => setPanelArmed(panelId, false);
	}, [armed, panelId]);
	const armedCount = useSyncExternalStore(subscribeArmedPanels, armedPanelCount, noArmedPanels);
	const ownsShortcuts = armed && armedCount === 1;

	const handleAllow = useCallback(() => {
		onApprove(approval.toolInputs);
	}, [onApprove, approval.toolInputs]);

	const handleReject = useCallback(() => {
		// No reason typed: send none. A default sentence would be stored as
		// the person's reason and quoted back to them.
		onReject();
	}, [onReject]);

	const handleChatSubmit = useCallback(() => {
		const text = chatInput.trim();
		if (!text) return;
		onReject(text);
	}, [chatInput, onReject]);

	const handleChatCancel = useCallback(() => {
		setMode("idle");
		setChatInput("");
	}, []);

	// Keyboard shortcuts: ⏎ approves, Esc declines. Skip while focus is in
	// an editable element so the host composer/details inputs aren't hijacked.
	// Skip while a dialog is open: its keys must not decide what it covers. That
	// is read on the key's way down, because the dialog has closed on Esc before
	// the key comes back up to the window. A ref, so the answer outlives a
	// re-render in between.
	const panelRef = useRef<HTMLDivElement>(null);
	const dialogHasKeysRef = useRef(false);
	useEffect(() => {
		if (!ownsShortcuts) return;
		const onKeyDownCapture = () => {
			dialogHasKeysRef.current = isBehindDialog(panelRef.current);
		};
		const onKeyDown = (e: KeyboardEvent) => {
			// A held key repeats: the press that closed a dialog must not go on to decide.
			if (dialogHasKeysRef.current || e.defaultPrevented || e.repeat) return;
			const target = e.target as HTMLElement | null;
			const tag = target?.tagName;
			const editable =
				tag === "INPUT" ||
				tag === "TEXTAREA" ||
				tag === "SELECT" ||
				(target?.isContentEditable ?? false);
			if (editable) return;
			const activatesControl = target instanceof Element && target.closest(
                "button, a[href], summary, [role='button'], [role='link'], [role='option'], [role='menuitem'], [role='radio'], [role='checkbox'], [role='tab'], [role='switch'], [role='combobox']",
            );
            if (e.key === "Enter" && !activatesControl && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
				e.preventDefault();
				handleAllow();
			} else if (e.key === "Escape") {
				e.preventDefault();
				handleReject();
			}
		};
		window.addEventListener("keydown", onKeyDownCapture, true);
		window.addEventListener("keydown", onKeyDown);
		return () => {
			window.removeEventListener("keydown", onKeyDownCapture, true);
			window.removeEventListener("keydown", onKeyDown);
		};
	}, [ownsShortcuts, handleAllow, handleReject]);

	const summary = approval.toolDescription?.trim() || approval.toolLabel?.trim() || `Run ${approval.toolName}`;
	const toolIdentity = approval.toolLabel?.trim() || approval.toolName;
	// Without a description the summary is the tool's title: say it once, in the
	// host's heading when there is one, else as the card's sentence.
	const repeated = summary === toolIdentity;

	const inputEntries = Object.entries(approval.toolInputs).filter(
		([key]) => key !== "__description",
	);
	const inlineChips = inputEntries.filter(([, v]) => isPrimitive(v)).slice(0, INLINE_CHIP_LIMIT);

	const Header = slots?.Header;
	const AllowButton = slots?.AllowButton ?? DefaultAllowButton;
	const RejectButton = slots?.RejectButton ?? DefaultRejectButton;
	const StandingApprovalButton = slots?.StandingApprovalButton ?? DefaultGhostButton;
	const SendButton = slots?.SendButton ?? DefaultSendButton;
	const CancelButton = slots?.CancelButton ?? DefaultGhostButton;
	const ChatInput = slots?.ChatInput ?? DefaultChatInput;

	const actions = (
					<div className="tool-approval-actions mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
						<AllowButton onClick={handleAllow} disabled={disabled}>
							Approve
						</AllowButton>
						{onApproveStanding && standingApprovalLabel && (
							<StandingApprovalButton onClick={onApproveStanding} disabled={disabled}>
								{standingApprovalLabel}
							</StandingApprovalButton>
						)}
						<RejectButton onClick={handleReject} disabled={disabled}>
							Decline
						</RejectButton>
						{ownsShortcuts && (
							<span
								aria-hidden
								className="ml-auto text-xs opacity-75 select-none hidden sm:inline">
								<kbd className="font-sans">⏎</kbd> approve ·{" "}
								<kbd className="font-sans">Esc</kbd> decline
							</span>
						)}
					</div>
	);

	return (
		<div
			ref={panelRef}
			role="group"
			aria-label="Tool approval"
			className={cn(
				"tool-approval-panel mx-4 mb-4 font-sans",
				"px-4 py-3.5 rounded-2xl",
				"bg-[var(--chat-approval-panel-bg,oklch(0.995_0.003_70))]",
				"border-[1.5px] border-[var(--chat-approval-panel-border,oklch(0.86_0.005_70))]",
				"shadow-[var(--chat-approval-panel-shadow,0_1px_0_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(0,0,0,0.10))]",
				"text-[var(--chat-text,#1c1917)] dark:text-[var(--chat-text-dark,#fafaf9)]",
				className,
			)}>
			{mode === "idle" && (Header ? <Header title={toolIdentity} label="Approval" /> : (
				<div className="flex items-center gap-2 mb-2 min-w-0">
					<span
						aria-hidden
						className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--chat-activity,var(--chat-primary,#106997))] animate-pulse-subtle shrink-0"
					/>
					<span className="uppercase tracking-[0.08em] text-xs font-semibold opacity-75 shrink-0">
						Approve action
					</span>
					{toolIdentity && !repeated && (
						<>
							<span aria-hidden className="opacity-30 shrink-0">
								·
							</span>
							<span className="text-xs opacity-75 truncate" title={toolIdentity}>
								{toolIdentity}
							</span>
						</>
					)}
				</div>
			))}

			{/* Tool description can be long when the LLM emits a verbose
			    summary; cap with internal scroll so the action buttons below
			    stay reachable. */}
			{!(repeated && Header && mode === "idle") && (
				<div className="tool-approval-summary max-h-[40vh] overflow-y-auto pr-1">
					<p className="text-base leading-relaxed">{summary}</p>
				</div>
			)}

			{mode === "idle" ? (
				<>
					{inlineChips.length > 0 && (
						<div className="mt-2.5 flex flex-wrap gap-1.5">
							{inlineChips.map(([key, value]) => (
								<span
									key={key}
									className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-mono bg-black/[0.04] dark:bg-white/[0.06]">
									<span className="opacity-75">{key}:</span>
									<span>{formatChipValue(value)}</span>
								</span>
							))}
						</div>
					)}

					{!slots?.actionsAfterDetails && actions}

					{inputEntries.length > 0 && (
						<div className="mt-3">
							<button
								type="button"
								onClick={() => setDetailsOpen((o) => !o)}
								className="text-xs underline-offset-4 hover:underline opacity-75 hover:opacity-100 transition-opacity">
								{detailsOpen ? "Hide all details" : "Show all details"}
							</button>
							{detailsOpen && (
								<dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs max-h-[40vh] overflow-y-auto pr-1">
									{inputEntries.map(([key, value]) => (
										<div key={key} className="contents">
											<dt className="font-mono text-xs pt-0.5 self-start">{key}</dt>
											<dd className="min-w-0">
												<ValueCell value={value} />
											</dd>
										</div>
									))}
								</dl>
							)}
						</div>
					)}
					{slots?.actionsAfterDetails && actions}
				</>
			) : (
				<div className="mt-3 flex flex-col gap-3">
					<ChatInput
						value={chatInput}
						onChange={setChatInput}
						onSubmit={handleChatSubmit}
						onCancel={handleChatCancel}
						placeholder="Tell me what you want instead…"
						disabled={disabled}
						autoFocus
					/>
					<div className="flex items-center gap-x-3">
						<SendButton onClick={handleChatSubmit} disabled={disabled || !chatInput.trim()}>
							Send
						</SendButton>
						<CancelButton onClick={handleChatCancel} disabled={disabled}>
							Cancel
						</CancelButton>
					</div>
				</div>
			)}
		</div>
	);
}
