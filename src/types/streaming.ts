/**
 * Types for streaming message handling.
 */

export interface StreamingState {
  isStreaming: boolean;
  streamingMessageId: string | null;
  streamedContent: string;
}

export interface StreamChunk {
  type: "content" | "reasoning" | "tool_call" | "done" | "error";
  content?: string;
  messageId?: string;
  error?: string;
}

export interface StreamingOptions {
  onChunk?: (chunk: StreamChunk) => void;
  onComplete?: (finalContent: string) => void;
  onError?: (error: Error) => void;
}

// ============================================================================
// Advanced Streaming Types (for ReAct and Plan & Execute modes)
// ============================================================================

/**
 * Extended chunk types for agentic streaming.
 *
 * `subtask` / `progress` / structured `planning` chunks are retained for
 * historical messages persisted before the unified-ReAct migration. New
 * streams emit `planning` only as plain text (enter_plan_mode / exit_plan_mode)
 * and route sub-agent work through the `subagent` chunk type.
 */
export type ChunkType =
  | "content" // Regular content
  | "thinking" // ReAct reasoning
  | "tool" // Tool planned/executing
  | "observation" // Tool result
  | "answer" // Final answer
  | "planning" // enter_plan_mode / exit_plan_mode chunk (historical: structured plan)
  | "subtask" // Subtask execution (historical Plan & Execute)
  | "progress" // Progress update
  // Clarification request
  | "clarification_needed" // Agent needs user input to continue
  // Tool approval request
  | "tool_approval_needed" // Tool requires user approval before execution
  // Visualization
  | "visualization" // Rich visualization (chart, table, card, etc.)
  // Media (inline image/video/audio)
  | "media" // Inline media from image generation tools
  // Artifact (downloadable PDF / HTML produced by a tool)
  | "artifact" // Persisted artifact with side-panel viewer
  // Sub-assistant rendering (nested SubagentPanel)
  | "subagent" // Nested subagent execution (dispatch_assistant tool)
  // Suggested action (inline recommendation card)
  | "suggested_action_created"; // Agent recommended an action

/**
 * Subtask data structure for Plan & Execute mode
 */
export interface SubTaskData {
  id: number;
  description: string;
  required_tools?: string[];
  dependencies?: number[];
  status: "pending" | "running" | "completed" | "failed";
  result?: string;
  error?: string;
  execution_time?: number;
}

/**
 * Plan data structure for Plan & Execute mode
 */
export interface PlanData {
  subtasks: SubTaskData[];
  goal: string;
  reasoning: string;
  total_subtasks: number;
  completed_subtasks: number;
  failed_subtasks: number;
  progress_percentage: number;
}

/**
 * Progress data for streaming updates
 */
export interface ProgressData {
  completed: number;
  failed?: number;
  total: number;
  percentage: number;
  waveNumber?: number;
}

// ============================================================================
// Sub-Assistant Chunk Type (nested rendering)
// ============================================================================

export interface SubagentChunkData {
  subagentId: string;
  subagentType: string;
  prompt?: string;
  status: "running" | "completed" | "failed";
  result?: string;
  durationMs?: number;
  nestedChunks: StreamingChunk[];
  /**
   * The parent ReAct step this dispatch was launched from.
   *
   * `dispatch_assistant` is parallelizable, so one step can gather several
   * children. Specialists sharing this value genuinely ran concurrently and are
   * rendered as one group; different values ran at different times and stay
   * separate steps. Undefined on runs that predate the field — those never
   * group, which is the safe direction: showing two sequential dispatches as
   * concurrent would be a claim the data does not support.
   */
  dispatchStep?: number;
  /**
   * The sub-agent was handed the turn and answered the user directly, so its
   * reply is the message body rather than this panel's `result` (which stays
   * empty). The panel still shows the sub-agent's tool work; consumers use
   * this to attribute the answer instead of rendering a duplicate result.
   */
  transferred?: boolean;
}

export interface ClarificationQuestion {
  question: string;
  options: string[];
  /** When true the user may pick several options (checkboxes). */
  multiSelect?: boolean;
  /**
   * Stable slug identifying the question's subject (e.g. "daily_budget"). Set by
   * the agent; carried through so the answer is mapped back to it structurally —
   * no parsing of formatted answer text.
   */
  key?: string;
  /**
   * When true the panel renders an inline "Other" choice with a text input so
   * the user can type a custom value INSTEAD of picking an option. The typed
   * value is submitted together with the other answers in one response — no
   * extra "what would you like?" round trip.
   */
  allowFreeText?: boolean;
  /** Wire-format aliases: the server emits snake_case question dicts verbatim.
   * The panel resolves either casing — keep both for pass-through safety. */
  multi_select?: boolean;
  allow_free_text?: boolean;
}

