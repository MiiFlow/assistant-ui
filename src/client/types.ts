/**
 * Types for the Miiflow chat client (transport layer).
 */

import type { ChatMessage } from "../types/message";
import type { BrandingData } from "../types/branding";

// ============================================================================
// Configuration
// ============================================================================

export interface MiiflowChatConfig {
  /** Public API key for authentication */
  publicKey: string;
  /** Assistant ID to connect to */
  assistantId: string;
  /** Optional user ID for identity */
  userId?: string;
  /** Optional user display name */
  userName?: string;
  /** Optional user email */
  userEmail?: string;
  /** Optional user metadata (JSON string) */
  userMetadata?: string;
  /**
   * The exact JSON string your server signed, sent verbatim as
   * `X-Embed-User-Data`.
   *
   * It must be byte-identical to what was HMAC'd — the signature covers these
   * bytes, so re-serializing here (even to equivalent JSON) invalidates it.
   * That is why this is a string you supply rather than something the SDK
   * assembles from `userId`/`userName`/`userEmail`: those are convenience
   * fields for unsigned sessions, and no client-side serializer can be relied
   * on to reproduce your server's output byte for byte.
   *
   * Shape is up to you; the backend reads `user_id` (the identity the session
   * is keyed on) and optionally `name`/`email`, and keeps the rest as
   * session metadata.
   *
   * Send with `hmac` and `timestamp` — all three travel together or the
   * backend treats the session as anonymous.
   */
  userData?: string;
  /** Hex HMAC-SHA256 of `` `${userData}|${timestamp}` `` keyed by your embed private key. Server-side only. */
  hmac?: string;
  /** Unix seconds, as a string. Must be within 5 minutes of server time. */
  timestamp?: string;
  /** Override base URL (auto-detected from bundleUrl otherwise) */
  baseUrl?: string;
  /** Bundle URL used for dev detection (internal, set by script embed) */
  bundleUrl?: string;
  /** Response timeout in milliseconds (default: 60000) */
  responseTimeout?: number;
  /** WebSocket URL for bidirectional events (tool invocations). Auto-derived from baseUrl if not set. */
  webSocketUrl?: string;
  /** Fallback for tool invocations not handled locally (multi-widget routing) */
  onToolInvocationFallback?: (invocation: ToolInvocationRequest) => Promise<boolean>;
  /** Callback fired when a user message is created (for widget event emission) */
  onUserMessageCreated?: (message: { id: string; content: string }) => void;
  /** Callback fired when an assistant message stream completes (for widget event emission) */
  onAssistantMessageComplete?: (message: { id: string; content: string }) => void;
  /**
   * Branding to render before the session initializes, so the chat shell paints
   * instantly without waiting on the network. Server branding from init()
   * overrides this once it arrives. SSR-safe (a deterministic prop), unlike the
   * cached branding the hook also applies post-mount for returning visitors.
   */
  initialBranding?: BrandingData;
  /**
   * Client tools to register as part of the init round-trip instead of via a
   * separate registerTools() call. Use when the tool set is known at mount;
   * dynamic tools can still be added later with registerTools().
   */
  tools?: ClientToolDefinition[];
  /** Opt in only when the host mounts the native interaction renderer and an
   * authenticated InteractionProvider. Omitted by legacy/read-only widgets. */
  nativeInteractions?: boolean;
  /** Opt in only when the host renders next-message links (for example using
   * the styled Message component). Headless/custom renderers default off. */
  nextMessageLinks?: boolean;
}

// ============================================================================
// Session
// ============================================================================

export interface EmbedSessionBranding {
  show_header?: boolean;
  custom_name?: string;
  welcome_message?: string;
  chatbox_placeholder?: string;
  background_bubble_color?: string;
  header_background_color?: string;
  message_font_size?: number;
  rotating_placeholders?: string[];
  preset_questions?: string[];
  assistant_avatar?: string;
  chatbot_logo?: string;
}

export interface EmbedSessionConfig {
  assistant_id: string;
  assistant_name: string;
  assistant_description: string;
  thread_id: string;
  branding?: EmbedSessionBranding;
}

export interface EmbedSession {
  token: string;
  config: EmbedSessionConfig;
  session_id: string;
  /**
   * Names of client tools the backend registered during init (when tools were
   * folded into the init call). Transient — used to decide whether a fallback
   * register-tools call is needed; not persisted to the session cache.
   */
  registeredTools?: string[];
}

// ============================================================================
// Hook return type
// ============================================================================

