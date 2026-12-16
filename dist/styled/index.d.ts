import { c as AgentTranscript, a as ActivityMarkRenderer, A as ActivityLabels } from '../WelcomeScreen-B8RrQT6W.js';
export { d as AttachmentPreview, o as AttachmentPreviewProps, e as Avatar, p as AvatarProps, C as ChatContainer, q as ChatContainerProps, f as ChatLayout, s as ChatLayoutProps, M as MarkdownContent, t as MarkdownContentProps, g as Message, h as MessageActionBar, v as MessageActionBarProps, i as MessageComposer, w as MessageComposerHandle, x as MessageComposerProps, y as MessageComposerQueue, j as MessageList, z as MessageListProps, B as MessageProps, Q as QueuedComposerMessage, E as QueuedMessages, S as ScrollToBottomButton, F as ScrollToBottomButtonProps, k as StreamingText, G as StreamingTextProps, l as SuggestedActions, H as SuggestedActionsProps, I as ToolStatus, T as ToolStatusIndicator, J as ToolStatusIndicatorProps, n as TypingIndicator, K as TypingIndicatorProps, U as UploadFileOptions, L as UploadedComposerAttachment, W as WelcomeScreen, N as WelcomeScreenProps, O as WelcomeSuggestion } from '../WelcomeScreen-B8RrQT6W.js';
import * as react from 'react';
import react__default, { ReactNode, ComponentType, Ref, UIEventHandler } from 'react';
export { F as FollowUpSuggestion } from '../LexicalChatInput-BjzABE9T.js';
import { A as Attachment, S as SourceReference } from '../message-CBlWVHol.js';
export { C as ChatMessage, M as MessageData, a as MessageError, b as Participant, P as ParticipantRole, c as SourceTypeConfig, d as SuggestedAction, e as SuggestedActionType } from '../message-CBlWVHol.js';
export { a as ChatContextValue, b as ChatProvider, c as ChatProviderProps, M as MediaActionContext, i as MediaActionSurface, j as MediaItem, k as MediaLightbox, l as MediaLightboxProps, m as MediaOrigin, R as RenderMediaActions, u as useChatContext, o as useMediaLightbox } from '../index-B7JLFK_m.js';
import { S as StreamingChunk, P as PlanData, f as SubagentChunkData, C as ClarificationData, c as ClarificationAnswer, T as ToolApprovalData, V as VisualizationChunkData, g as VisualizationActionHandler, M as MediaChunkData, h as ChartVisualizationData, i as VisualizationConfig, j as TableVisualizationData, k as CardVisualizationData, K as KpiVisualizationData, l as KpiMetric, m as CodePreviewVisualizationData, F as FormVisualizationData, n as AuthPromptVisualizationData, A as ArtifactChunkData, E as Event, o as EventStatus, p as VisualizationActionEvent } from '../streaming-znIjUNao.js';
export { q as ArtifactStatus, r as ChunkType, s as EventType, t as FollowupAction, u as KpiBreakdownItem, v as KpiMeter, w as KpiPolarity, x as KpiStatus, O as ObservationEvent, y as PlanningEvent, z as ProgressData, B as StreamingMessage, D as SubTaskData, G as SubtaskEvent, H as ThinkingEvent, I as ToolEvent, J as VisualizationType } from '../streaming-znIjUNao.js';
import { z, ZodSchema } from 'zod';
export { B as BrandingData } from '../branding-BQBGqRIV.js';
export { u as useComposer, g as useMessage } from '../avatar-D_EGMdQK.js';

/**
 * Bottom toolbar row for composers: attach, context and skills buttons, host
 * controls, an Enter-to-send hint and a trailing slot for the send/stop
 * button. The hint hides in composers 640px wide or narrower, and truncates
 * before the buttons give way when the row is short of space.
 */
declare function ComposerToolbar({ onAttachClick, onContextClick, onSkillsClick, startSlot, disabled, hint, showHint, endSlot, className, }: {
    /** Renders the attach (paperclip) button when provided. */
    onAttachClick?: () => void;
    onContextClick?: () => void;
    onSkillsClick?: () => void;
    /** Host controls after the built-in buttons (e.g. a mode switch). */
    startSlot?: ReactNode;
    disabled?: boolean;
    /** Keyboard hint beside the send button. Pass showHint={false} to hide. */
    hint?: string;
    showHint?: boolean;
    /** Send / stop button. */
    endSlot?: ReactNode;
    className?: string;
}): react.JSX.Element;

interface LoadingDotsProps {
    /** Size variant */
    size?: "small" | "medium" | "large";
    /** Additional CSS classes */
    className?: string;
}
/**
 * Animated loading dots indicator
 */
declare function LoadingDots({ size, className }: LoadingDotsProps): react.JSX.Element;

interface TimeMarkerProps {
    /** The label to display (e.g. "Today", "Yesterday", "Monday") */
    label: string;
    /** Additional CSS classes */
    className?: string;
}
/**
 * Centered time separator between message groups.
 * Displays a label like "Today" or "Yesterday" with horizontal rules.
 */
declare function TimeMarker({ label, className }: TimeMarkerProps): react.JSX.Element;

/**
 * One frame of the decode: everything left of the wavefront is settled, the
 * rest is noise.
 *
 * Pure, and exported, because it is the only part of this component with logic
 * worth checking and the effect that drives it runs too fast to catch from the
 * outside — a screenshot or a MutationObserver both arrive after it has landed.
 *
 * @param progress 0 → all noise, 1 → the real text.
 * @param frame    Increments per roll so the unresolved tail churns instead of
 *                 freezing on one arrangement between settles.
 */
declare function decodeFrame(text: string, progress: number, frame: number): string;
interface ThinkingIndicatorProps {
    /**
     * Brand mark shown while the agent starts up. Supplied by the host, which
     * owns its own logo and its own image loader; this package renders the
     * motion around whatever it is given. Omit it for the plain form.
     */
    mark?: ReactNode;
    /** Status line, e.g. "Getting started…". Resolves out of noise. */
    label?: string | null;
    className?: string;
}
/**
 * The waiting state before the first token.
 *
 * A mark with a breathing halo, beside a line of text decoding itself. Both
 * halves are the same idea: something is being worked out, and it is nearly
 * here.
 */
declare function ThinkingIndicator({ mark, label, className }: ThinkingIndicatorProps): react.JSX.Element;

interface ChatHeaderAction {
    id: string;
    label: string;
    icon?: react__default.ReactNode;
    onClick: () => void;
    disabled?: boolean;
}
interface ChatHeaderProps {
    /** Assistant/chat title */
    title: string;
    /** Optional subtitle/description */
    subtitle?: string;
    /** Logo URL or element */
    logo?: string | react__default.ReactNode;
    /** Menu actions */
    actions?: ChatHeaderAction[];
    /** Show close button */
    showClose?: boolean;
    /** Close button handler */
    onClose?: () => void;
    /** Loading state */
    loading?: boolean;
    /** Additional class names */
    className?: string;
    /** Custom styles via CSS variables */
    style?: react__default.CSSProperties;
}
declare function ChatHeader({ title, subtitle, logo, actions, showClose, onClose, loading, className, style, }: ChatHeaderProps): react__default.JSX.Element;

interface MessageAttachmentsProps {
    /** List of attachments to display */
    attachments: Attachment[];
    /** Custom download handler */
    onDownload?: (attachment: Attachment) => void;
    /** Custom preview handler */
    onPreview?: (attachment: Attachment) => void;
    /** Which edge to align against — "end" for the viewer's own right-aligned
     *  messages, so a thumbnail narrower than the bubble doesn't drift left. */
    align?: "start" | "end";
    /** Additional class names */
    className?: string;
}
declare function MessageAttachments({ attachments, onDownload, onPreview, align, className, }: MessageAttachmentsProps): react.JSX.Element | null;

/**
 * @deprecated Superseded by `ReasoningStream`, which renders the agent's work as
 * steps in the transcript rather than as a timeline nested under a chip. This
 * component is no longer used by `Message`; it stays exported because
 * `@miiflow/assistant-ui` is published and external consumers may mount it
 * directly. Remove in the next major.
 *
 * Known limitations, kept as-is rather than fixed here: thinking rows are always
 * built with `status: "completed"`, so the live-state shimmer never fires on
 * them; and `convertChunkToEvent` never sets `durationSeconds`, so the per-step
 * duration trail never draws.
 */