/**
 * A structured answer to one clarification question. Emitted by the panel and sent
 * in the answer message metadata so the server records the established fact by
 * (key, selected) deterministically instead of regex-parsing a "Q → A" string.
 */
export interface ClarificationAnswer {
  key?: string;
  question: string;
  selected: string[];
}

export interface ClarificationData {
  /** Multiple-choice questions to put to the user (current shape). */
  questions?: ClarificationQuestion[];
  context?: string;
  /** @deprecated legacy single-question text, kept for rendering old history. */
  question?: string;
  /** @deprecated legacy single-question options. */
  options?: string[];
  /** @deprecated legacy free-text flag, no longer emitted. */
  allowFreeText?: boolean;
  subtaskId?: number;
  subtaskDescription?: string;
  subagentName?: string;
  subagentRole?: string;
  // Tool call ID from the orchestrator for proper tool observation flow
  toolCallId?: string;
  /** Durable checkpoint interrupt id — echo back as `interrupt_id` metadata on the answer so the server can reject a stale panel. */
  interruptId?: string;
}

export interface ToolApprovalData {
  toolName: string;
  toolDescription: string;
  toolInputs: Record<string, unknown>;
  toolSchema?: Record<string, unknown>;
  toolCallId?: string;
  /** Durable checkpoint interrupt id — echo back as `interrupt_id` metadata on the answer so the server can reject a stale panel. */
  interruptId?: string;
  /** Human-readable tool identity surfaced in the approval eyebrow (e.g. "Yahoo Finance · Stock Basic Info"). Falls back to toolName when omitted. */
  toolLabel?: string;
  /**
   * Opaque, host-app-interpreted preview payload. chat-ui only transports this —
   * it never reads its shape. Used by host apps to render a specialized approval
   * surface (e.g. an ad-mutation before/after diff) in place of the generic card.
   */
  preview?: unknown;
}

// ============================================================================
// Visualization Types
// ============================================================================

export type VisualizationType =
  | "interaction"
  | "chart"
  | "table"
  | "card"
  | "kpi"
  | "code_preview"
  | "form"
  | "auth_prompt";

export type ChartDataType =
  | "line"
  | "bar"
  | "pie"
  | "area"
  | "scatter"
  | "composed";

export interface ChartSeries {
  name: string;
  data: Array<
    { x: string | number; y: number } | { name: string; value: number }
  >;
  color?: string;
}

export interface ChartAxis {
  label?: string;
  type?: "category" | "number" | "time";
  min?: number;
  max?: number;
}

export interface ChartVisualizationData {
  chartType: ChartDataType;
  series: ChartSeries[];
  xAxis?: ChartAxis;
  yAxis?: ChartAxis;
}

export type TableColumnType =
  | "string"
  | "number"
  | "currency"
  | "date"
  | "badge"
  | "link"
  | "boolean"
  | "progress"
  | "media";

export interface TableColumn {
  /** ISO source denomination; absent currency renders as a plain number. */
  currencyCode?: string;
  key: string;
  label: string;
  type?: TableColumnType;
  align?: "left" | "center" | "right";
  width?: string;
}

export interface TableVisualizationData {
  columns: TableColumn[];
  rows: Record<string, unknown>[];
}

export interface CardSection {
  title?: string;
  items?: Array<{ label: string; value: string | number }>;
  content?: string;
}

export interface CardAction {
  label: string;
  action: string;
  variant?: "primary" | "secondary" | "text";
}

export interface CardVisualizationData {
  subtitle?: string;
  imageUrl?: string;
  sections: CardSection[];
  actions?: CardAction[];
}

/** Which direction of change is favorable. Colors the change chip. */
export type KpiPolarity = "higher_is_better" | "lower_is_better" | "neutral";

/** A judgment that isn't a delta — below benchmark, zero conversions, fatigue. */
export type KpiStatus = "good" | "warning" | "bad";

export interface KpiBreakdownItem {
  label: string;
  value: string | number;
  /** Fraction of the whole, 0–1. Without it the item is listed but not drawn. */
  share?: number;
}

