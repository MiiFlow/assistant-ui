import { ReservedImage } from "./ReservedImage";
import { mediaGenerations } from "../utils/media-generation";
import { MediaGenerationCard } from "./MediaGenerationCard";
import { readBackgroundWait, isBackgroundWaitOpen } from "../utils/background-wait";
import { readTranscript } from "../types/transcript";
import { TranscriptFlow, formatRunDuration } from "./TranscriptFlow";
import { DEFAULT_ACTIVITY_LABELS, type ActivityLabels, type ActivityMarkRenderer, type SpecialistMarkRenderer } from "./transcript/labels";
import {
	forwardRef,
	memo,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import {
	MediaLightbox,
	MediaTileActions,
	PlayOverlay,
	YOUTUBE_ID_RE,
	toMediaItem,
	useMediaLightbox,
	tableMediaIds,
	type MediaItem,
} from "./MediaLightbox";
import { MessageContent as MessageContentPrimitive, Message as MessagePrimitive } from "../primitives";
import type {
	ChatMessage,
	ClarificationData,
	MediaChunkData,
	ParticipantRole,
	SourceReference,
	StreamingChunk,
	SuggestedAction,
	VisualizationChunkData,
} from "../types";
import { cn } from "../utils/cn";
import { isCreativeReviewMedia, placeUnreferencedCreatives, inlineMediaIds, replaceMediaUrls } from "../utils/media";
import { ChatRenderContext } from "../context/ChatProvider";
import { NextMessageScopeContext } from "./markdown/next-message";
import {
	$getRoot,
	$getSelection,
	$isNodeSelection,
	$isRangeSelection,
	COMMAND_PRIORITY_HIGH,
	INSERT_PARAGRAPH_COMMAND,
	KEY_ENTER_COMMAND,
	KEY_ESCAPE_COMMAND,
} from "lexical";
import {
	LexicalChatInput,
	useLexicalComposerContext,
	type LexicalChatInputHandle,
} from "../composer/LexicalChatInput";
import { usePrefersReducedMotion } from "../hooks/use-reduced-motion";
import { Avatar } from "./Avatar";
import { CitationSources } from "./CitationSources";
import { ClarificationPanel } from "./ClarificationPanel";
import { ToolApprovalPanel } from "./ToolApprovalPanel";
import { useToolActivity, isToolActivityActive } from "./transcript/ToolActivity";
import { ThinkingIndicator } from "./ThinkingIndicator";
import { MarkdownContent } from "./MarkdownContent";
import { MessageActionBar } from "./MessageActionBar";
import { MessageAttachments } from "./MessageAttachments";
import { ReasoningStream, buildRunSteps, type RunOutcome } from "./reasoning";
import { SuggestedActions } from "./SuggestedActions";
import { VisualizationRenderer } from "./visualizations";
import { ArtifactList } from "./artifacts";
import {
	parseContentWithInlineMarkers,
	stripInlineMarkers,
	trimPartialTrailingMarker,
} from "../utils/inline-markers";

// ── Lazy media helpers ───────────────────────────────────────────────
// Videos are mounted only after the user clicks the poster. This keeps
// long audit lists (top 5 + bottom 5, possibly dozens of videos) from
// instantiating every <video>/<iframe> on initial render.
// MediaItem / YOUTUBE_ID_RE / PlayOverlay / MediaLightbox are imported
// from ./MediaLightbox so TableVisualization can reuse them.

interface LazyVideoProps {
	url: string;
	posterUrl?: string;
	altText?: string;
	previewUrl?: string;
}

const LazyYouTubeEmbed = ({ ytId, altText }: { ytId: string; altText?: string }) => {
	const [loaded, setLoaded] = useState(false);
	const posterUrl = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
	return (
		<div className="my-3">
			<div
				className="relative w-full overflow-hidden rounded-lg"
				style={{ maxWidth: 640, aspectRatio: "16 / 9" }}
			>
				{loaded ? (
					<iframe
						src={`https://www.youtube.com/embed/${ytId}?autoplay=1`}
						title={altText || "Video"}
						allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
						allowFullScreen
						className="absolute inset-0 h-full w-full border-0"
					/>
				) : (
					<button
						type="button"
						onClick={() => setLoaded(true)}
						className="absolute inset-0 block border-0 bg-transparent p-0"
						aria-label={altText || "Play video"}
					>
						<img
							src={posterUrl}
							alt={altText || "Video preview"}
							className="h-full w-full object-cover"
							loading="lazy"
						/>
						<PlayOverlay label={altText || "Play video"} />
					</button>
				)}
			</div>
			{altText && <div className="mt-1 text-xs text-gray-500">{altText}</div>}
		</div>
	);
};

const LazyHtmlVideo = ({ url, posterUrl, altText, previewUrl }: LazyVideoProps) => {
	const [failed, setFailed] = useState(false);
	const [loaded, setLoaded] = useState(false);
	return (
		<div className="my-3">
			<div
				className="relative overflow-hidden rounded-lg"
				style={{ maxWidth: 640, maxHeight: 512 }}
			>
				{failed ? <p role="status">Video unavailable. Open the ad preview or refresh the analysis.</p> : loaded ? (
					<video
						controls
						autoPlay
						preload="metadata"
						className="block max-h-[512px] w-full rounded-lg"
						poster={posterUrl}
					>
						<source src={url} onError={() => setFailed(true)} />
						Your browser does not support the video tag.
					</video>
				) : (
					<button
						type="button"
						onClick={() => setLoaded(true)}
						className="block w-full border-0 bg-transparent p-0"
						// The visible caption leads the name (WCAG 2.5.3 label in name).
						aria-label={posterUrl ? altText || "Play video" : altText ? `Click to load video: ${altText}` : "Click to load video"}
					>
						{posterUrl ? (
							<img
								src={posterUrl}
								alt={altText || "Video preview"}
								className="block max-h-[512px] w-full object-cover"
								loading="lazy"
							/>
						) : (
							<div className="w-full bg-gray-900" style={{ aspectRatio: "16 / 9" }} />
						)}
						<PlayOverlay
							label={altText || "Play video"}
							caption={posterUrl ? undefined : "Click to load video"}
						/>
					</button>
				)}
			</div>
			{previewUrl && /^https?:\/\//.test(previewUrl) && <a href={previewUrl} target="_blank" rel="noopener noreferrer">Open in Meta</a>}
			{altText && <div className="mt-1 text-xs text-gray-500">{altText}</div>}
		</div>
	);
};

// ── Media grid ────────────────────────────────────────────────────────
// When a tool returns multiple media items (creative audits return 5-10+),
// a vertical stack wastes screen real estate. The grid tiles the items
// responsively; click opens a full-size lightbox with keyboard navigation.
// MediaLightbox itself lives in ./MediaLightbox so TableVisualization can
// reuse it.

const MediaGridTile = ({
	media,
	onOpen,
}: {
	media: MediaItem;
	onOpen: () => void;
}) => {
	// Video (YouTube or direct): show thumbnail with play overlay; click opens lightbox.
	if (media.mediaType === "video") {
		const ytMatch = media.url.match(YOUTUBE_ID_RE);
		const ytId = ytMatch ? ytMatch[1] : null;
		const posterSrc = media.posterUrl || (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : undefined);
		return (
			<button
				type="button"
				onClick={onOpen}
				className={cn(
					"relative block w-full overflow-hidden rounded-lg border-0 bg-black/5 p-0",
					"aspect-square cursor-pointer transition-opacity hover:opacity-90",
				)}
				style={{ aspectRatio: "1 / 1" }}
				aria-label={media.altText || "Open video"}
			>
				{posterSrc ? (
					<img
						src={posterSrc}
						alt={media.altText || "Video preview"}
						className="h-full w-full object-cover"
						loading="lazy"
					/>
				) : (
					<div className="h-full w-full bg-gray-900" />
				)}
				<PlayOverlay label={media.altText || "Open video"} caption={posterSrc ? undefined : "Video"} />
			</button>
		);
	}

	// Image: click opens lightbox at full size.
	return (
		<button
			type="button"
			onClick={onOpen}
			className={cn(
				"block w-full overflow-hidden rounded-lg border-0 bg-transparent p-0",
				"aspect-square cursor-pointer transition-opacity hover:opacity-90",
			)}
			style={{ aspectRatio: "1 / 1" }}
			aria-label={media.altText || "Open image"}
		>
			<img
				src={media.url}
				alt={media.altText || "Image"}
				className="h-full w-full object-cover"
				loading="lazy"
			/>
		</button>
	);
};

export interface MessageProps {
	/** The message data. `ChatMessage` rather than the narrower `MessageData`
	 *  so the component can read `visualizations` / `medias` / `artifacts` off
	 *  the message itself; every added field is optional, so a plain
	 *  `MessageData` still satisfies it. */
	message: ChatMessage;
	/** The viewer's role (determines alignment) */
	viewerRole?: ParticipantRole;
	/** Additional CSS classes */
	className?: string;
	/** Whether to show avatar */
	showAvatar?: boolean;
	/** Whether to show timestamp */
	showTimestamp?: boolean;
	/** Whether to render content as markdown */
	renderMarkdown?: boolean;
	/** Streaming chunks for reasoning panel */
	reasoning?: StreamingChunk[];
	/** Line shown while the assistant has nothing to show yet. Defaults to
	 *  `message.statusText`, then to "Thinking". */
	waitingLabel?: string;
	/** Brand mark for the waiting state, supplied by the host: chat-ui is
	 *  published standalone and does not know what the host's logo looks like. */
	waitingMark?: React.ReactNode;
	/**
	 * The mark that follows the live edge of an ordered transcript, drawn per
	 * run state. Supplied by the host, like `waitingMark`; the package draws an
	 * unbranded mark in the activity colour when this is absent.
	 */
	activityMark?: ActivityMarkRenderer;
	/** Faces for the specialists a reply sends out; plain ones otherwise. */
	specialistMark?: SpecialistMarkRenderer;
	/** Overrides for any string in a turn's work. */
	activityLabels?: Partial<ActivityLabels>;
	/** Whether this is the conversation's last message. The mark rests under the
	 *  latest reply, and earlier replies fold long notes away. Hosts that omit
	 *  it get neither the resting mark nor a fold while the turn is watched. */
	isLatest?: boolean;
	/**
	 * @deprecated No longer read. Host adapters already reconstruct these into
	 * `reasoning` chunks, so passing them separately made the same run
	 * describable two ways. Kept on the interface so existing callers compile;
	 * remove in the next major.
	 */
	executionPlan?: unknown;
	/** @deprecated No longer read — see `executionPlan`. */
	executionTimeline?: unknown[];
	/** Suggested actions */
	suggestedActions?: SuggestedAction[];
	/** Callback when suggested action is selected */
	onSuggestedAction?: (action: SuggestedAction) => void;
	/** Whether reasoning panel is expanded */
	reasoningExpanded?: boolean;
	/** Callback when reasoning panel expansion changes */
	onReasoningExpandedChange?: (expanded: boolean) => void;
	/** Citation sources to display after message content */
	citations?: SourceReference[];
	/** Inline visualizations to render within message content */
	visualizations?: VisualizationChunkData[];
	/** Inline media (images/videos) to render within message content */
	medias?: MediaChunkData[];
	/** Inline downloadable artifacts (PDFs, HTMLs, ...) */
	artifacts?: import("../types").ArtifactChunkData[];
	/** Callback when a user clicks an artifact inline card */
	onArtifactOpen?: (artifact: import("../types").ArtifactChunkData) => void;
	/** Base font size multiplier for markdown rendering */
	baselineFontSize?: number;
	/** Total execution time in seconds (persisted from streaming wall-clock) */
	executionTime?: number;
	/** Epoch ms the in-progress run started. Supply the run's durable start
	 *  (e.g. from a server snapshot) so the streaming elapsed figure stays
	 *  correct across remounts; omit to time from when this component mounted. */
	streamStartedAt?: number;
	/** This turn finished moments ago. Needed only by a host that renders the
	 *  completed message as a DIFFERENT element from the streaming one (a key
	 *  that changes at completion), where the component cannot see the edge
	 *  itself. With a stable key — what `useMiiflowChat` guarantees — the edge
	 *  is observed here and the reasoning steps fold into the "Thought for …"
	 *  line on their own. */
	justCompleted?: boolean;
	/** Pending clarification data (agent needs user input) */
	pendingClarification?: ClarificationData;
	/** Callback when user responds to a clarification */
	onClarificationSubmit?: (response: string) => void;
	/** Pending tool approval data (tool requires user approval) */
	pendingToolApproval?: import("../types").ToolApprovalData;
	/** Callback when user approves a tool execution */
	onToolApprove?: (modifiedInputs: Record<string, unknown>) => void;
	/** Callback when user rejects a tool execution */
	onToolReject?: (reason?: string) => void;
	/** Render function for inline suggested action cards (from [SA:id] markers) */
	renderInlineSuggestedAction?: (id: string) => React.ReactNode;
	/** Report this assistant response as incorrect. Receives an optional reason
	 *  string (category + free-text details) for the learner pipeline. */
	onReportIncorrect?: (reason?: string) => void;
	/** Confirm this assistant response was correct/helpful */
	onConfirmCorrect?: () => void;
	/** The viewer already confirmed this response; keeps the thumbs hidden. */
	confirmedCorrect?: boolean;
	/** Edit-and-resubmit for the viewer's own messages (ChatGPT-style). When
	 *  provided, a pencil appears in the hover action bar; submitting replaces
	 *  this message and everything after it with a fresh agent turn. */
	onEditSubmit?: (newText: string) => void;
}

/** A chart, table or image that arrives while its reply is on screen settles
 *  in once; one loaded with the conversation is simply there. */
function Result({ arrives, children }: { arrives: boolean; children: React.ReactNode }) {
	const [entering] = useState(arrives);
	return <div className="mf-result" data-arrives={entering ? "" : undefined}>{children}</div>;
}

/**
 * Styled Message component with grid layout matching the main app.
 * Uses grid to align avatar and content, with reasoning above content.
 * Supports attachments, citations, inline visualizations, and streaming text.
 *
 * Memoised: the transcript re-renders on every streamed token, and a
 * finished message has nothing to redraw. The memo only pays off when the
 * host passes referentially stable callbacks; inline arrows defeat it.
 */
const MessageImpl = forwardRef<HTMLDivElement, MessageProps>(
	(
		{
			message,
			viewerRole = "user",
			className,
			showAvatar = true,
			showTimestamp = true,
			renderMarkdown = true,
			reasoning,
			waitingLabel,
			waitingMark,
			activityMark,
			specialistMark,
			activityLabels,
			isLatest,
			suggestedActions,
			onSuggestedAction,
			reasoningExpanded,
			onReasoningExpandedChange,
			citations,
			visualizations: visualizationsProp,
			medias: mediasProp,
			artifacts: artifactsProp,
			onArtifactOpen,
			baselineFontSize,
			executionTime,
			streamStartedAt,
			justCompleted,
			pendingClarification,
			onClarificationSubmit,
			pendingToolApproval,
			onToolApprove,
			onToolReject,
			renderInlineSuggestedAction,
			onReportIncorrect,
			onConfirmCorrect,
			confirmedCorrect,
			onEditSubmit,
		},
		ref,
	) => {
		// Render inputs only (null-safe for standalone usage). Deliberately not
		// `ChatContext`: that one carries the message list, which changes on
		// every streamed token and would re-render every message per delta.
		const renderContext = useContext(ChatRenderContext);
		const onVisualizationAction = renderContext?.onVisualizationAction;

		// Renders, media and artifacts travel ON the message from `useMiiflowChat`
		// and from the persisted GraphQL fields. Reading them from the message
		// when the prop is omitted is what lets a consumer render `<Message
		// message={msg} />` and still get inline visualizations — the explicit
		// prop still wins, so hosts that adapt the message themselves are
		// unaffected.
		const visualizations = visualizationsProp ?? message.visualizations;
		const medias = mediasProp ?? message.medias;
		const artifacts = artifactsProp ?? message.artifacts;

		// Edit-and-resubmit state for the viewer's own messages
		const [isEditing, setIsEditing] = useState(false);

		// Case-insensitive comparison for role matching
		const participantRole = (message.participant?.role || "").toLowerCase();
		const viewerRoleLower = (viewerRole || "").toLowerCase();
		const isViewer = participantRole === viewerRoleLower;
		const isAssistant = participantRole === "assistant";
		const isStreaming = message.isStreaming;

		// Filter reasoning chunks for display.
		// `subtask` is kept to replay historical (pre-unified-ReAct) messages.
		const reasoningChunks = useMemo(
			() =>
				reasoning?.filter(
					(c) =>
						c.type === "thinking" ||
						c.type === "tool" ||
						c.type === "observation" ||
						c.type === "planning" ||
						c.type === "subtask" ||
						// Sub-assistant dispatch (dispatch_assistant)
						c.type === "subagent",
				),
			[reasoning],
		);
		// Gate on what the panel will actually DRAW, not on what arrived. The
		// chunk list is non-empty while `buildRunSteps` yields nothing whenever a
		// run's only work so far is an internal tool (`tool_search` opens most
		// turns on a tool-heavy assistant), and gating on the raw list there hid
		// the waiting indicator and mounted a panel that rendered null — a blank
		// row until the first real tool. (`executionPlan` / `executionTimeline`
		// used to open this block on their own and left an empty wrapper the same
		// way.) The steps are built once here and handed down.
		// How the run ended, published by the server on the message. Without it
		// `buildRunSteps` can only see that the stream stopped, and it closed
		// every open tool as `completed` — asserting a success nobody observed.
		const turnOutcome = message.metadata?.turn_outcome as RunOutcome | undefined;
		const reasoningSteps = useMemo(
			() => buildRunSteps(reasoningChunks, !!isStreaming, turnOutcome),
			[reasoningChunks, isStreaming, turnOutcome],
		);
		const hasReasoning = reasoningSteps.length > 0;

		// The panel owns the whole run for an assistant row: the waiting line
		// before the first step, the live steps, and the finished summary are
		// three faces of ONE element of constant header height. Mounting three
		// different components in sequence — typing dots, then a thinking row,
		// then the panel — changed the row's height twice before the first
		// token arrived.
		const transcript = readTranscript(message.metadata?.transcript);
		const resolveActivity = useToolActivity();
		// Saved transcript statuses survive resolved interrupts. Only the live
		// stream, an open durable wait, or active host work suppress completion UI.
		const progressChunks = transcript
			? transcript.blocks.flatMap((block) => block.chunk ? [block.chunk] : [])
			: reasoningChunks ?? [];
		const activities = progressChunks.flatMap((chunk) => {
			const activity = resolveActivity(chunk);
			return activity ? [activity] : [];
		});
		const needsAttention = activities.some((activity) => activity.status === "waiting" && !isToolActivityActive(activity));
		const isWorking = !!isStreaming || activities.some(isToolActivityActive)
			|| (isBackgroundWaitOpen(readBackgroundWait(message.metadata)) && !needsAttention);
		const generations = useMemo(() => {
            const source = transcript
                ? [...transcript.blocks.flatMap(block => block.chunk ? [block.chunk] : []),
                    ...(reasoningChunks || []).filter(chunk => chunk.type === "subagent")]
                : reasoningChunks || [];
            return mediaGenerations(source, !!isStreaming);
        }, [transcript, reasoningChunks, isStreaming]);
        const answerStarted = !!message.textContent;
		const waitsForHost = !!message.metadata?.background_wait;
		const thinking = waitingLabel ?? message.statusText;
		const labels = useMemo(() => ({
			...(waitsForHost && { waiting: "Waiting for background task" }),
			...(thinking && { thinking }),
			...activityLabels,
		}), [waitsForHost, thinking, activityLabels]);

		// Not for an answer that is streaming with no step and no waiting line

		// to show: the finished row will have no panel either, so mounting one

		// now would put a header above the text that vanishes at completion.

		const showPanel = !transcript && isAssistant && (hasReasoning || (!!isStreaming && !answerStarted));

		// Waiting state for non-assistant rows only; the panel covers the
		// assistant's.
		const isWaitingForContent = !showPanel && isStreaming && !message.textContent && !hasReasoning;

		// Attachments from message data
		const attachments = message.attachments;
		const hasAttachments = attachments && attachments.length > 0;

		// Artifacts by the id their `[ARTIFACT:…]` marker carries (`markerId`),
		// and by row id for a marker written with it, so the answer can place
		// its card where the model put the marker.
		const artifactMap = useMemo(() => {
			if (!artifacts || artifacts.length === 0) return null;
			const map = new Map<string, NonNullable<typeof artifacts>[number]>();
			artifacts.forEach((artifact) => {
				map.set(artifact.id, artifact);
				if (artifact.markerId) map.set(artifact.markerId, artifact);
			});
			return map;
		}, [artifacts]);

		// Visualization map for inline rendering
		const vizMap = useMemo(() => {
			if (!visualizations || visualizations.length === 0) return null;
			const map = new Map<string, VisualizationChunkData>();
			visualizations.forEach((viz) => map.set(viz.id, viz));
			return map;
		}, [visualizations]);

		// The body is ALWAYS rendered as inline parts — text pieces and the
		// visualizations / suggested actions embedded between them — even when
		// there is not a marker in sight. It used to switch to this shape only
		// once a visualization existed, and React answered the switch by
		// remounting the whole body: the text a reader was following vanished
		// and reappeared the moment a tool returned its chart. A marker still
		// being typed is held back so its raw prefix never shows.
        const placedText = useMemo(() => isStreaming || !renderMarkdown ? message.textContent : placeUnreferencedCreatives(message.textContent || "", medias, visualizations), [message.textContent, medias, visualizations, isStreaming, renderMarkdown]);
		const contentParts = useMemo(() => {
			if (!message.textContent) return null;
			const text = isStreaming ? trimPartialTrailingMarker(placedText || "") : placedText || "";
			return parseContentWithInlineMarkers(replaceMediaUrls(text, medias), true);
		}, [message.textContent, isStreaming, placedText, medias]);

		// Strip inline markers from the plain-text branches. The rich branch
		// resolves media inside Markdown; reaching this plain-text branch
		// with a `[VIZ:…]` or `[SA:…]` still in the text means we could not
		// resolve it, and a bare `[VIZ:9fc0ad9c…]` is never something a reader
		// should see. The inline branch below handles the resolvable ones and
		// does not use this value.
		const cleanTextContent = useMemo(() => {
			if (!message.textContent) return message.textContent;
			return replaceMediaUrls(stripInlineMarkers(message.textContent).trim(), medias);
		}, [message.textContent, medias]);

		const renderContent = (text = message.textContent, blockStreaming = !!isStreaming, cutOff = false) => {
			if (!text) return null;
			const whole = text === message.textContent;
			const written = isStreaming || cutOff ? trimPartialTrailingMarker(text) : text;
			// The whole text also carries the creatives it did not place itself.
			const placed = whole && !isStreaming ? placeUnreferencedCreatives(written, medias, visualizations) : written;
			// Set after a text that breaks off, they are not where it breaks off.
			const added = cutOff && placed.length > written.length && placed.startsWith(written) ? placed.slice(written.length).trim() : "";
			const parse = (content: string) => parseContentWithInlineMarkers(replaceMediaUrls(content, medias), true);
			const parts = whole && !cutOff ? contentParts : parse(added ? written : placed);
			const cutPart = cutOff && parts ? parts.length - 1 : -1;
			if (added) parts?.push(...parse(added));

			if (!renderMarkdown) {
				return <p className="whitespace-pre-wrap">{whole ? cleanTextContent : stripInlineMarkers(text)}</p>;
			}

			if (parts && parts.length > 0) {
				const renderedVizIds = new Set<string>();
				const renderedArtifactIds = new Set<string>();
				return (
					<>
						{parts.map((part, idx) => {
							if (part.type === "text") {
								return (
									<MarkdownContent
                                        medias={medias}
										artifacts={artifacts}
										onArtifactOpen={onArtifactOpen}
										key={`text-${idx}`}
										isStreaming={blockStreaming}
										cutOff={idx === cutPart}
										baselineFontSize={baselineFontSize}
										className={isViewer ? "prose-invert" : ""}>
										{part.content}
									</MarkdownContent>
								);
							}
							if (part.type === "viz") {
								if (renderedVizIds.has(part.id)) return null;
								const viz = vizMap?.get(part.id);
								if (viz) {
									renderedVizIds.add(part.id);
									return (
										<Result key={`viz-${part.id}`} arrives={!!isStreaming}>
											<VisualizationRenderer data={viz} isStreaming={isStreaming} onAction={onVisualizationAction} medias={medias} />
										</Result>
									);
								}
								return null;
							}
							if (part.type === "artifact") {
								const artifact = artifactMap?.get(part.id);
								if (!artifact || renderedArtifactIds.has(artifact.id)) return null;
								renderedArtifactIds.add(artifact.id);
								return (
									<div key={`artifact-${artifact.id}`} className="my-2">
										<ArtifactList
											artifacts={[artifact]}
											isStreaming={isStreaming}
											onOpen={onArtifactOpen}
										/>
									</div>
								);
							}
							if (part.type === "sa") {
								if (renderInlineSuggestedAction) {
									return <div key={`sa-${part.id}`}>{renderInlineSuggestedAction(part.id)}</div>;
								}
								return null;
							}
							// Media markers stripped — rendered below. An unresolvable
							// marker of any kind renders nothing: the render floor.
							return null;
						})}
					</>
				);
			}

			return null;
		};

        const referenceText = transcript ? transcript.blocks.filter((b) => b.kind === "text" && !b.withdrawn).map((b) => b.text || "").join("\n") + "\n" + (placedText || "") : placedText || "";
		// An artifact whose marker the text resolves renders inline (above);
		// only the rest keep the card list under the answer, so a placed card
		// is never drawn twice. The transcript's text blocks render through the
		// same renderContent, so a marker placed there counts as placed too.
		const unplacedArtifacts = useMemo(() => {
			if (!artifacts || artifacts.length === 0) return [];
			const placed = new Set<string>();
			for (const part of parseContentWithInlineMarkers(referenceText)) {
				if (part.type !== "artifact") continue;
				const artifact = artifactMap?.get(part.id);
				if (artifact) placed.add(artifact.id);
			}
			return artifacts.filter((artifact) => !placed.has(artifact.id));
		}, [artifacts, artifactMap, referenceText]);
		// Whether anything stands between the text and the footer.
		const followed = generations.length > 0 || !!medias?.length || unplacedArtifacts.length > 0 || !!citations?.length;
		const [tailHost, setTailHost] = useState<HTMLElement | null>(null);
		const hasFooter = !!(showTimestamp && message.createdAt);

        const referencedInlineIds = useMemo(() => renderMarkdown ? inlineMediaIds(referenceText) : new Set<string>(), [referenceText, renderMarkdown]);
        const referencedTableIds = useMemo(() => tableMediaIds(visualizations, medias), [visualizations, medias]);
        const deferCreativeGallery = renderMarkdown && isStreaming && medias?.some(isCreativeReviewMedia);
		const filteredMedias: MediaItem[] = useMemo(() => {
			if (!medias || medias.length === 0) return [];
			const textContent = referenceText;

			return medias
				.filter((media) => {
					if (referencedTableIds.has(media.id) || referencedInlineIds.has(media.id)) return false;
					if (!media.url || media.status === "pending" || media.status === "failed") return false;
					if (media.mediaType !== "image") return true;
					// Skip media items already rendered inline as markdown images
					return !!media.url && !textContent.includes(media.url);
				})
				.map(toMediaItem);
		}, [medias, referenceText, referencedTableIds, referencedInlineIds]);

		const {
			index: lightboxIndex,
			open: openLightbox,
			close: closeLightbox,
			navigate: navigateLightbox,
		} = useMediaLightbox(filteredMedias);

		const renderMediaStatuses = () => (
			<>{(medias || [])
				.filter((media) => !referencedInlineIds.has(media.id) && (media.status === "pending" || media.status === "failed"))
				.map((media) => (
					<p key={media.id} role="status" className="my-3 text-sm text-muted-foreground">
						{media.status === "pending" ? "Loading image…" : media.errorMessage || "Image unavailable."}
					</p>
				))}</>
		);

		const renderMediaItems = () => {
			if (filteredMedias.length === 0) return null;

			// Grid view for 2+ items — tiles click into the lightbox.
			if (filteredMedias.length >= 2) {
				return (
					<div
						className="my-3 grid gap-2"
						style={{
							gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
							maxWidth: 640,
						}}
					>
						{filteredMedias.map((media, idx) => (
							<div key={`media-${media.id}`} className="relative">
								<MediaGridTile media={media} onOpen={() => openLightbox(idx)} />
								<MediaTileActions media={media} origin="message" />
							</div>
						))}
					</div>
				);
			}

			// Single-item rendering keeps the existing larger layout but adds
			// click-to-open-lightbox so users can still get a full-size view.
			const media = filteredMedias[0];
			if (media.mediaType === "image") {
				return (
					<div className="relative my-3 w-fit max-w-full">
						<button
							type="button"
							onClick={() => openLightbox(0)}
							className="block cursor-zoom-in border-0 bg-transparent p-0"
							aria-label={media.altText || "Open image"}
						>
							<ReservedImage width={512} height={384}
								src={media.url}
								alt={media.altText || "Generated image"}
								className="max-w-full rounded-lg"
								loading="lazy"
								style={{ maxHeight: 512, display: "block" }}
							/>
						</button>
						<MediaTileActions media={media} origin="message" />
					</div>
				);
			}
			if (media.mediaType === "video") {
				const ytMatch = media.url.match(YOUTUBE_ID_RE);
				return (
					<div key={`media-${media.id}`}>
						{ytMatch ? (
							<LazyYouTubeEmbed ytId={ytMatch[1]} altText={media.altText} />
						) : (
							<LazyHtmlVideo
								url={media.url}
								posterUrl={media.posterUrl}
								previewUrl={media.previewUrl}
								altText={media.altText}
							/>
						)}
						<MediaTileActions media={media} origin="message" placement="below" />
					</div>
				);
			}
			return null;
		};

		// Track if this message was ever in streaming state.
		// Streamed messages are already visible — re-animating them on completion causes a flash.
		const [wasStreaming, setWasStreaming] = useState(isStreaming);
		if (isStreaming && !wasStreaming) setWasStreaming(true);
		const showFadeIn = !isStreaming && !wasStreaming;
		const reducedMotion = usePrefersReducedMotion();

		return (
			// Only assistant answers offer suggested next messages.
			<NextMessageScopeContext.Provider value={isAssistant ? message.id : null}>
			<MessagePrimitive
				ref={ref}
				message={message}
				viewerRole={viewerRole}
				className={cn("w-full", showFadeIn && "animate-message-in", className)}
				data-live-root="">
				<div
					className={cn("flex flex-col gap-1 w-full")}
					data-is-viewer={isViewer}>
					{/* Speaker label for screen readers: bubble alignment and color
					    say who is talking only visually. */}
					<span className="sr-only">
						{isViewer ? "You" : (message.participant?.name ?? "Assistant")}
					</span>
					{/* Loading indicator: avatar + dots in same row */}
					{isWaitingForContent && !transcript && (
						<div className={cn("flex items-start gap-2 w-full")}>
							{showAvatar && !isViewer && (
								<div className="flex-shrink-0">
									<Avatar
										name={message.participant?.name}
										src={message.participant?.avatarUrl}
										role={message.participant?.role}
										className="w-10 h-10 flex-shrink-0"
									/>
								</div>
							)}
							<ThinkingIndicator label={waitingLabel ?? message.statusText} />
						</div>
					)}

					{/* The agent's work, above the answer: a rolling window of steps
					    while the run is live, one "Thought for …" line once it ends. */}
					{showPanel && (
						<div className="w-full">
							<ReasoningStream
								isStreaming={isStreaming}
								answerStarted={answerStarted}
								waitingLabel={waitingLabel ?? message.statusText}
								waitingMark={waitingMark}
								chunks={reasoningChunks}
								steps={reasoningSteps}
								executionTime={executionTime}
								streamStartedAt={streamStartedAt}
								justCompleted={justCompleted}
								expanded={reasoningExpanded}
								onExpandedChange={onReasoningExpandedChange}
							/>
						</div>
					)}

					{/* Content row: avatar + message bubble.
					    Attachments count as content: an image sent without a caption
					    is a valid message, and gating this row on text alone made the
					    user's own image vanish from the transcript (the attachments
					    block below lives inside this row). */}
					{(message.textContent || hasAttachments || transcript || generations.length > 0) && (
						<div className={cn(
							"group flex items-start gap-2 w-full",
							isViewer ? "flex-row-reverse" : "flex-row"
						)}>
							{/* Avatar - shown for non-viewer messages */}
							{showAvatar && !isViewer && (
								<div className="flex-shrink-0">
									<Avatar
										name={message.participant?.name}
										src={message.participant?.avatarUrl}
										role={message.participant?.role}
										className="w-10 h-10 flex-shrink-0"
									/>
								</div>
							)}

							{/* Message bubble */}
							<div
								className={cn(
									isViewer ? (isEditing ? "w-full" : "max-w-[85%]") : "min-w-0 flex-1",
									"flex flex-col",
								)}
								data-message-role={isViewer ? "viewer" : "other"}
								data-agent-message={isAssistant ? "" : undefined}
							>
								{isViewer && isEditing && onEditSubmit ? (
									<UserMessageEditor
										initialText={message.textContent || ""}
										onCancel={() => setIsEditing(false)}
										onSubmit={(newText) => {
											setIsEditing(false);
											onEditSubmit(newText);
										}}
									/>
								) : (message.textContent || transcript || generations.length > 0) ? (
								<div
									className={cn(
										"rounded-2xl",
										isViewer || showAvatar ? "px-4 pt-3" : "",
										// A transcript's live mark rests in the footer: nothing
										// may stand between the two.
										isViewer || (showAvatar && !transcript) ? "pb-3" : "",
										// The timestamp and invisible hover actions share the
										// wrapper below. Keep their width from stretching a short
										// viewer bubble and looking like trailing whitespace.
										isViewer && "self-end w-fit max-w-full",
									)}
									style={{
										backgroundColor: isViewer ? "var(--chat-user-message-bg)" : "transparent",
										color: isViewer ? "var(--chat-user-message-text, #ffffff)" : "var(--chat-text)",
										// The live mark stands where the footer will be, so it stays put
										// when the reply ends.
										...(isStreaming && hasFooter ? { "--mf-tx-foot-lap": FOOTER_HEIGHT } : undefined),
									} as React.CSSProperties}>
									<MessageContentPrimitive>{transcript ? <TranscriptFlow transcript={transcript} chunks={reasoningChunks} isStreaming={isStreaming} executionTime={executionTime} streamStartedAt={streamStartedAt} renderText={renderContent} activityMark={activityMark} specialistMark={specialistMark} statusLine={thinking} tailHost={followed ? tailHost : undefined} activityLabels={labels} latest={isLatest} waitsForHost={waitsForHost} reconnecting={message.metadata?.connection_lost === true} waitingMark={waitingMark} /> : renderContent()}</MessageContentPrimitive>
									{generations.map(generation => <MediaGenerationCard key={generation.id} generation={generation} />)}
                                    {renderMediaStatuses()}
									{!isStreaming && filteredMedias.length > 0 && (referencedInlineIds.size > 0 || referencedTableIds.size > 0) ? (
                                        <details className="my-3"><summary className="cursor-pointer text-sm text-muted-foreground">Additional media ({filteredMedias.length})</summary>{renderMediaItems()}</details>
                                    ) : (!deferCreativeGallery && renderMediaItems())}
									{lightboxIndex !== null && (
										<MediaLightbox
											items={filteredMedias}
											index={lightboxIndex}
											onClose={closeLightbox}
											onNavigate={navigateLightbox}
										/>
									)}

									{/* Unreferenced visualizations (not embedded inline via [VIZ:id]
									    markers). Not while streaming: a render usually lands before
									    the sentence that places it, and showing it at the bottom
									    until then made it jump inline a moment later. Finalize
									    prunes renders the answer never embedded, so what appears
									    here after the stream is exactly what the message keeps. */}
									{!isStreaming && visualizations && visualizations.length > 0 && (() => {
										const textContent = referenceText;
										const unreferenced = visualizations.filter(
											(viz) => !textContent.includes(`[VIZ:${viz.id}]`)
										);
										if (unreferenced.length === 0) return null;
										return unreferenced.map((viz) => (
											<div key={`viz-unreferenced-${viz.id}`} className="my-3">
												<VisualizationRenderer
													data={viz}
													isStreaming={isStreaming}
													onAction={onVisualizationAction}
													medias={medias}
												/>
											</div>
										));
									})()}

									{/* Downloadable artifacts (PDFs, HTMLs) the answer did not place
									    inline with an [ARTIFACT:id] marker. */}
									{unplacedArtifacts.length > 0 && (
										<div className="mt-2">
											<ArtifactList
												artifacts={unplacedArtifacts}
												isStreaming={isStreaming}
												onOpen={onArtifactOpen}
											/>
										</div>
									)}

									{/* Citations */}
									{citations && citations.length > 0 && (
										<div className="mt-2 pt-2 border-t border-[var(--chat-border)]">
											<CitationSources sources={citations} />
										</div>
									)}
									{/* The transcript's last line, under everything the reply shows. */}
									{transcript && followed && <div ref={setTailHost} className="mf-tx-below" />}
								</div>
								) : null}

								{/* Attachments — outside bubble */}
								{hasAttachments && (
									<div className="mt-2">
										<MessageAttachments
											attachments={attachments}
											align={isViewer ? "end" : "start"}
										/>
									</div>
								)}

								{/* Timestamp + action bar row. For an assistant message the row is
								    in the layout from the first token, invisible, at its real
								    height, so nothing below the answer moves when it completes.
								    The reveal is an opacity fade rather than a visibility snap:
								    the space was always reserved, so completion should read as a
								    landing, not a pop-in. A viewer message is never streaming. */}
								{!isEditing && (!isStreaming || isAssistant) && (showTimestamp && message.createdAt || message.textContent) && (
									<div
										className={cn("flex flex-wrap items-center gap-2", isAssistant ? "mt-2" : "mt-1", isViewer ? "flex-row-reverse" : showAvatar && "pl-4")}
										style={{
											minHeight: isAssistant ? FOOTER_HEIGHT : undefined,
											opacity: isWorking ? 0 : 1,
											visibility: isWorking ? "hidden" : "visible",
											transition: reducedMotion
												? undefined
												: "opacity 240ms cubic-bezier(.16,1,.3,1) 160ms, visibility 0s",
										}}
										aria-hidden={isWorking ? true : undefined}>
										{isAssistant && isLatest && transcript?.status === "completed" && (
											<span className="mf-tx-rest" data-live-edge="rest" aria-hidden />
										)}
										{showTimestamp && message.createdAt && (
											<MessageTimestamp
												createdAt={
													typeof message.createdAt === "string" ? message.createdAt : message.createdAt.toISOString()
												}
												isViewer={isViewer}
											/>
										)}
										{isAssistant && isLatest && transcript?.status === "completed" && transcript.blocks.some((block) => block.kind !== "text") && formatRunDuration(executionTime) && (
											<span className="text-xs text-[var(--chat-text-subtle)]">
												{(activityLabels?.worked ?? DEFAULT_ACTIVITY_LABELS.worked)(formatRunDuration(executionTime))}
											</span>
										)}
										{isAssistant && message.textContent && (
											<MessageActionBar
												textContent={message.textContent}
												onReportIncorrect={onReportIncorrect}
												onConfirmCorrect={onConfirmCorrect}
												confirmedCorrect={confirmedCorrect}
											/>
										)}
										{isViewer && message.textContent && (
											<MessageActionBar
												textContent={message.textContent}
												onEdit={onEditSubmit ? () => setIsEditing(true) : undefined}
											/>
										)}
									</div>
								)}
							</div>
						</div>
					)}

					{/* Message error display */}
					{message.error && (
						<div
							className={cn(
								"flex items-start gap-2 w-full max-w-[85%]",
								"rounded-lg border px-3 py-2 mt-1",
							)}
							style={{
								borderColor: "var(--chat-error, #B1001B)",
								backgroundColor: "color-mix(in srgb, var(--chat-error, #B1001B) 6%, transparent)",
								color: "var(--chat-error, #B1001B)",
							}}
						>
							{/* Alert triangle icon */}
							<svg
								width="16"
								height="16"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
								className="flex-shrink-0 mt-0.5"
							>
								<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
								<line x1="12" y1="9" x2="12" y2="13" />
								<line x1="12" y1="17" x2="12.01" y2="17" />
							</svg>
							<span className="text-sm">{message.error.message}</span>
						</div>
					)}

					{/* Standalone avatar for the legacy reasoning panel only (loading has its own
					    avatar row above). A transcript renders inside the message row, so an
					    avatar here would be a second, empty one. */}
					{!message.textContent && showAvatar && !isViewer && showPanel && hasReasoning && !isWaitingForContent && (
						<div className="flex items-start gap-2 w-full">
							<div className="flex-shrink-0">
								<Avatar
									name={message.participant?.name}
									src={message.participant?.avatarUrl}
									role={message.participant?.role}
									className="w-10 h-10 flex-shrink-0"
								/>
							</div>
						</div>
					)}

					{/* Clarification panel - when agent needs user input */}
					{pendingClarification && !isStreaming && onClarificationSubmit && (
						<div className="w-full max-w-[80%]">
							<ClarificationPanel
								clarification={pendingClarification}
								onSubmit={onClarificationSubmit}
							/>
						</div>
					)}

					{/* Tool approval panel - when tool requires user approval. The
					    gate is not a chat bubble; render it full-width within the
					    message column so it reads as a decision moment rather than
					    a stray suggestion. */}
					{pendingToolApproval && !isStreaming && onToolApprove && onToolReject && (
						<div className="w-full">
							<ToolApprovalPanel
								approval={pendingToolApproval}
								onApprove={onToolApprove}
								onReject={onToolReject}
							/>
						</div>
					)}

					{/* Suggested actions */}
					{suggestedActions && suggestedActions.length > 0 && !isStreaming && (
						<div className="w-full max-w-[80%]">
							<SuggestedActions actions={suggestedActions} onSelect={onSuggestedAction} />
						</div>
					)}
				</div>
			</MessagePrimitive>
			</NextMessageScopeContext.Provider>
		);
	},
);

MessageImpl.displayName = "Message";

/** The row under an assistant message: its time and actions. */
const FOOTER_HEIGHT = "var(--chat-action-size, 28px)";

export const Message = memo(MessageImpl);

/**
 * Inline editor shown when the viewer edits one of their own messages
 * (ChatGPT-style). Renders in place of the bubble: the composer's rich-text
 * input, so `@<id>:<kind>` mentions come back as the same named chips the
 * bubble shows instead of their raw wire tokens, with Cancel / Send. Esc
 * cancels, Cmd/Ctrl+Enter sends; the edit is sent in the wire form.
 */
export function UserMessageEditor({
	initialText,
	onCancel,
	onSubmit,
}: {
	initialText: string;
	onCancel: () => void;
	onSubmit: (newText: string) => void;
}) {
	const [draft, setDraft] = useState(initialText);
	const inputRef = useRef<LexicalChatInputHandle>(null);
	const canSubmit = draft.trim().length > 0;
	const resolveCommandToken = useContext(ChatRenderContext)?.resolveCommandToken;
	const resolveTokenLabel = useCallback(
		(id: string, kind: string) => resolveCommandToken?.(id, kind)?.label,
		[resolveCommandToken],
	);

	// On mount: focus with the caret at the end (Lexical's default selection).
	useEffect(() => {
		inputRef.current?.focus();
	}, []);

	return (
		<div
			className="w-full rounded-2xl px-4 py-3"
			style={{
				backgroundColor: "var(--chat-panel-bg)",
				border: "1px solid var(--chat-border)",
			}}
		>
			<LexicalChatInput
				ref={inputRef}
				initialContent={initialText}
				resolveTokenLabel={resolveTokenLabel}
				submitOnEnter={false}
				ariaLabel="Edit message"
				placeholder=""
				onChange={(payload) => setDraft(payload.text)}
				inputClassName="max-h-[320px] text-[color:var(--chat-text)] dark:text-[color:var(--chat-text)]"
			>
				<EditorShortcutsPlugin onCancel={onCancel} onSubmit={onSubmit} />
			</LexicalChatInput>
			<div className="mt-2 flex items-center justify-end gap-2">
				<button
					type="button"
					onClick={onCancel}
					className={cn(
						"rounded-full px-3.5 py-1.5 text-sm font-medium",
						"text-[var(--chat-text)] hover:opacity-80 transition-opacity",
					)}
					style={{ border: "1px solid var(--chat-border)", backgroundColor: "transparent" }}
				>
					Cancel
				</button>
				<button
					type="button"
					onClick={() => canSubmit && onSubmit(draft.trim())}
					disabled={!canSubmit}
					className={cn(
						"rounded-full px-3.5 py-1.5 text-sm font-medium",
						"transition-opacity",
						canSubmit ? "hover:opacity-90" : "opacity-40 cursor-not-allowed",
					)}
					style={{
						backgroundColor: "var(--chat-user-message-bg)",
						color: "var(--chat-user-message-text, #ffffff)",
						border: "none",
					}}
				>
					Send
				</button>
			</div>
		</div>
	);
}

/**
 * Break the line at the caret, or just after a selected mention chip (a
 * NodeSelection, which Lexical's own line-break handler ignores).
 */
function $insertEditLineBreak(): boolean {
	let selection = $getSelection();
	if ($isNodeSelection(selection)) {
		const nodes = selection.getNodes();
		selection = nodes.length > 0 ? nodes[nodes.length - 1].selectNext(0, 0) : null;
	}
	if (!$isRangeSelection(selection)) return false;
	selection.insertLineBreak(false);
	return true;
}

/**
 * Esc cancels, Cmd/Ctrl+Enter sends, and a plain Enter breaks the line the
 * way the earlier textarea did (a new paragraph would send a blank line).
 * Android and some IMEs send Enter as an `insertParagraph` input with no key
 * event, so the paragraph command is turned into a line break as well.
 */
function EditorShortcutsPlugin({
	onCancel,
	onSubmit,
}: {
	onCancel: () => void;
	onSubmit: (newText: string) => void;
}) {
	const [editor] = useLexicalComposerContext();
	const handlers = useRef({ onCancel, onSubmit });
	useEffect(() => {
		handlers.current = { onCancel, onSubmit };
	});
	useEffect(() => {
		const offEscape = editor.registerCommand(
			KEY_ESCAPE_COMMAND,
			(event) => {
				event.preventDefault();
				handlers.current.onCancel();
				return true;
			},
			COMMAND_PRIORITY_HIGH,
		);
		const offEnter = editor.registerCommand(
			KEY_ENTER_COMMAND,
			(event) => {
				if (!event) return false;
				event.preventDefault();
				if (event.metaKey || event.ctrlKey) {
					const text = editor.getEditorState().read(() => $getRoot().getTextContent()).trim();
					if (text) handlers.current.onSubmit(text);
				} else {
					$insertEditLineBreak();
				}
				return true;
			},
			COMMAND_PRIORITY_HIGH,
		);
		const offParagraph = editor.registerCommand(
			INSERT_PARAGRAPH_COMMAND,
			() => {
				$insertEditLineBreak();
				return true;
			},
			COMMAND_PRIORITY_HIGH,
		);
		return () => {
			offEscape();
			offEnter();
			offParagraph();
		};
	}, [editor]);
	return null;
}

function MessageTimestamp({ createdAt }: { createdAt: string; isViewer?: boolean }) {
	const date = new Date(createdAt);
	if (Number.isNaN(date.getTime())) return null;

	// Visible text stays clock-only (day dividers carry the date), but the
	// element exposes the full timestamp: `dateTime` for machines, and a full
	// date + time label so screen readers and hover tooltips get the day the
	// clock-only text omits.
	const time = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
	const full = `${date.toLocaleDateString([], { dateStyle: "long" })}, ${time}`;

	return (
		<time
			dateTime={date.toISOString()}
			title={full}
			aria-label={full}
			className="text-xs text-[var(--chat-text-subtle)]"
		>
			{time}
		</time>
	);
}

export { useMessage } from "../primitives";