interface ReasoningPanelProps {
    /** Whether currently streaming */
    isStreaming?: boolean;
    /** Streaming chunks */
    chunks?: StreamingChunk[];
    /** Execution plan persisted on completed messages (historical messages only —
     *  new streams persist the plan as plain text without subtasks). */
    plan?: PlanData;
    /** Execution timeline (completed messages) */
    executionTimeline?: any[];
    /** User message timestamp for duration calculation */
    userMessageTimestamp?: number;
    /** Total execution time in seconds */
    executionTime?: number;
    /** Epoch ms the in-progress run started. Supply the run's durable start so
     *  the live counter survives this panel remounting; omit to time from mount. */
    streamStartedAt?: number;
    /** Whether expanded by default */
    defaultExpanded?: boolean;
    /** Controlled expanded state */
    expanded?: boolean;
    /** Callback when expanded state changes */
    onExpandedChange?: (expanded: boolean) => void;
    /** Additional class names */
    className?: string;
}
declare function ReasoningPanel({ isStreaming, chunks, plan, executionTimeline, userMessageTimestamp, executionTime, streamStartedAt, defaultExpanded, expanded: controlledExpanded, onExpandedChange, className, }: ReasoningPanelProps): react.JSX.Element | null;

/**
 * `interrupted` is not `failed` and not `completed`.
 *
 * A tool still open when the run ended did not fail — it was abandoned, and we
 * do not know its outcome. Drawing it as completed asserted a success that may
 * never have happened; for an agent that changes ad spend, "did this run?" is
 * not a question to answer with a green check on a guess.
 */
type RunStepStatus = "pending" | "running" | "completed" | "failed" | "interrupted";
/**
 * How the run ended, as published by the server in
 * `Message.metadata.turn_outcome`.
 *
 * The renderer used to infer this from `isStreaming` alone, which cannot tell
 * "everything finished" from "the stream stopped". Now it is told.
 */
interface RunOutcome {
    outcome: "answered" | "halted" | "error" | "clarification" | "approval";
    ok: boolean;
    description?: string;
    /** Orthogonal to `outcome`: a user can stop a turn that already answered. */
    stopped?: boolean;
    degradations?: Array<{
        kind: string;
        step?: number;
        finish_reason?: string;
        output_tokens?: number;
        max_tokens?: number;
        tool_names?: string[];
    }>;
}
/**
 * What a tool call DID, as declared server-side.
 *
 * Three values, not a richer taxonomy, because three is what the wire actually
 * knows. `undeclared` is a first-class answer: a tool that never said whether
 * it has side effects must not be drawn as a read, since that is the one
 * mistake with consequences for the person watching.
 */
type RunStepToolKind = "read" | "write" | "undeclared";
/**
 * One tool call, rendered as an inline chip inside the thought that justified it.
 */
interface RunStepTool {
    /** Provider tool-call id when available; otherwise a positional fallback. */
    id: string;
    /** Raw slug (`get_ad_performance`) — the hover title. */
    name: string;
    /** LLM-written prose, falling back to the humanized slug ("Render table"). */
    label: string;
    /** True when the call carried no description, so `label` was derived from the slug. */
    isSlugOnly: boolean;
    /** Read, write, or undeclared. Drives the mark and the chip's weight. */
    kind: RunStepToolKind;
    status: RunStepStatus;
    /** Epoch ms. `endedAt` is undefined while the call is still open. */
    startedAt?: number;
    endedAt?: number;
    /** Bounded excerpt of a failed result, surfaced when the step is expanded. */
    observationExcerpt?: string;
}
/**
 * One unit of the transcript: a thought plus the tool calls it justified.
 *
 * The agent thinks, then acts, so a tool belongs to the thought immediately
 * preceding it. That is the same boundary the server's `RunTraceProjector`
 * already draws (`_finish_open_thinking` closes the open thought the moment a
 * tool arrives), which is why the grouping needs no extra signal on the wire.
 *
 * A `subagent` step is block-level rather than a chip — a dispatched thread is
 * not a chip — and carries no prose of its own.
 */
interface RunStep {
    id: string;
    sequence: number;
    kind: "thinking" | "planning" | "subagent";
    status: RunStepStatus;
    /** Markdown prose. Absent when tools ran with no preceding thought. */
    text?: string;
    tools: RunStepTool[];
    /** Epoch ms. `endedAt` is undefined while the step is still open. */
    startedAt?: number;
    endedAt?: number;
    /**
     * The specialists this step dispatched. Always at least one on a `subagent`
     * step, empty otherwise.
     *
     * A LIST rather than a single value because `dispatch_assistant` is
     * parallelizable: one parent step can gather several children, and showing
     * them as separate stacked steps loses the fact that they ran at once. Only
     * dispatches sharing a `dispatchStep` are collected here.
     */
    subagents: SubagentChunkData[];
}

interface ReasoningStreamProps {
    /** Whether the run is still producing steps. */
    isStreaming?: boolean;
    /** The answer body has begun. The host derives it from the message text;
     *  from this moment the step list folds so it stops pushing the text. */
    answerStarted?: boolean;
    /** Status line for the pre-step window ("Getting started…"). */
    waitingLabel?: string | null;
    /** Brand mark for the pre-step window, supplied by the host. */
    waitingMark?: ReactNode;
    /** The turn's reasoning chunks, live or replayed from the durable trace. */
    chunks?: StreamingChunk[];
    /** The steps already built from `chunks`. `Message` builds them once to
     *  decide whether there is anything to draw and hands them down so the same
     *  list is not rebuilt here; omitted, they are built from `chunks`. */
    steps?: RunStep[];
    /** Persisted wall clock for the whole run, in seconds. */
    executionTime?: number;
    /**
     * Epoch ms the in-progress run started. Supply the run's durable start so the
     * live counter survives this component remounting — timing from mount
     * restarts at 0 on a run that is already minutes old.
     */
    streamStartedAt?: number;
    /**
     * The run finished moments ago, in a DIFFERENT component instance.
     *
     * @deprecated Only needed by a host that remounts the completed message under
     * a new key. With a stable key the streaming→complete edge is observed here
     * and the fold runs on its own. Kept working for one minor; removed next major.
     */
    justCompleted?: boolean;
    /** Controlled disclosure of the full trace. */
    expanded?: boolean;
    onExpandedChange?: (expanded: boolean) => void;
    className?: string;
}
/**
 * The agent's work, rendered as steps in the transcript.
 *
 * One layout for every phase: a header line of constant height, then a body
 * that is a CSS grid row animating between `0fr` and `1fr`. Live and before
 * the answer, the body is a rolling window of the last few steps — the newest
 * at full strength, older ones fading out above, so a long run costs a fixed
 * amount of vertical space. The moment the answer begins the body folds: from
 * then on nothing above the streaming text changes height. Finished, the
 * header reads `Thought for 2:14 · 6 steps` and re-opens to the full trace.
 */
declare function ReasoningStream({ isStreaming, answerStarted, waitingLabel, waitingMark, chunks, steps: stepsProp, executionTime, streamStartedAt, justCompleted, expanded: controlledExpanded, onExpandedChange, className, }: ReasoningStreamProps): react.JSX.Element | null;

interface StepBlockProps {
    step: RunStep;
    /** Older step in the live window: quieter, and never the shimmering one. */
    dimmed?: boolean;
    /** Animate an entrance now: a finished trace the reader is revealing. */
    entering?: boolean;
    /** True while the step is in the live window. A step that mounts there
     *  plays its entrance and keeps it until it leaves the window, so the next
     *  render cannot cut it short; one already on screen never performs one. */
    inLiveWindow?: boolean;
    /** Delay in ms, for staggering a revealed trace. */
    enterDelayMs?: number;
}
/**
 * One step of the transcript: a mark, then prose, with the tool calls it
 * justified flowing inline underneath.
 *
 * Every step type sits in the same two-column shape — mark gutter, content —
 * so a thought and a dispatched specialist read as members of one sequence.
 * The specialist used to wear a 24px initials badge instead, which made it a
 * different kind of object on the page and spelled out "GA" to no one's
 * benefit.
 *
 * There is deliberately no rule connecting the marks. A rail would turn this
 * back into the trace viewer the redesign replaced; the shared x-position is
 * enough to read as a column.
 */
declare function StepBlock({ step, dimmed, entering, inLiveWindow, enterDelayMs, }: StepBlockProps): react.JSX.Element | null;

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
declare function ToolChip({ tool }: {
    tool: RunStepTool;
}): react.JSX.Element;

/**
 * Turn an LLM-facing handle ("google_ads_specialist") into a human label
 * ("Google Ads Specialist").
 */
declare function humanizeHandle(handle: string): string;
/**
 * Monogram for the avatar: "Google Ads Specialist" → "GA", "Budget
 * Specialist" → "BU".
 *
 * The role noun is dropped because the distinguishing part of a handle is what
 * comes BEFORE it — every specialist would otherwise collapse toward "…S". A
 * handle with only one meaningful word takes two letters of it rather than
 * standing as a lone initial, which reads as a stray character at 24px.
 */