export interface KpiMeter {
  /** Fraction, 0–1: share of a total or progress to a target. */
  value: number;
  /** What the fraction is of, e.g. "of spend", "of $60k budget". */
  label?: string;
}

export interface KpiMetric {
  label: string;
  value: string | number;
  /** Suffix only ("%", "A", "users") — never a subtitle. */
  unit?: string;
  /** Signed delta ("+12%", "-5.94pp"). Its sign alone decides arrow direction. */
  change?: string | number;
  polarity?: KpiPolarity;
  /** Prior-period value, preformatted ("$319.92"). */
  previous?: string;
  /** Comparison window only ("vs prior week"). */
  changeLabel?: string;
  status?: KpiStatus;
  /** One line of context or caveat. */
  note?: string;
  breakdown?: KpiBreakdownItem[];
  meter?: KpiMeter;
  sparkline?: number[];
  // Bento layout only: marks the hero card. If unset, the first metric is hero.
  prominence?: "primary" | "secondary";
  /**
   * @deprecated Read only for payloads written before `polarity` existed:
   * models used it as good/bad, the renderer as direction. See resolveKpiTone.
   */
  trend?: "up" | "down" | "neutral";
  /** @deprecated Hex colors aren't theme-safe; ignored. Use `status`/`polarity`. */
  color?: string;
}

export interface KpiVisualizationData {
  metrics: KpiMetric[];
  layout?: "row" | "grid" | "bento";
}

export interface CodePreviewVisualizationData {
  code: string;
  language: string;
  lineNumbers?: boolean;
  highlightLines?: number[];
  startLine?: number;
}

export type FormFieldType =
  | "text"
  | "number"
  | "email"
  | "select"
  | "multiselect"
  | "checkbox"
  | "radio"
  | "textarea"
  | "date"
  | "datetime";

export interface FormField {
  name: string;
  type: FormFieldType;
  label: string;
  required?: boolean;
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
  defaultValue?: unknown;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    message?: string;
  };
}

export interface FormVisualizationData {
  fields: FormField[];
  submitAction?: string;
}

/**
 * An integration the assistant could not use because the viewer hasn't
 * authorized it. Either a first-party provider (`serviceProviderId`) or an
 * OAuth-protected MCP server (`mcpServerId`).
 *
 * The package renders this; it never performs the OAuth flow, which needs the
 * host app's session and mutations. Hosts wire the button through `onAction`.
 */
export interface AuthPromptVisualizationData {
  /** Opaque identity of this persisted connection request, issued by the server. */
  continuationId?: string;
  providerName: string;
  reason?: string;
  provider?: string;
  providerLogo?: string;
  serviceProviderId?: string;
  mcpServerId?: string;
  mcpServerName?: string;
  authMethods?: Array<{ id: string; name: string; authType: string }>;
  /** Routing hints a host may use to pick a connect flow for an MCP server. */
  mcpAuthType?: string;
  /** The card can only link out to Integrations (decided by the server). */
  linksOut?: boolean;
  mcpProviderKey?: string;
  /**
   * Why the prompt was shown. `"add"`: the user asked to connect, so the prompt
   * stands even if the provider already works. Absent or `"ensure"`: the
   * assistant needed the provider and it is not connected.
   */
  intent?: string;
  /** Whether the current user is able to complete the connect. */
  canConnect?: boolean;
  /** `"add"` only: ids of the connections that already worked when it was shown. */
  existingAccountIds?: string[];
}

export interface VisualizationConfig {
  height?: number;
  width?: string;
  colors?: string[];
  legend?: boolean;
  grid?: boolean;
  tooltip?: boolean;
  animate?: boolean;
  stacked?: boolean;
  sortable?: boolean;
  paginated?: boolean;
  pageSize?: number;
  filterable?: boolean;
  selectable?: boolean;
  collapsible?: boolean;
  initiallyCollapsed?: boolean;
  submitButtonText?: string;
  cancelButtonText?: string;
}

export interface VisualizationData {
  id: string;
  /** Built-in type or any custom type registered via `registerVisualization()`. */
  type: VisualizationType | (string & {});
  title?: string;
  description?: string;
  data:
    | ChartVisualizationData
    | TableVisualizationData
    | CardVisualizationData
    | KpiVisualizationData
    | CodePreviewVisualizationData
    | FormVisualizationData
    | AuthPromptVisualizationData
    | Record<string, unknown>;
  config?: VisualizationConfig;
}

