// Styled components - TailwindCSS defaults
export { AttachmentPreview, type AttachmentPreviewProps } from "./AttachmentPreview";
export { Avatar, type AvatarProps } from "./Avatar";
export { ChatContainer, type ChatContainerProps } from "./ChatContainer";
export { ComposerToolbar } from "./ComposerToolbar";
export type { FollowUpSuggestion } from "../composer/FollowUpSuggestionsPlugin";
export { LoadingDots, type LoadingDotsProps } from "./LoadingDots";
export { MarkdownContent, type MarkdownContentProps } from "./MarkdownContent";
export { Message, useMessage, type MessageProps } from "./Message";
export { MessageComposer, useComposer, type MessageComposerProps, type MessageComposerHandle, type MessageComposerQueue, type UploadedComposerAttachment, type UploadFileOptions } from "./MessageComposer";
export { QueuedMessages, type QueuedComposerMessage } from "./QueuedMessages";
export { MessageList, type MessageListProps } from "./MessageList";
export { StreamingText, type StreamingTextProps } from "./StreamingText";
export { SuggestedActions, type SuggestedActionsProps } from "./SuggestedActions";
export { TimeMarker, type TimeMarkerProps } from "./TimeMarker";
export { TypingIndicator, type TypingIndicatorProps } from "./TypingIndicator";
export { ThinkingIndicator, type ThinkingIndicatorProps } from "./ThinkingIndicator";

// New components for main app integration
export { ChatHeader, type ChatHeaderAction, type ChatHeaderProps } from "./ChatHeader";
export { MessageAttachments, type MessageAttachmentsProps } from "./MessageAttachments";
export {
	MediaLightbox,
	useMediaLightbox,
	type MediaItem,
	type MediaLightboxProps,
	type MediaActionContext,
	type MediaActionSurface,
	type MediaOrigin,
	type RenderMediaActions,
} from "./MediaLightbox";
export { ReasoningPanel, type ReasoningPanelProps } from "./ReasoningPanel";
export {
	ReasoningStream,
	type ReasoningStreamProps,
	StepBlock,
	type StepBlockProps,
	ToolChip,
	SubagentBody,
	SubagentGroup,
	type SubagentGroupProps,
	humanizeHandle,
	initials,
	ActivityMeter,
	Chevron,
	AgentMark,
	DispatchMark,
	StepMark,
	WriteMark,
	buildRunSteps,
	durationSeconds,
	isInternalTool,
	stepsWallClockSeconds,
	INTERNAL_TOOLS,
	humanizeToolName,
	type RunStep,
	type RunOutcome,
	type RunStepStatus,
	type RunStepTool,
	type RunStepToolKind,
} from "./reasoning";

// Action bar
export { MessageActionBar, type MessageActionBarProps } from "./MessageActionBar";

// Scroll-to-bottom button
export { ScrollToBottomButton, type ScrollToBottomButtonProps } from "./ScrollToBottomButton";

// Tool status indicator
export { ToolStatusIndicator, type ToolStatusIndicatorProps, type ToolStatus } from "./ToolStatusIndicator";

// Layout components
export { ChatLayout, type ChatLayoutProps } from "./ChatLayout";
export { WelcomeScreen, type WelcomeScreenProps, type WelcomeSuggestion } from "./WelcomeScreen";

// Container-driven thread layout
export {
	ThreadLayoutProvider,
	useThreadLayout,
	type ThreadLayoutProviderProps,
	type ThreadLayoutValue,
} from "../layout/ThreadLayoutProvider";
export { THREAD_LAYOUT, classifyTier, deriveTier, type ThreadLayoutTier } from "../layout/layout-tiers";

// Clarification panel
export { ClarificationPanel, type ClarificationPanelProps } from "./ClarificationPanel";

// Tool approval panel
export {
  ToolApprovalPanel,
  type ToolApprovalPanelProps,
  type ToolApprovalSlots,
  type ApprovalButtonSlotProps,
  type ApprovalChatInputSlotProps,
} from "./ToolApprovalPanel";

// Citation sources
export { CitationSources, type CitationSourcesProps, InlineCitation, type InlineCitationProps, SourceDetailModal, type SourceDetailModalProps } from "./CitationSources";

// Sub-assistant panel (nested rendering for sub-assistant runs)
export { SubagentPanel, type SubagentPanelProps } from "./subagent/SubagentPanel";