declare function initials(handle: string): string;
/**
 * The nested work one specialist did: its steps, its tool chips, its answer.
 *
 * Body only — the header, the status and the disclosure belong to
 * `SubagentGroup`, which renders them the same way whether the parent step
 * dispatched one specialist or gathered five. Splitting them is what stops the
 * single-dispatch case being a second implementation of the group.
 */
declare function SubagentBody({ data }: {
    data: SubagentChunkData;
}): react.JSX.Element;

interface SubagentGroupProps {
    /** One dispatch, or several gathered from the same parent step. */
    members: SubagentChunkData[];
}
/**
 * A dispatch: one specialist, or several that ran at once.
 *
 * `dispatch_assistant` is parallelizable, so a parent step can gather three
 * specialists that work simultaneously. Rendered as three stacked rows that
 * reads as three things that happened in sequence, which is the one fact the
 * layout should not get wrong. A pip row says "these ran together" in the space
 * of one line, and the ring around each pip says which are still going.
 *
 * The pips are deliberately identical. Nothing in the data distinguishes one
 * specialist from another at a glance — the handle is a user-editable slug with
 * no platform link, and initials spell out letters nobody reads. So the group
 * carries COUNT and STATUS, and the tab row underneath carries identity.
 */
declare function SubagentGroup({ members }: SubagentGroupProps): react.JSX.Element;

/**
 * Marks for the reasoning stream.
 *
 * Two levels, and only two. STEPS carry a mark so the left edge reads as one
 * consistent column; CHIPS carry one only when the tool changed something. An
 * icon on every chip turned a row of three tool calls into a row of three
 * competing glyphs and said nothing, since almost every call is a read.
 *
 * Drawn at 12-13px, where stroke detail disappears, so the solid marks are
 * filled silhouettes rather than line art.
 */
interface MarkProps {
    size?: number;
}
/**
 * A STEP the agent reasoned through. Three lines of decreasing width — a note,
 * not a bullet. Quiet enough to sit beside prose without competing with it, and
 * specific enough that the gutter reads as a deliberate column rather than an
 * indent.
 */
declare function StepMark({ size }: MarkProps): react.JSX.Element;
/**
 * A WRITE: the agent changed something on a live account.
 *
 * A pencil, because that is the mark Google Ads and Meta Ads Manager both use
 * for editing a campaign — this audience already reads it as "this modified
 * something", with no translation. It is the ONLY mark a chip ever carries, so
 * a single change stands out in a paragraph full of reads.
 */
declare function WriteMark({ size }: MarkProps): react.JSX.Element;
/**
 * An AGENT: one specialist, as it appears in a dispatch's pip row.
 *
 * A robot head, drawn geometrically rather than cartoonishly — square-ish
 * proportions, tight eyes, no mouth. It stands for the colleague doing the
 * work, which is what a pip needs to say; the STEP that dispatched it keeps
 * `DispatchMark`, because a step is a delegation, not a robot.
 *
 * The eyes are knocked out of the head with `fill-rule="evenodd"` rather than
 * painted in a background colour: this package has no surface token, so a
 * filled counter-shape would be wrong on any host that is not white.
 */
declare function AgentMark({ size }: MarkProps): react.JSX.Element;
/**
 * A DISPATCH: the STEP in which the agent handed work to specialists.
 *
 * One node branching into two — the shape of the delegation itself, not of the
 * colleague doing it. This marks a sub-agent step in the same gutter a
 * thought's mark sits in, which is what makes the two read as members of one
 * sequence. Who is doing the work is said by the pips (`AgentMark`), a level
 * down; the two glyphs answer different questions and both are needed.
 */
declare function DispatchMark({ size }: MarkProps): react.JSX.Element;
/** Disclosure chevron. Rotates 90° on open. */
declare function Chevron({ size }: MarkProps): react.JSX.Element;
/**
 * Three bars reading as a level meter: "this is working right now".
 *
 * The one live affordance in the panel, shared by the run footer and by a
 * dispatched specialist so both say it the same way.
 *
 * Still, under reduced motion, it holds the stepped shape the animation passes
 * through, so the row keeps its in-progress reading without moving.
 */
declare function ActivityMeter({ reducedMotion, size, }: {
    reducedMotion?: boolean;
    size?: number;
}): react.JSX.Element;

/**
 * Tools that are machinery rather than work the user asked for.
 *
 * `dispatch_assistant` is the odd one: the call IS user-relevant, but it
 * arrives a second time as a `subagent` chunk carrying the child's whole
 * thread, and that is the rendering we want — so the bare tool row is dropped
 * to avoid showing one dispatch twice.
 *
 * This is the ONLY copy. `ReasoningPanel`, `EventTimeline` and `PlanTimeline`
 * each kept their own, which is how they drifted apart.
 */
declare const INTERNAL_TOOLS: Set<string>;
declare function isInternalTool(toolName?: string): boolean;
/**
 * Group a flat chunk stream into the steps the transcript renders.
 *
 * The one grouping rule, applied to every source: a step opens on a thought (or
 * on a tool with no thought before it) and closes when the next thought or
 * sub-agent dispatch arrives. Both producers — the live SSE reducers and
 * `runTraceStepsToChunks` replaying a durable trace — hand over the same chunk
 * shape, so both get the same result and a reloaded thread looks like the run
 * the user watched.
 *
 * `isStreaming` decides only whether the trailing step may render as running:
 * on a finished run nothing is open, however the last chunk happened to look.
 *
 * `outcome` is how the run ENDED, from `Message.metadata.turn_outcome`. Without
 * it this function could only see that the stream had stopped, and it closed
 * every open tool as `completed` — which is a claim of success, not an
 * observation. Omitted (a sub-agent's nested trace, or a server too old to
 * publish one), it falls back to that older assumption.
 */
declare function buildRunSteps(chunks: readonly StreamingChunk[] | undefined, isStreaming?: boolean, outcome?: RunOutcome): RunStep[];
/** Seconds between two epoch-ms stamps, or undefined when either is missing. */
declare function durationSeconds(startedAt?: number, endedAt?: number): number | undefined;
/** Total wall clock the steps span, for the collapsed summary line. */
declare function stepsWallClockSeconds(steps: readonly RunStep[]): number | undefined;

/**
 * A tool name as a reader would say it: "apply_report_patch" becomes
 * "Apply report patch", "getAdPerformance" becomes "Get ad performance".
 *
 * Only for a call that arrived without a description. The raw name still
 * belongs in the hover title, and in every lookup keyed on the name
 * (internal-tool filtering, matching an observation to its call), so this is
 * applied at the label and nowhere upstream of it.
 *
 * A name that already has spaces was written for people, and is kept as it is.
 */
declare function humanizeToolName(name?: string): string;

declare const THREAD_LAYOUT: {
    readonly NARROW_MAX: 660;
    readonly WIDE_MIN: 700;
    readonly PANEL_MIN: 360;
    readonly PANEL_MAX: 800;
    /** Share of the layout the result panel may take: the inline `max-width` and the resizer cap both read it. */
    readonly PANEL_MAX_SHARE: 0.6;
    readonly DRAWER_MIN: 380;
    readonly DRAWER_MAX: 720;
    readonly DRAWER_DEFAULT: 500;
};
type ThreadLayoutTier = "wide" | "narrow";
/**
 * First-measurement classification, without hysteresis: there is no previous
 * tier to hold, and falling back to the unmeasured default would make the
 * starting layout depend on drag history. DRAWER_MAX (720px + chrome) clears
 * WIDE_MIN so the drawer can always reach the wide tier.
 */
declare function classifyTier(hostWidth: number): ThreadLayoutTier;
/**
 * Pure tier classification with a hysteresis band between NARROW_MAX and
 * WIDE_MIN: widths inside the band (or invalid/zero) hold the previous tier so
 * panels do not flip-flop when the host hovers at the boundary. The band's
 * floor is a side panel at its 360px minimum plus ~340px of usable thread.
 */
declare function deriveTier(hostWidth: number, previous: ThreadLayoutTier): ThreadLayoutTier;

interface ThreadLayoutValue {
    tier: ThreadLayoutTier;
    hostWidth: number;
}
declare function useThreadLayout(): ThreadLayoutValue;
interface ThreadLayoutProviderProps {
    children: ReactNode;
    /** Host element whose rendered width drives the tier (ChatLayout's root div). */
    host?: HTMLElement | null;
}
/**
 * Container-driven thread layout: classifies the chat host's rendered width
 * into a layout tier and republishes it through context. Renders no DOM.
 * Without ResizeObserver it classifies once from the viewport width.
 */