export interface VisualizationChunkData extends VisualizationData {
  context?: {
    orchestratorType?: string;
    toolName?: string;
    subtaskId?: number;
    subagentName?: string;
  };
}

export interface MediaChunkData {
  posterUrl?: string;
  previewUrl?: string;
  id: string;
  url: string;
  mediaType: string; // "image", "video", "audio"
  altText?: string;
  fileAssetId?: string;
  /** The host's library creative holding these bytes, when the server names
   *  one (resolved at every read; absent once that creative is gone). */
  creativeId?: string;
  /** That creative is a draft the host keeps only if someone saves it. */
  creativeUnsaved?: boolean;
  /** That creative holds its own file, which the host's verbs start from. */
  creativeHasStoredMedia?: boolean;
  sourceUrl?: string;
  status?: "pending" | "ready" | "failed";
  errorMessage?: string;
  context?: {
    orchestratorType?: string;
    toolName?: string;
  };
}

/**
 * Artifact chunk — a tool-produced file (PDF, HTML, ...) persisted server-side.
 *
 * The backend emits the chunk twice per artifact: first with
 * `status: "pending"` (before rendering) so the frontend can show a skeleton
 * card, then again with `status: "ready"` (URL + size populated) or
 * `status: "failed"` (errorMessage populated). Consumers should key by `id`
 * and replace state on the second chunk.
 *
 * `url` is a stable proxy URL (`/assistant/artifacts/<id>/download/`) — the
 * backend re-signs on every request, so it does not expire mid-session. It is
 * `null` while status is pending/failed.
 */
export type ArtifactStatus = "pending" | "ready" | "failed";

export interface ArtifactChunkData {
  id: string;
  /** The id in the `[ARTIFACT:…]` marker the answer places this card with.
   *  Not `id`: the marker is minted before the artifact row exists. */
  markerId?: string;
  kind: "pdf" | "html" | string;
  title: string;
  description?: string;
  status?: ArtifactStatus;
  url: string | null;
  mimetype?: string;
  sizeBytes?: number;
  pageCount?: number;
  createdAt?: string;
  errorMessage?: string;
  context?: {
    orchestratorType?: string;
    toolName?: string;
  };
}

/**
 * Extended streaming chunk with full agentic support
 */
export interface StreamingChunk {
  /** Persisted work submitted by this tool call; its lifecycle outlives the turn. */
  backgroundTaskId?: string;
  /** Host-bound durable wait for this tool call; preserved across merged turns. */
  backgroundWaitId?: string;
  type: ChunkType;
  content: string;

  // Tool-related (ReAct)
  toolName?: string;
  /** Provider tool-call id — correlates this row with its observation frame
   *  when a turn runs several calls of the same tool in parallel. */
  toolCallId?: string;
  toolDescription?: string;
  /** What to call the step while it runs ("Searching the web for ..."). */
  toolActive?: string | null;
  /** What to call it once it succeeded. Absent when the server cannot vouch for it. */
  toolDone?: string | null;
  /** The agent's own bookkeeping: never drawn. */
  toolHidden?: boolean;
  toolArgs?: Record<string, unknown>;
  success?: boolean;
  status?: "planned" | "executing" | "completed";

  /**
   * Whether this tool changes the customer's account, as DECLARED server-side
   * (`writes` on the tool's schema, required and audit-gated). `undefined`
   * means the tool declared neither — render that as unknown, never as a read.
   *
   * The renderer must not re-derive this from the tool name: the name-shape
   * guess lives in `audit/checker.py` as a deliberate fallback whose default is
   * "assume write", and a second copy on the presentation side would drift and
   * mislabel a mutation as harmless in the one place a human is watching.
   */
  toolWrites?: boolean;
  /** A resolved approval decision; does not claim the tool executed. */
  approvalOutcome?: "approved" | "denied";

  /**
   * When this chunk's work began / ended, as epoch ms.
   *
   * Three producers fill these and they must agree on the unit: the live
   * reducers derive them from the SSE frame's `ts` (float seconds, ×1000),
   * falling back to arrival time on a server that predates that field; the
   * canonical replay maps the run trace's `started_at` / `completed_at`.
   *
   * `endedAt` stays undefined while the chunk is still open, which is what
   * makes a step render as running rather than as a zero-length one.
   */
  startedAt?: number;
  endedAt?: number;

  // Historical Plan & Execute fields (kept for replaying pre-migration messages)
  subtaskId?: number;
  sequence?: number;
  subtaskData?: SubTaskData;
  planData?: PlanData;
  progress?: ProgressData;

