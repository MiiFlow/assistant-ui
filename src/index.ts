// @miiflow/assistant-ui - Headless chat UI primitives with TailwindCSS styling

// Types
export type { FollowUpSuggestion } from "./composer/FollowUpSuggestionsPlugin";
export type {
  ParticipantRole,
  Participant,
  Attachment,
  MessageData,
  MessageError,
  SuggestedAction,
  SuggestedActionType,
  ChatMessage,
  ReasoningChunk,
  StreamingState,
  StreamChunk,
  StreamingOptions,
  BrandingData,
  SourceReference,
  SourceTypeConfig,
  ClarificationData,
  ClarificationQuestion,
  ClarificationAnswer,
} from "./types";

// Context & Provider
export {
  ChatProvider,
  ChatContext,
  useChatContext,
  type ChatProviderProps,
  type ChatContextValue,
} from "./context";

// Hooks
export {
  useAutoScroll,
  useScrollLock,
  useStreaming,
  useMessageComposer,
  useAttachments,
  useBrandingCSSVars,
} from "./hooks";

// Primitives (headless, unstyled)
export {
  // Message primitives
  Message as MessagePrimitive,
  MessageContent as MessageContentPrimitive,
  MessageTimestamp as MessageTimestampPrimitive,
  MessageContext,
  useMessage,
  // Message list
  MessageList as MessageListPrimitive,
  // Composer primitives
  MessageComposer as MessageComposerPrimitive,
  ComposerInput,
  ComposerSubmit,
  ComposerContext,
  useComposer,
  // Avatar
  Avatar as AvatarPrimitive,
  // Streaming
  StreamingText as StreamingTextPrimitive,
  // Suggested actions
  SuggestedActions as SuggestedActionsPrimitive,
  ActionButton,
  SuggestedActionsContext,
  useSuggestedActions,
  // Typing indicator
  TypingIndicator as TypingIndicatorPrimitive,
} from "./primitives";

// Styled components (TailwindCSS defaults)
export {
  ChatContainer,
  ChatLayout,
  MessageList,
  Message,
  MessageActionBar,
  MessageComposer,
  Avatar,
  TypingIndicator,
  SuggestedActions,
  StreamingText,
  MarkdownContent,
  AttachmentPreview,
  WelcomeScreen,
  ScrollToBottomButton,
  ToolStatusIndicator,
  MediaLightbox,
  useMediaLightbox,
  type MediaItem,
  type MediaLightboxProps,
  type MediaActionContext,
  type MediaActionSurface,
  type MediaOrigin,
  type RenderMediaActions,
} from "./styled";

// Utilities
export { cn } from "./utils/cn";
export { normalizeArtifact } from "./utils/artifacts";
export {
  withReferencedMedia,
  normalizeMedia,
  upsertMedia,
  toChatMediaProxyUrl,
  replaceMediaUrls,
} from "./utils/media";
export { formatMessageTime, formatRelativeTime } from "./utils/format-date";
export { getContrastTextColor } from "./utils/color-contrast";
export {
  parseContentWithInlineMarkers,
  stripInlineMarkers,
  type ContentPart,
} from "./utils/inline-markers";
export {
  ENTITY_HREF_SCHEME,
  EntityReference,
  EntityText,
  entityHref,
  parseEntityHref,
  type EntityReferenceInfo,
  type EntityResolution,
  type EntityResolver,
} from "./styled/markdown/entity-references";

// Design tokens
export { chatTokens, type ChatTokens } from "./styles/tokens";

export { readTranscript, updateTranscript } from "./types/transcript";
export type { AgentTranscript, TranscriptBlock } from "./types/transcript";
export { DEFAULT_ACTIVITY_LABELS } from "./styled/transcript/labels";
export type {
  ActivityLabels,
  ActivityMarkRenderer,
  ActivityDoing,
  ActivityWork,
  SpecialistMarkRenderer,
  SpecialistState,
  ActivityState,
} from "./styled/transcript/labels";

export {
  ToolActivityProvider,
  useToolActivity,
} from "./styled/transcript/ToolActivity";
export type {
  ToolActivity,
  ToolActivityResolver,
} from "./styled/transcript/ToolActivity";

export type { StreamingChunk } from "./types/streaming";

export {
  readBackgroundWait,
  isBackgroundWaitOpen,
} from "./utils/background-wait";
export type { BackgroundWait } from "./utils/background-wait";

export { compareTableValues } from "./utils/table-ordering";
export { tableBadgeTone, type TableBadgeTone } from "./utils/table-badge-tone";
export { parseTableDateOnly } from "./utils/table-date-only";
export { TableCellText } from "./styled/visualizations/TableCellText";