declare function ThreadLayoutProvider({ children, host }: ThreadLayoutProviderProps): react.JSX.Element;

interface ClarificationPanelProps {
    clarification: ClarificationData;
    /**
     * Called on submit with both the human-readable text (for the transcript) AND
     * the structured per-question answers (for deterministic server-side capture —
     * no parsing of the text).
     */
    onSubmit?: (response: string, answers: ClarificationAnswer[]) => void;
    /** Best-effort callback fired when an option is selected (legacy hook). */
    onOptionSelect?: (option: string) => void;
    disabled?: boolean;
    loading?: boolean;
    className?: string;
    /**
     * When set, renders a read-only "answered" state showing the user's response
     * inline. Used in scrolled-back chat history so a past clarification still
     * shows what was answered.
     */
    answer?: string;
    /** Submission/retry feedback follows the questions into the work panel. */
    feedback?: ReactNode;
}
/**
 * Clarification panel — displays when the agent needs the user to pick from
 * one or more questions, inline or in the shared interaction workspace.
 *
 * If `answer` is provided, switches to a read-only "answered" view.
 */
declare function ClarificationPanel({ clarification, onSubmit, onOptionSelect, disabled, loading, className, answer, feedback, }: ClarificationPanelProps): react.JSX.Element | null;

interface ApprovalButtonSlotProps {
    onClick: () => void;
    disabled?: boolean;
    children: ReactNode;
}
interface ApprovalChatInputSlotProps {
    value: string;
    onChange: (value: string) => void;
    onSubmit: () => void;
    onCancel: () => void;
    placeholder: string;
    disabled?: boolean;
    autoFocus?: boolean;
}
interface ToolApprovalSlots {
    /** Opt in to footer placement; embedded hosts keep their existing sequence. */
    actionsAfterDetails?: boolean;
    /** Optional host header; default embeds retain their existing presentation. */
    Header?: ComponentType<{
        title: string;
        label: string;
    }>;
    AllowButton?: ComponentType<ApprovalButtonSlotProps>;
    /** The optional standing-approval action (`onApproveStanding`); a text button by default. */
    StandingApprovalButton?: ComponentType<ApprovalButtonSlotProps>;
    RejectButton?: ComponentType<ApprovalButtonSlotProps>;
    ChatButton?: ComponentType<ApprovalButtonSlotProps>;
    SendButton?: ComponentType<ApprovalButtonSlotProps>;
    CancelButton?: ComponentType<ApprovalButtonSlotProps>;
    ChatInput?: ComponentType<ApprovalChatInputSlotProps>;
}
interface ToolApprovalPanelProps {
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
declare function ToolApprovalPanel({ approval, onApprove, onReject, onApproveStanding, standingApprovalLabel, disabled, className, slots, }: ToolApprovalPanelProps): react.JSX.Element;

interface CitationSourcesProps {
    sources: SourceReference[];
    className?: string;
}
/**
 * Renders citation sources as a horizontal row of clickable chips.
 * Clicking a chip opens a modal showing full source content.
 */
declare function CitationSources({ sources, className, }: CitationSourcesProps): react.JSX.Element | null;
interface SourceDetailModalProps {
    source: SourceReference | null;
    onClose: () => void;
}
declare function SourceDetailModal({ source, onClose, }: SourceDetailModalProps): react.ReactPortal | null;
/**
 * Inline citation badge - renders a small numbered badge like [1]
 * with optional tooltip on hover and click-to-open URL.
 */
interface InlineCitationProps {
    index: number;
    source?: SourceReference;
}
declare function InlineCitation({ index, source }: InlineCitationProps): react.JSX.Element;

interface SubagentPanelProps {
    chunk: StreamingChunk;
}
/**
 * Renders a single sub-assistant dispatch as one row in a `Timeline` —
 * label + description + duration + chevron — matching plan subtasks and
 * multi-agent rows. Nested chunks (thinking/tool/observation/sub-assistant)
 * render as an indented `EventTimeline` underneath.
 */
declare function SubagentPanel({ chunk }: SubagentPanelProps): react.JSX.Element | null;

declare const chartVisualizationSchema: z.ZodObject<{
    chartType: z.ZodEnum<{
        area: "area";
        line: "line";
        bar: "bar";
        pie: "pie";
        scatter: "scatter";
        composed: "composed";
    }>;
    series: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        data: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
            x: z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>;
            y: z.ZodNumber;
        }, z.core.$strip>, z.ZodObject<{
            name: z.ZodString;
            value: z.ZodNumber;
        }, z.core.$strip>]>>;
        color: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
    xAxis: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        type: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            number: "number";
            time: "time";
            category: "category";
        }>>>;
        min: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        max: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    }, z.core.$strip>>>;
    yAxis: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        type: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            number: "number";
            time: "time";
            category: "category";
        }>>>;
        min: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        max: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
declare const tableVisualizationSchema: z.ZodObject<{
    columns: z.ZodArray<z.ZodObject<{
        currencyCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        key: z.ZodString;
        label: z.ZodString;
        type: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            string: "string";
            number: "number";
            boolean: "boolean";
            link: "link";
            progress: "progress";
            media: "media";
            currency: "currency";
            date: "date";
            badge: "badge";
        }>>>;
        align: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            center: "center";
            left: "left";
            right: "right";
        }>>>;
        width: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
    rows: z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, z.core.$strip>;
declare const cardVisualizationSchema: z.ZodObject<{
    subtitle: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    imageUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    sections: z.ZodArray<z.ZodObject<{
        title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        items: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            label: z.ZodString;
            value: z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>;
        }, z.core.$strip>>>>;
        content: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
    actions: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        action: z.ZodString;
        variant: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            text: "text";
            primary: "primary";
            secondary: "secondary";
        }>>>;
    }, z.core.$strip>>>>;
}, z.core.$strip>;
declare const kpiVisualizationSchema: z.ZodObject<{
    metrics: z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        value: z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>;
        unit: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        trend: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            neutral: "neutral";
            up: "up";
            down: "down";
        }>>>;
        change: z.ZodOptional<z.ZodNullable<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>>>;
        changeLabel: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        polarity: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        previous: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        status: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        note: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        breakdown: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            label: z.ZodString;
            value: z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>;
            share: z.ZodOptional<z.ZodNullable<z.ZodCoercedNumber<unknown>>>;
        }, z.core.$strip>>>>;
        meter: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            value: z.ZodCoercedNumber<unknown>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$strip>>>;
        sparkline: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodNumber>>>;
        prominence: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        color: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
    layout: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
        grid: "grid";
        row: "row";
        bento: "bento";
    }>>>;
}, z.core.$strip>;
declare const codePreviewVisualizationSchema: z.ZodObject<{
    code: z.ZodString;
    language: z.ZodString;
    lineNumbers: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    highlightLines: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodNumber>>>;
    startLine: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
}, z.core.$strip>;
declare const formVisualizationSchema: z.ZodObject<{
    fields: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        type: z.ZodEnum<{
            number: "number";
            text: "text";
            select: "select";
            textarea: "textarea";
            checkbox: "checkbox";
            radio: "radio";
            date: "date";
            email: "email";
            multiselect: "multiselect";
            datetime: "datetime";
        }>;
        label: z.ZodString;
        required: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        placeholder: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            value: z.ZodString;
            label: z.ZodString;
        }, z.core.$strip>>>>;
        defaultValue: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
        validation: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            min: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            max: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            pattern: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            message: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$strip>>>;
    }, z.core.$strip>>;
    submitAction: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
declare const authPromptVisualizationSchema: z.ZodObject<{
    providerName: z.ZodString;
    reason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    provider: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    providerLogo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    serviceProviderId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    mcpServerId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    mcpServerName: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    authMethods: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        authType: z.ZodString;
    }, z.core.$strip>>>>;
}, z.core.$strip>;

interface VisualizationRendererProps {
    data: VisualizationChunkData;
    isStreaming?: boolean;
    onAction?: VisualizationActionHandler;
    /** Message-level media bag used to resolve `media_ref:<id>` cell values. */
    medias?: MediaChunkData[];
}
declare function VisualizationRenderer({ data, isStreaming, onAction, medias, }: VisualizationRendererProps): react.JSX.Element;

interface ChartVisualizationProps {
    data: ChartVisualizationData;
    config?: VisualizationConfig;
    isStreaming?: boolean;
}
declare function ChartVisualization({ data, config, isStreaming }: ChartVisualizationProps): react.JSX.Element;