  // Orchestrator context (for nested execution)
  orchestrator?: "react" | "plan_execute";
  parentSubtaskId?: number;

  // Sub-assistant nested rendering
  subagentData?: SubagentChunkData;
  clarificationData?: ClarificationData;
  toolApprovalData?: ToolApprovalData;
  visualizationData?: VisualizationChunkData;
  mediaData?: MediaChunkData;
  artifactData?: ArtifactChunkData;
  toolUseId?: string;
}

/**
 * Streaming message with chunks and metadata
 */
export interface StreamingMessage {
  id?: string;
  textContent: string;
  previousMessageId?: string;
  chunks?: StreamingChunk[];

  // Plan execution metadata
  orchestratorType?: "react" | "plan_execute";
  executionPlan?: PlanData;

  // Follow-up actions
  suggestedActions?: FollowupAction[];

  // Sub-assistant tracking
  activeSubagents?: Map<string, SubagentChunkData>;

  // Pending clarification
  pendingClarification?: ClarificationData;

  // Pending tool approval
  pendingToolApproval?: ToolApprovalData;

  // Visualizations
  visualizations?: VisualizationChunkData[];

  // Media (images, video, audio)
  medias?: MediaChunkData[];

  // Downloadable artifacts (PDF, HTML, ...)
  artifacts?: ArtifactChunkData[];
}

/**
 * Follow-up action suggested by AI
 */
export interface FollowupAction {
  label: string;
  action: string;
  type:
    | "send_message"
    | "navigate"
    | "copy_text"
    | "compose_email"
    | "search_emails"
    | "open_modal"
    | "api_call";
  context: Record<string, unknown>;
}

// ============================================================================
// Event Timeline Types (for reasoning display)
// ============================================================================

export type EventStatus = "pending" | "running" | "completed" | "failed";

export type EventType =
  | "thinking"
  | "planning"
  | "tool"
  | "observation"
  | "subtask"
  | "subagent";

export interface BaseEvent {
  id: string;
  type: EventType;
  status: EventStatus;
  timestamp?: number;
  /**
   * Elapsed wall-clock duration for this event in seconds. Populated by
   * `convertTimelineToEvents` from pairwise timeline timestamps; left
   * undefined for live streaming chunks (no per-chunk arrival time is
   * carried through the stream).
   */
  durationSeconds?: number;
}

export interface ThinkingEvent extends BaseEvent {
  type: "thinking";
  content: string;
}

export interface PlanningEvent extends BaseEvent {
  type: "planning";
  content: string;
  isComplete?: boolean;
}

export interface ToolEvent extends BaseEvent {
  type: "tool";
  toolName: string;
  toolDescription?: string;
  input?: unknown;
}

export interface ObservationEvent extends BaseEvent {
  type: "observation";
  toolName: string;
  content: string;
  success?: boolean;
}

export interface SubtaskEvent extends BaseEvent {
  type: "subtask";
  title: string;
  description?: string;
  executionTime?: number;
  result?: string;
  error?: string;
  children?: Event[];
}

/**
 * Sub-assistant dispatch event. Rendered inline in the parent's reasoning
 * timeline at the position the dispatch was issued. Carries the full
 * SubagentChunkData so the renderer can show name, status, and the
 * streaming result without a separate lookup.
 */
export interface SubagentEvent extends BaseEvent {
  type: "subagent";
  subagentData: SubagentChunkData;
}

export type Event =
  | ThinkingEvent
  | PlanningEvent
  | ToolEvent
  | ObservationEvent
  | SubtaskEvent
  | SubagentEvent;

// ============================================================================
// Visualization Action Event (interaction callbacks)
// ============================================================================

export type VisualizationActionEvent =
  | { type: "form_submit"; action: string; data: Record<string, unknown> }
  | { type: "form_cancel"; action: string }
  | { type: "card_action"; action: string }
  /**
   * The viewer asked to connect an integration from an `auth_prompt`. The
   * package cannot run OAuth, so it reports intent and the host drives the
   * flow (`connectMcpServer` / `startOauthFlow`).
   */
  | {
      type: "auth_connect";
      providerName: string;
      mcpServerId?: string;
      serviceProviderId?: string;
    };

/** Host acknowledgement for interactive legacy visualizations. Void never means submitted. */
export type VisualizationActionHandler = (event: VisualizationActionEvent) => { accepted: boolean } | Promise<{ accepted: boolean }>;