export interface MiiflowChatResult {
  /** Chat messages in ChatMessage format (directly compatible with ChatProvider) */
  messages: ChatMessage[];
  /** Whether a response is currently streaming */
  isStreaming: boolean;
  /** ID of the message being streamed */
  streamingMessageId: string | null;
  /** Server setup status line ("Getting started…") for the pre-first-token
   *  window; null once real content streams or the turn ends */
  statusText: string | null;
  /** Send a message to the assistant, optionally with attachment IDs */
  sendMessage: (content: string, attachmentIds?: string[]) => Promise<void>;
  /** Upload a file and return its attachment ID */
  uploadFile: (file: File) => Promise<string>;
  /** Remove uploaded attachment metadata (call when user removes attachment before sending) */
  removeUploadedAttachment: (attachmentId: string) => void;

  /** Current session data */
  session: EmbedSession | null;
  /** Whether the session is still initializing */
  loading: boolean;
  /** Why the last init or send failed; null again once one succeeds. An
   *  unreachable or restarting backend is retried in the background, so this is not
   *  necessarily terminal. */
  error: string | null;

  /** Branding data from the session, mapped to BrandingData */
  branding: BrandingData | null;
  /** CSS custom properties derived from branding (spread onto container) */
  brandingCSSVars: React.CSSProperties;

  /** Start a new thread, returns the new thread ID */
  startNewThread: () => Promise<string>;

  /** Register a client-side tool */
  registerTool: (tool: ClientToolDefinition) => Promise<void>;
  /** Register multiple client-side tools */
  registerTools: (tools: ClientToolDefinition[]) => Promise<void>;

  /** Send a system event (invisible to chat, processed by assistant) */
  sendSystemEvent: (event: SystemEvent) => Promise<void>;
  /** Append hidden page context to the thread (not rendered, no auto-reply) */
  sendPageContext: (context: PageContext) => Promise<void>;
  /** Execute a client tool invocation (called when backend invokes a registered tool). Returns true if handled. */
  handleToolInvocation: (invocation: ToolInvocationRequest) => Promise<boolean>;
  /** Update the session externally (e.g. after token refresh) */
  updateSession: (session: EmbedSession) => void;

  /** Stop the current streaming response (aborts fetch, preserves partial content) */
  stopStreaming: () => void;
}

// ============================================================================
// Tool Registration
// ============================================================================

export interface JSONSchemaProperty {
  type:
    | "string"
    | "number"
    | "integer"
    | "boolean"
    | "array"
    | "object"
    | "null";
  description?: string;
  enum?: Array<string | number | boolean>;
  items?: JSONSchemaProperty;
  properties?: Record<string, JSONSchemaProperty>;
  required?: string[];
  default?: unknown;
}

export interface JSONSchemaObject {
  type: "object";
  properties: Record<string, JSONSchemaProperty>;
  required?: string[];
  additionalProperties?: boolean | JSONSchemaProperty;
  description?: string;
}

export type ToolHandler = (params: Record<string, unknown>) => Promise<unknown>;

export interface ClientToolDefinition {
  /** Tool name (alphanumeric + underscore, must start with letter/underscore) */
  name: string;
  /** Description of what the tool does (shown to LLM) */
  description: string;
  /** JSON Schema defining the tool's parameters */
  parameters: JSONSchemaObject;
  /** Handler function to execute when LLM calls this tool */
  handler: ToolHandler;
}

export interface ToolInvocationRequest {
  invocation_id: string;
  tool_name: string;
  parameters: Record<string, unknown>;
}

export interface ToolExecutionResult {
  invocation_id: string;
  result?: unknown;
  error?: string;
}

// ============================================================================
// System Events
// ============================================================================

export interface SystemEvent {
  action: string;
  description: string;
  followUpInstruction: string;
  metadata?: Record<string, unknown>;
}

// ============================================================================
// Page Context
// ============================================================================

/**
 * Ambient page context injected into the conversation.
 *
 * Unlike a SystemEvent, page context does NOT trigger an assistant response —
 * it is stored as a hidden message in the thread so the model sees it on the
 * next turn. Use it to describe the current page, registered client tools,
 * relevant URLs, or any other context the assistant should be aware of.
 *
 * Append-only: each call adds a new entry. To avoid duplicates across
 * re-renders, call from a `useEffect` with stable dependencies.
 */
export interface PageContext {
  /** Short tag, e.g. "page_navigated" or "tools_registered". */
  action: string;
  /** Full text the model should see (tool usage hints, URLs, excerpts, etc). */
  content: string;
  /** Optional free-form metadata (url, pageId, toolNames, etc). */
  metadata?: Record<string, unknown>;
}

// ============================================================================
// Widget Events
// ============================================================================

export type WidgetEventType =
  | "widget_ready"
  | "widget_opened"
  | "widget_closed"
  | "widget_reconnected"
  | "session_start"
  | "session_end"
  | "thread_started"
  | "new_message"
  | "message_sent"
  | "message_received"
  | "error"
  | "load_failed"
  | "assistant_response_timeout";

export type WidgetEventPayload = Record<string, unknown> | undefined;

export type WidgetEventCallback = (
  type: WidgetEventType,
  payload?: WidgetEventPayload
) => void;