interface TableVisualizationProps {
    data: TableVisualizationData;
    config?: VisualizationConfig;
    isStreaming?: boolean;
    /** Message-level media bag used to resolve `media_ref:<id>` cell values. */
    medias?: MediaChunkData[];
}
declare function TableVisualization({ data, config, medias, }: TableVisualizationProps): react.JSX.Element;

interface CardVisualizationProps {
    data: CardVisualizationData;
    config?: VisualizationConfig;
    isStreaming?: boolean;
    onAction?: VisualizationActionHandler;
}
declare function CardVisualization({ data, config, onAction }: CardVisualizationProps): react.JSX.Element;

interface KpiVisualizationProps {
    data: KpiVisualizationData;
    config?: VisualizationConfig;
    isStreaming?: boolean;
}
/**
 * One bordered panel. "bento" opens with a full-width hero band for its
 * primary metric; "row" and "grid" are the same cells without one. Cells wrap
 * in balanced rows (up to 4, or 2 for "grid") and a short last row stretches,
 * so no cell is ever left empty. Payload semantics live in `./kpi`, shared
 * with every other KPI renderer.
 */
declare function KpiVisualization({ data }: KpiVisualizationProps): react.JSX.Element | null;

/**
 * Rendering semantics for KPI visualizations, shared by every renderer (this
 * package's Tailwind one and the web app's MUI one) so they can't disagree
 * about what a payload means.
 *
 * The model states facts about a metric — the signed `change`, whether higher
 * is better — and this module does the arithmetic. Before `polarity` existed
 * the model had to compute good/bad itself and encode it in `trend`, which the
 * renderers read as direction: a rising CPA sent as trend "down" showed a red
 * down-arrow beside "+5.0%".
 */

type KpiDirection = -1 | 0 | 1;
type KpiTone = "good" | "bad" | "warning" | "neutral";
type KpiHeroVisual = "breakdown" | "sparkline" | "meter" | null;
/**
 * The metric's polarity, or null for a value this renderer doesn't know. The
 * schema accepts any string here so an off-enum value from a non-strict tool
 * call degrades to "no polarity" instead of failing the whole block.
 */
declare function metricPolarity(metric: KpiMetric): KpiMetric["polarity"] | null;
/** The metric's status, or null for a value this renderer doesn't know. */
declare function metricStatus(metric: KpiMetric): NonNullable<KpiMetric["status"]> | null;
/** Direction of a change, read from its sign only. Unsigned ("20.7%") is 0. */
declare function changeDirection(change: KpiMetric["change"]): KpiDirection;
/**
 * Arrow direction for the chip: the sign of `change`. A legacy payload whose
 * change is unsigned falls back to its `trend`, which is what it showed before.
 */
declare function arrowDirection(metric: KpiMetric): KpiDirection;
declare function hasChange(metric: KpiMetric): boolean;
/** "+12" for numeric changes; strings are shown as the model wrote them. */
declare function formatChange(change: NonNullable<KpiMetric["change"]>): string;
/**
 * Color of the change chip: the change's direction combined with the metric's
 * polarity. With no polarity the chip is neutral — a direction with no
 * assertion about which way is good.
 *
 * Legacy payloads (`trend`, no `polarity`) keep trend's old colors, up = good
 * and down = bad. That is also the right reading of the payloads where trend
 * contradicts the sign of change ("Blended CPA", trend "down", "+5.0%"): the
 * model was using trend as sentiment. Only the arrow changes for them — it now
 * follows the sign.
 */
declare function resolveKpiTone(metric: KpiMetric): KpiTone;
/**
 * Whether a value reads as a spec rather than a figure ("200A Meter/Main
 * Combo"). Text values get body-size type and no count-up.
 */
declare function isTextValue(value: KpiMetric["value"]): boolean;
declare function pickHeroIndex(metrics: KpiMetric[]): number;
/**
 * The richest thing a hero can show beside its value. A hero with none of
 * these is one short row — it never reserves space for a visual it lacks.
 */
declare function heroVisual(metric: KpiMetric): KpiHeroVisual;
/**
 * Column count for `count` cells that fills rows evenly: the fewest rows that
 * fit within `maxCols`, then the fewest columns that fit in those rows. 5 → 3+2,
 * 7 → 4+3, never 4+1. Renderers let a short last row stretch, so no cell is
 * ever left empty; a narrow container sheds columns via the cell min-width.
 */
declare function balancedColumns(count: number, maxCols?: number): number;
/**
 * A 0–1 fraction from what the model sent. Models sometimes send percent scale
 * (20.7 for 20.7%), so a value above 1 and at most 100 is read as a percent.
 */
declare function toFraction(n: number | null | undefined): number;
/** "20.7%" from 0.207 (or 20.7). */
declare function formatFraction(n: number | null | undefined): string;
/** Breakdown items that can be drawn as bar segments. */
declare function drawableBreakdown(metric: KpiMetric): {
    label: string;
    share: number;
}[];
interface SparklineGeometry {
    line: string;
    area: string;
    end: {
        x: number;
        y: number;
    };
}
/** SVG paths for a sparkline in a `width`×`height` box, `pad` inset for the end dot. */
declare function sparklineGeometry(values: number[], width: number, height: number, pad?: number): SparklineGeometry | null;

type kpi_KpiDirection = KpiDirection;
type kpi_KpiHeroVisual = KpiHeroVisual;
type kpi_KpiTone = KpiTone;
type kpi_SparklineGeometry = SparklineGeometry;
declare const kpi_arrowDirection: typeof arrowDirection;
declare const kpi_balancedColumns: typeof balancedColumns;
declare const kpi_changeDirection: typeof changeDirection;
declare const kpi_drawableBreakdown: typeof drawableBreakdown;
declare const kpi_formatChange: typeof formatChange;
declare const kpi_formatFraction: typeof formatFraction;
declare const kpi_hasChange: typeof hasChange;
declare const kpi_heroVisual: typeof heroVisual;
declare const kpi_isTextValue: typeof isTextValue;
declare const kpi_metricPolarity: typeof metricPolarity;
declare const kpi_metricStatus: typeof metricStatus;
declare const kpi_pickHeroIndex: typeof pickHeroIndex;
declare const kpi_resolveKpiTone: typeof resolveKpiTone;
declare const kpi_sparklineGeometry: typeof sparklineGeometry;
declare const kpi_toFraction: typeof toFraction;
declare namespace kpi {
  export { type kpi_KpiDirection as KpiDirection, type kpi_KpiHeroVisual as KpiHeroVisual, type kpi_KpiTone as KpiTone, type kpi_SparklineGeometry as SparklineGeometry, kpi_arrowDirection as arrowDirection, kpi_balancedColumns as balancedColumns, kpi_changeDirection as changeDirection, kpi_drawableBreakdown as drawableBreakdown, kpi_formatChange as formatChange, kpi_formatFraction as formatFraction, kpi_hasChange as hasChange, kpi_heroVisual as heroVisual, kpi_isTextValue as isTextValue, kpi_metricPolarity as metricPolarity, kpi_metricStatus as metricStatus, kpi_pickHeroIndex as pickHeroIndex, kpi_resolveKpiTone as resolveKpiTone, kpi_sparklineGeometry as sparklineGeometry, kpi_toFraction as toFraction };
}

/**
 * Layout for chat pie charts (V4-BUG-011).
 *
 * Recharts draws each slice label outside the pie, `PIE_LABEL_OFFSET` px past
 * the outer radius at the slice's mid angle, anchored so the text runs away
 * from the centre. Nothing keeps that text inside the SVG, so on a narrow
 * column (a 358 px chat bubble on a phone, or the extension side panel) a
 * label on the left or right was cut at the chart edge. `computePieLayout`
 * checks every label against the chart box and either shrinks the pie until
 * all labels fit or, when that would make the pie too small, drops the outside
 * labels and puts "name: pct%" in the legend, which is HTML and wraps.
 *
 * Pure TypeScript with no recharts or React import, so both chat renderers use
 * it: the web app's MUI chart (recharts 3) and this package's chart (recharts
 * 2). Everything that differs between them (measured width, label font, text
 * measurer) is an explicit input. The recharts numbers below are the same in
 * 2.15 and 3.x; the rendered tests read the drawn label positions, so a
 * recharts change that moves them fails a test.
 */
/** Recharts' default distance from the outer radius to a slice label (2.x and 3.x). */
declare const PIE_LABEL_OFFSET = 20;
/** Recharts' default PieChart margin on each side (2.x and 3.x). */
declare const PIE_CHART_MARGIN = 5;
/** Pie size in legend mode, relative to the plot area recharts leaves after the legend. */
declare const LEGEND_MODE_RADIUS = "80%";
/**
 * Smallest pie radius in legend mode. A long legend that wraps to many lines
 * would otherwise squeeze the pie to a few dozen px, so the chart grows taller
 * instead.
 */