// Visualization components
export {
  VisualizationRenderer,
  type VisualizationRendererProps,
  ChartVisualization,
  type ChartVisualizationProps,
  TableVisualization,
  type TableVisualizationProps,
  CardVisualization,
  type CardVisualizationProps,
  KpiVisualization,
  type KpiVisualizationProps,
  kpi,
  // Pie label layout (shared with the web app's chart)
  computePieLayout,
  createTextMeasurer,
  estimateLegendHeight,
  maxLabelledRadius,
  pieLegendShare,
  piePercentLabel,
  pieSliceLabel,
  pieTotal,
  LEGEND_MODE_RADIUS,
  MIN_LEGEND_MODE_RADIUS,
  PIE_CHART_MARGIN,
  PIE_LABEL_OFFSET,
  type PieLayout,
  type PieLayoutInput,
  type PieSlice,
  usePieLabelLayout,
  type PieLabelLayoutOptions,
  type PieLabelLayoutResult,
  CodePreviewVisualization,
  type CodePreviewVisualizationProps,
  FormVisualization,
  type FormVisualizationProps,
  AuthPromptVisualization,
  type AuthPromptVisualizationProps,
  // Registry
  registerVisualization,
  getVisualization,
  getRegisteredTypes,
  type VisualizationEntry,
  // Schemas
  chartVisualizationSchema,
  tableVisualizationSchema,
  cardVisualizationSchema,
  kpiVisualizationSchema,
  codePreviewVisualizationSchema,
  formVisualizationSchema,
  authPromptVisualizationSchema,
} from "./visualizations";

// Artifact registry + unstyled inline card
export {
  ArtifactInlineCard,
  ArtifactList,
  registerArtifact,
  getArtifact,
  getRegisteredArtifactTypes,
  type ArtifactEntry,
  type ArtifactInlineCardProps,
  type ArtifactListProps,
} from "./artifacts";

// Timeline components
export { EventContent } from "./EventContent";
export { convertChunkToEvent, convertTimelineToEvents, EventTimeline, type EventTimelineProps } from "./EventTimeline";
export { PlanTimeline, type PlanTimelineProps } from "./PlanTimeline";
export { StatusBadge } from "./StatusBadge";
export { Timeline, TimelineItem, type TimelineItemData, type TimelineItemProps, type TimelineProps } from "./Timeline";
export { TimelineRow, type TimelineRowProps } from "./TimelineRow";

// Re-export context for convenience
export { ChatProvider, useChatContext, type ChatContextValue, type ChatProviderProps } from "../context";

// Re-export types for convenience
export type { Attachment, BrandingData, ChatMessage, MessageData, MessageError, Participant, ParticipantRole, SuggestedAction, SuggestedActionType } from "../types";

// Re-export advanced streaming types
export type {
	ChunkType,
	Event,
	// Event timeline types
	EventStatus,
	EventType,
	FollowupAction,
	ObservationEvent,
	PlanData,
	PlanningEvent,
	ProgressData,
	StreamingChunk,
	StreamingMessage,
	SubTaskData,
	SubtaskEvent,
	ThinkingEvent,
	ToolEvent,
	// Sub-assistant chunk type (nested execution)
	SubagentChunkData,
	ClarificationData,
	// Media types
	MediaChunkData,
	// Artifact types
	ArtifactChunkData,
	ArtifactStatus,
	// Visualization types
	VisualizationType,
	VisualizationChunkData,
	VisualizationConfig,
	VisualizationActionEvent,
	KpiMetric,
	KpiPolarity,
	KpiStatus,
	KpiBreakdownItem,
	KpiMeter,
	KpiVisualizationData,
	// Citation types
	SourceReference,
	SourceTypeConfig,
} from "../types";

export { InteractionProvider, InteractionFailure, interactionSchema } from "../interactions/runtime";
export type { InteractionSurface, InteractionRequest, InteractionTransport } from "../interactions/runtime";
export type { InteractionActionRequest, InteractionActionOutcome } from "../interactions/action-request";
export { ActionSubmission } from "../interactions/action-submission";
export { WorkPanel, WorkPanelActions, WorkPanelLayout, useWorkPanel, useWorkPanelTitle } from "../interactions/WorkPanel";
export { WorkItemHeader } from "../interactions/WorkItemHeader";

export { submitVisualizationAction } from "../interactions/submit-action";

export type { VisualizationActionHandler } from "../types/streaming";

export { TranscriptFlow } from "./TranscriptFlow";
export { ActivityFace, type FaceMood } from "./transcript/ActivityFace";