declare const MIN_LEGEND_MODE_RADIUS = 60;
interface PieSlice {
    name: string;
    value: number;
}
declare function pieTotal(slices: PieSlice[]): number;
/** A slice's share of the total, computed and rounded as recharts' old labels did. */
declare function piePercentLabel(value: number, total: number): string;
declare function pieSliceLabel(slice: PieSlice, total: number): string;
/**
 * Height of recharts' default bottom legend: items flow left to right and
 * wrap when the next one does not fit the chart width, and an item wider than
 * the chart wraps inside itself onto several lines. `measureText` and
 * `lineHeight` must be the legend's own font: it inherits the chart box's.
 */
declare function estimateLegendHeight(width: number, items: string[], measureText: (text: string) => number, lineHeight: number): number;
interface PieLayoutInput {
    /** Measured chart width in px, or null before the first measurement. */
    width: number | null;
    height: number;
    slices: PieSlice[];
    showLegend: boolean;
    /** Width in px of a label as drawn. */
    measureText: (text: string) => number;
    /** Label font size in px; the legend text uses the same font. */
    fontSize?: number;
    /** Legend line height in px. Defaults to 1.5 times `fontSize`. */
    lineHeight?: number;
}
interface PieLayout {
    /** px when labels are drawn, a percentage of the plot area in legend mode. */
    outerRadius: number | string;
    showSliceLabels: boolean;
    /**
     * Chart height in px: the requested height, or taller in legend mode when
     * the legend would leave less than `MIN_LEGEND_MODE_RADIUS` for the pie.
     */
    height: number;
}
/**
 * The largest radius at which every slice label stays inside a
 * `width` x `plotHeight` box centred on the pie, or -1 when a label cannot fit
 * at any radius.
 */
declare function maxLabelledRadius(width: number, plotHeight: number, slices: PieSlice[], measureText: (text: string) => number, fontSize?: number): number;
declare function computePieLayout({ width, height, slices, showLegend, measureText, fontSize, lineHeight, }: PieLayoutInput): PieLayout;
/**
 * The share text for one legend entry in legend mode. Recharts (2.x and 3.x)
 * sorts or reorders legend items, so the share is read from the entry's own
 * slice (`entry.payload`, whose `value` is the slice value), not by position.
 */
declare function pieLegendShare(name: string, payload: unknown, total: number): string;
/**
 * A label width measurer: canvas text metrics with a 10% margin when a canvas
 * is available, otherwise a deliberately wide per-character estimate, so a
 * guess errs toward the legend.
 */
declare function createTextMeasurer(fontSize: number, fontFamily: string): (text: string) => number;

interface PieLabelLayoutOptions {
    /** False for non-pie charts: nothing is measured and `layout` is null. */
    enabled: boolean;
    /** The chart height the config asked for. */
    height: number;
    slices: PieSlice[];
    /** Whether the config shows the legend. */
    showLegend: boolean;
    /**
     * Label font size in rem when the renderer sets one on the chart (the web
     * app sets 0.875rem on `.recharts-wrapper`). Omitted: the chart box's own
     * computed font size, which recharts' text inherits.
     */
    labelFontSizeRem?: number;
}
interface PieLabelLayoutResult {
    /** Attach to the element that wraps `ResponsiveContainer`. */
    boxRef: React.RefObject<HTMLDivElement | null>;
    /** Pass to `ResponsiveContainer`'s `onResize`. */
    onResize: ((width: number) => void) | undefined;
    /** Null for non-pie charts. */
    layout: PieLayout | null;
    /** Whether outside slice labels are drawn. */
    showSliceLabels: boolean;
    /** Whether the legend renders: on in legend mode even when the config turned it off. */
    showPieLegend: boolean;
    /** Label text for the slice at `index` (recharts passes `index` to the label callback). */
    sliceLabel: (index: number | undefined) => string;
    /**
     * Legend text for an entry in legend mode, from recharts' legend `value`
     * (the slice name) and `entry.payload` (the slice).
     */
    legendShare: (name: string, payload: unknown) => string;
}
/**
 * Measures a pie chart's box and returns the label layout for it
 * (V4-BUG-011). Shared by the web app's chart and this package's chart so the
 * Chrome extension side panel and every package embed get the same fit.
 */
declare function usePieLabelLayout({ enabled, height, slices, showLegend, labelFontSizeRem, }: PieLabelLayoutOptions): PieLabelLayoutResult;

interface CodePreviewVisualizationProps {
    data: CodePreviewVisualizationData;
    config?: VisualizationConfig;
    isStreaming?: boolean;
}
declare function CodePreviewVisualization({ data }: CodePreviewVisualizationProps): react.JSX.Element;

interface FormVisualizationProps {
    data: FormVisualizationData;
    config?: VisualizationConfig;
    isStreaming?: boolean;
    onAction?: VisualizationActionHandler;
}
declare function FormVisualization({ data, config, isStreaming, onAction }: FormVisualizationProps): react.JSX.Element;

interface AuthPromptVisualizationProps {
    data: AuthPromptVisualizationData;
    config?: VisualizationConfig;
    isStreaming?: boolean;
    onAction?: VisualizationActionHandler;
}
/**
 * "Connect your account" card for an integration the assistant could not use.
 *
 * This is the PACKAGE-level renderer, and it is deliberately presentational:
 * running the OAuth flow needs the host's session, GraphQL client and popup
 * plumbing, none of which belong here (see the styled/ agnosticism rule). A
 * host that can connect passes `onAction`; the app's MUI override in
 * `web/components/assistants/chat/visualizations/` replaces this entirely.
 *
 * It exists because a registered *fallback* is what separates a degraded render
 * from a broken one. Every other visualization type had one; `auth_prompt` was
 * contributed only by the host's registration module, so when a production
 * build elided that module the card rendered as the literal text "Unknown
 * visualization type: auth_prompt" in users' threads (2026-08-02).
 *
 * Without `onAction` there is nothing a button could do, so none is drawn — a
 * dead Connect button reads as a broken feature rather than a missing one.
 */
declare function AuthPromptVisualization({ data, onAction, }: AuthPromptVisualizationProps): react.JSX.Element;

interface VisualizationEntry {
    component: React.ComponentType<{
        data: any;
        config?: VisualizationConfig;
        isStreaming?: boolean;
        onAction?: VisualizationActionHandler;
        medias?: MediaChunkData[];
    }>;
    schema?: ZodSchema;
}
/**
 * Register a visualization type. Built-in types are registered at module load.
 * Consumers can call this to add custom visualization types.
 */
declare function registerVisualization(type: string, entry: VisualizationEntry): void;
/**
 * Look up a registered visualization by type string.
 */
declare function getVisualization(type: string): VisualizationEntry | undefined;
/**
 * Return all registered visualization type strings.
 */
declare function getRegisteredTypes(): string[];

interface ArtifactInlineCardProps {
    artifact: ArtifactChunkData;
    isStreaming?: boolean;
    onOpen?: (artifact: ArtifactChunkData) => void;
}
/**
 * Unstyled primitive inline card. The app layer (`web/`) registers a
 * MUI-skinned version via `registerArtifact`; this primitive is the fallback
 * shipped with the chat-ui package so headless / embedded consumers still
 * render something when a tool emits an artifact.
 */
declare function ArtifactInlineCard({ artifact, isStreaming, onOpen, }: ArtifactInlineCardProps): react.JSX.Element;

interface ArtifactListProps {
    artifacts: ArtifactChunkData[];
    isStreaming?: boolean;
    onOpen?: (artifact: ArtifactChunkData) => void;
}
/**
 * Renders one inline card per artifact using the registered renderer when
 * available; falls back to the unstyled `ArtifactInlineCard` otherwise.
 */
declare function ArtifactList({ artifacts, isStreaming, onOpen, }: ArtifactListProps): react.JSX.Element | null;

/**
 * Shape of a registered artifact type.
 *
 * Artifacts have a dual UI:
 *  - `InlineCard` is rendered inside the message body (compact, clickable).
 *  - `Viewer` is rendered inside the side-panel drawer (full preview).
 *
 * The app layer (`web/`) supplies MUI-skinned implementations; the unstyled
 * primitive `ArtifactInlineCard` is used as a fallback for headless consumers
 * (e.g. the embedded widget) that do not register MUI artifacts.
 */
interface ArtifactEntry {
    type: string;
    label: string;
    icon?: ComponentType<{
        className?: string;
    }>;
    InlineCard: ComponentType<{
        artifact: ArtifactChunkData;
        isStreaming?: boolean;
        onOpen?: (artifact: ArtifactChunkData) => void;
    }>;
    Viewer?: ComponentType<{
        artifact: ArtifactChunkData;
    }>;
    /** Optional description shown when no entry is registered for this type. */
    fallback?: ReactNode;
}
declare function registerArtifact(type: string, entry: ArtifactEntry): void;
declare function getArtifact(type: string): ArtifactEntry | undefined;
declare function getRegisteredArtifactTypes(): string[];

interface EventContentProps {
    event: Event;
    className?: string;
    /** Active state — drives the trailing caret on tool calls. */
    isRunning?: boolean;
    /**
     * Slowest duration in the surrounding timeline. Used to scale this row's
     * trailing micro-bar so the panel reads as a proportional trace.
     */
    maxDurationSeconds?: number;
}
/**
 * Refreshed event content.
 *
 * - Thinking / planning render as prose at 78% ink with relaxed leading;
 *   active rows bump to weight 500 so the eye lands on live content.
 * - Tool calls render as an inline monospace tag. The redundant inner dot
 *   is gone (the rail badge already conveys state at the same y); a soft
 *   caret blinks at the trailing edge while running.
 * - Completed rows get a right-aligned duration with a proportional micro-
 *   bar — the panel reads as a tiny trace.
 * - Observations use a quiet tinted background, no side-stripe.
 */
declare function EventContent({ event, className, isRunning, maxDurationSeconds, }: EventContentProps): react.JSX.Element | null;

/**
 * Convert StreamingChunk to Event format
 */
declare function convertChunkToEvent(chunk: StreamingChunk, index: number): Event | null;
/**
 * Convert timeline items (from metadata) to Events.
 *
 * Computes pairwise `durationSeconds` from `item.timestamp` so completed
 * timelines can show per-step trace bars. Falls back to undefined when
 * timestamps are missing (e.g. tail events without a successor).
 *
 * @deprecated Never called. It was the only producer of `durationSeconds`, and
 * `ReasoningPanel` built its events with `convertChunkToEvent` instead — which
 * is why that panel's duration trail never drew. Per-step timing now travels on
 * `StreamingChunk.startedAt` / `endedAt`; see `reasoning/build-steps.ts`.
 */
declare function convertTimelineToEvents(timeline: Array<Record<string, unknown>>): Event[];
interface EventTimelineProps {
    events: Event[];
    isStreaming?: boolean;
    className?: string;
}
/**
 * Unified event timeline component
 * Displays thinking, tool execution, and observation events
 */
declare function EventTimeline({ events, className }: EventTimelineProps): react.JSX.Element | null;

interface PlanTimelineProps {
    plan: PlanData;
    streamingChunks?: StreamingChunk[];
    className?: string;
}
/**
 * Minimal timeline for Plan & Execute mode.
 * Matches in-house style: simple "Plan:" header + inline text rows.
 */
declare function PlanTimeline({ plan, streamingChunks, className, }: PlanTimelineProps): react.JSX.Element;

type TimelineItemKind = "thinking" | "planning" | "tool" | "observation" | "subagent";
interface TimelineItemData {
    id: string;
    status: EventStatus;
    content: ReactNode;
    /**
     * When true, the parent Timeline does not apply the running-state
     * gradient wash to this row's content cell. Use for rows that own a
     * nested timeline (e.g. subagents) — the wash bleeds behind the entire
     * expanded body and reads as a card around the group.
     */
    bare?: boolean;
    /**
     * Semantic kind of this row. Drives adjacency-aware vertical spacing
     * (consecutive thoughts pack tighter; tool/subagent boundaries breathe
     * wider) and the StatusBadge marker variant (subagent gets a ring).
     */
    kind?: TimelineItemKind;
}
interface TimelineProps {
    items: TimelineItemData[];
    badgeSize?: number;
    className?: string;
}
/**
 * Vertical timeline — refreshed look.
 *
 * One unbroken hairline rail down the badge column with rail-anchored ink
 * markers. The active segment carries a soft downward-flowing gradient
 * slice; running rows get a left-anchored gradient wash on the content
 * side. Spacing varies by adjacency so the panel reads like prose, not a
 * uniform list.
 */
declare function Timeline({ items, badgeSize, className }: TimelineProps): react.JSX.Element | null;
interface TimelineItemProps {
    status: EventStatus;
    isLast?: boolean;
    badgeSize?: number;
    children: ReactNode;
    className?: string;
}
/**
 * Single timeline item (alternative API). Matches the refreshed look of
 * the parent `Timeline`: hairline rail, ink-dot markers, no card chrome.
 */
declare function TimelineItem({ status, isLast, badgeSize, children, className, }: TimelineItemProps): react.JSX.Element;

interface StatusBadgeProps {
    status: EventStatus;
    size?: number;
    className?: string;
    /**
     * Semantic kind of the row this badge marks. Each kind has a distinct
     * marker geometry so the rail itself encodes event type at a glance —
     * dot for thoughts (soft/prose), diamond for tool calls (geometric/
     * action), ring for subagents (a dispatched thread). Shape, not just
     * color, carries the categorical distinction.
     */
    kind?: TimelineItemKind;
}
/**
 * Rail-anchored state marker.
 *
 * Shape carries state alongside color: running markers are visibly larger
 * with a strong breathing halo, so a neutral activity color still reads
 * as "in progress." Color comes from `--chat-activity` with a fallback to
 * `--chat-primary`; callers whose primary is neutral can override the
 * activity accent independently via `BrandingData.activityAccentColor`.
 */
declare function StatusBadge({ status, size, className, kind }: StatusBadgeProps): react.JSX.Element;

interface TimelineRowProps {
    /** Primary label — subtask description, agent name, or humanized handle. */
    label: string;
    /** Secondary text — task summary, self-description, or error message. */
    description?: string;
    /** Duration in seconds. Rendered right-aligned with tabular numerals. */
    durationSeconds?: number;
    /** Apply failed-state coloring to label/description. */
    isFailed?: boolean;
    /** Auto-expand the row when first rendered (e.g. when running). */
    defaultExpanded?: boolean;
    /** Nested events rendered in an indented body when expanded. */
    nestedEvents?: Event[];
    /** When true, the chevron is suppressed (used for non-expandable rows). */
    hideChevron?: boolean;
}
/**
 * Shared row content used by every reasoning-panel timeline:
 * plan subtasks, multi-agent subagents, and sub-assistant dispatches.
 *
 * The leading status marker and rail are provided by the parent
 * `Timeline`; this component only owns the label/description/duration row
 * and the nested timeline that expands beneath it.
 *
 * Refreshed look: the lucide chevron is replaced by a typographic caret
 * that rotates on expand; the duration is rendered as a tabular-num pill
 * with quiet weight so it reads as data, not chrome.
 */
declare function TimelineRow({ label, description, durationSeconds, isFailed, defaultExpanded, nestedEvents, hideChevron, }: TimelineRowProps): react.JSX.Element;

/** Common request envelope; each adapter owns its target, payload and revision. */
interface InteractionActionRequest<Action extends string, Payload, Revision = number> {
    action: Action;
    payload: Payload;
    expectedRevision: Revision;
    idempotencyKey: string;
}
interface InteractionActionOutcome {
    accepted: boolean;
    reason?: string;
    /** Transport loss / gateway failure: acceptance is unknown, not rejected. */
    uncertain?: boolean;
}

declare const interactionSchema: z.ZodObject<{
    id: z.ZodString;
    threadId: z.ZodString;
    component: z.ZodString;
    version: z.ZodNumber;
    revision: z.ZodNumber;
    selectionLimit: z.ZodNumber;
    title: z.ZodString;
    data: z.ZodObject<{
        items: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            description: z.ZodOptional<z.ZodString>;
            url: z.ZodOptional<z.ZodString>;
            image_url: z.ZodOptional<z.ZodString>;
            price: z.ZodOptional<z.ZodString>;
            details: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
            latitude: z.ZodOptional<z.ZodNumber>;
            longitude: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    state: z.ZodObject<{
        selectedIds: z.ZodArray<z.ZodString>;
        comparing: z.ZodBoolean;
    }, z.core.$strip>;
}, z.core.$strip>;
type InteractionSurface = z.infer<typeof interactionSchema>;
type InteractionRequest = InteractionActionRequest<"select" | "compare", {
    ids: string[];
} | Record<string, never>>;
interface InteractionTransport {
    load(id: string, signal: AbortSignal): Promise<InteractionSurface>;
    act(id: string, request: InteractionRequest, signal: AbortSignal): Promise<InteractionSurface>;
}
declare class InteractionFailure extends Error {
    status: number;
    surface?: InteractionSurface | undefined;
    constructor(message: string, status: number, surface?: InteractionSurface | undefined);
}
declare function InteractionProvider({ threadId, transport, children, }: {
    threadId: string;
    transport: InteractionTransport;
    children: ReactNode;
}): react.JSX.Element;

type Request = InteractionActionRequest<string, unknown, unknown>;
type State = {
    busy: boolean;
    accepted: boolean;
    uncertain: boolean;
    reason?: string;
};
/** One target's acceptance lifecycle, shared by the continuation adapters. */
declare class ActionSubmission<R extends Request> {
    private state;
    private pending?;
    private listeners;
    getSnapshot: () => State;
    subscribe: (listener: () => void) => () => void;
    private update;
    submit(draft: Omit<R, "idempotencyKey">, dispatch: (request: R) => Promise<InteractionActionOutcome>): Promise<InteractionActionOutcome>;
}

interface PanelContext {
    activeId: string | null;
    activeResourceId: string | null;
    /** The narrow inline card's collapsed state; the layout owns it so every frame and entry path agrees. */
    activeCollapsed: boolean;
    setActiveCollapsed(collapsed: boolean): void;
    open(id: string, resourceId?: string, opts?: {
        collapsed?: boolean;
    }): void;
    focus(): void;
    close(): void;
    /** Focus entered the active panel from `origin`: where closing it returns, when the opener is gone. */
    noteEntry(origin: EventTarget | null): void;
    container: HTMLDivElement | null;
}
declare const useWorkPanel: () => PanelContext | null;
/** The rendered document title, so embedded content can avoid repeating it safely. */
declare const useWorkPanelTitle: () => string | null;
/** Domain actions stay with their state owner, but remain visible while scrolling. */
declare function WorkPanelActions({ children }: {
    children: ReactNode;
}): react.JSX.Element;
/** A stable conversation column and a resizable result column; no transcript remount. */
declare function WorkPanelLayout({ children }: {
    children: ReactNode;
}): react.JSX.Element;
/**
 * Portals preserve the caller's providers, including interaction/auth state.
 * In the narrow tier the panel renders inline at its own mount position; the
 * content lives in a stable host element that moves between frames, so a tier
 * flip or the open-full modal never remounts it.
 */
declare function WorkPanel({ id, title, inlineSummary, children, onClose, footer, contentRef, onContentScroll, label, icon, keepMounted, }: {
    id: string;
    title: string;
    /** Collapsed-card title in the narrow tier; defaults to `title`. */
    inlineSummary?: string;
    children: ReactNode;
    onClose?: () => void;
    /** Persistent actions outside the scrolling result body. */
    footer?: ReactNode;
    contentRef?: Ref<HTMLDivElement>;
    onContentScroll?: UIEventHandler<HTMLDivElement>;
    label?: string;
    /** Resource identity shared by side, inline and full-screen toolbars. */
    icon?: ReactNode;
    /** Retain an editor's local draft after its first open, scoped to this work item. */
    keepMounted?: boolean;
}): react.JSX.Element | null;

/** Shared identity and navigation for a result, a question or an editable draft. */
declare function WorkItemHeader({ title, label, summary, expanded, onOpen, actionLabel, titleId, headingLevel: Heading, status, }: {
    title: string;
    label: string;
    summary?: ReactNode;
    expanded?: boolean;
    onOpen?: () => void;
    actionLabel?: string;
    titleId?: string;
    headingLevel?: "h3" | "h5";
    status?: ReactNode;
}): react.JSX.Element;

/** Legacy forms succeed only when their host explicitly acknowledges delivery. */
declare function submitVisualizationAction(handler: ((event: VisualizationActionEvent) => unknown) | undefined, event: VisualizationActionEvent): Promise<void>;

/**
 * Stable chronological slots; receiving a tool never relocates prior speech.
 *
 * The run is drawn as a rail: speech, reasoning and work in order, with work
 * that ran concurrently forked into lanes. The one live slot carries the
 * activity accent, so the eye lands on where execution is now. On completion
 * the rail folds behind the header and the final answer stands alone.
 */
declare function TranscriptFlow({ transcript, chunks, isStreaming, renderText, executionTime, streamStartedAt, activityMark, activityLabels, waitingMark, }: {
    transcript: AgentTranscript;
    chunks?: StreamingChunk[];
    isStreaming?: boolean;
    executionTime?: number;
    streamStartedAt?: number;
    renderText: (text: string, streaming?: boolean) => ReactNode;
    /** Host mark for the header; the package's unbranded mark otherwise. */
    activityMark?: ActivityMarkRenderer;
    /** Overrides for any header or lane string. */
    activityLabels?: Partial<ActivityLabels>;
    /** A host's static waiting mark; stands in for `activityMark` while the
     *  run works or waits, so hosts that only set `waitingMark` keep their mark. */
    waitingMark?: ReactNode;
}): react.JSX.Element;

export { ActionSubmission, ActivityMeter, AgentMark, type ApprovalButtonSlotProps, type ApprovalChatInputSlotProps, ArtifactChunkData, type ArtifactEntry, ArtifactInlineCard, type ArtifactInlineCardProps, ArtifactList, type ArtifactListProps, Attachment, AuthPromptVisualization, type AuthPromptVisualizationProps, CardVisualization, type CardVisualizationProps, ChartVisualization, type ChartVisualizationProps, ChatHeader, type ChatHeaderAction, type ChatHeaderProps, Chevron, CitationSources, type CitationSourcesProps, ClarificationData, ClarificationPanel, type ClarificationPanelProps, CodePreviewVisualization, type CodePreviewVisualizationProps, ComposerToolbar, DispatchMark, Event, EventContent, EventStatus, EventTimeline, type EventTimelineProps, FormVisualization, type FormVisualizationProps, INTERNAL_TOOLS, InlineCitation, type InlineCitationProps, type InteractionActionOutcome, type InteractionActionRequest, InteractionFailure, InteractionProvider, type InteractionRequest, type InteractionSurface, type InteractionTransport, KpiMetric, KpiVisualization, KpiVisualizationData, type KpiVisualizationProps, LEGEND_MODE_RADIUS, LoadingDots, type LoadingDotsProps, MIN_LEGEND_MODE_RADIUS, MediaChunkData, MessageAttachments, type MessageAttachmentsProps, PIE_CHART_MARGIN, PIE_LABEL_OFFSET, type PieLabelLayoutOptions, type PieLabelLayoutResult, type PieLayout, type PieLayoutInput, type PieSlice, PlanData, PlanTimeline, type PlanTimelineProps, ReasoningPanel, type ReasoningPanelProps, ReasoningStream, type ReasoningStreamProps, type RunOutcome, type RunStep, type RunStepStatus, type RunStepTool, type RunStepToolKind, SourceDetailModal, type SourceDetailModalProps, SourceReference, StatusBadge, StepBlock, type StepBlockProps, StepMark, StreamingChunk, SubagentBody, SubagentChunkData, SubagentGroup, type SubagentGroupProps, SubagentPanel, type SubagentPanelProps, THREAD_LAYOUT, TableVisualization, type TableVisualizationProps, ThinkingIndicator, type ThinkingIndicatorProps, ThreadLayoutProvider, type ThreadLayoutProviderProps, type ThreadLayoutTier, type ThreadLayoutValue, TimeMarker, type TimeMarkerProps, Timeline, TimelineItem, type TimelineItemData, type TimelineItemProps, type TimelineProps, TimelineRow, type TimelineRowProps, ToolApprovalPanel, type ToolApprovalPanelProps, type ToolApprovalSlots, ToolChip, TranscriptFlow, VisualizationActionEvent, VisualizationActionHandler, VisualizationChunkData, VisualizationConfig, type VisualizationEntry, VisualizationRenderer, type VisualizationRendererProps, WorkItemHeader, WorkPanel, WorkPanelActions, WorkPanelLayout, WriteMark, authPromptVisualizationSchema, buildRunSteps, cardVisualizationSchema, chartVisualizationSchema, classifyTier, codePreviewVisualizationSchema, computePieLayout, convertChunkToEvent, convertTimelineToEvents, createTextMeasurer, decodeFrame, deriveTier, durationSeconds, estimateLegendHeight, formVisualizationSchema, getArtifact, getRegisteredArtifactTypes, getRegisteredTypes, getVisualization, humanizeHandle, humanizeToolName, initials, interactionSchema, isInternalTool, kpi, kpiVisualizationSchema, maxLabelledRadius, pieLegendShare, piePercentLabel, pieSliceLabel, pieTotal, registerArtifact, registerVisualization, stepsWallClockSeconds, submitVisualizationAction, tableVisualizationSchema, usePieLabelLayout, useThreadLayout, useWorkPanel, useWorkPanelTitle };
