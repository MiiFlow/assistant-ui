# @miiflow/assistant-ui

## Unreleased

### Features

- **Steps say what they do (`types/streaming.ts`, `types/transcript.ts`, `styled/transcript/WorkLanes.tsx`)**: a tool frame may carry `tool_active` and `tool_done` ("Searching the web for shoe sales", "Searched 14 websites for shoe sales"), read as `StreamingChunk.toolActive` and `toolDone`. A running or finished step shows them, and a step that has them no longer shows its tool's code name on hover or when expanded. `tool_hidden` (`toolHidden`) leaves a step out, in the transcript and in specialists. `tool_label` names an approval. Without these fields steps read as before.
- **A face keeps the reply company (`styled/transcript/ActivityFace.tsx`, `styled/transcript/LiveEdge.tsx`)**: the activity mark leaves the send button, stays under the newest thing in the reply and rests where it stood when the reply ends. The default is a small face that ponders, watches the work, reads along, asks and rests, in place of the words "Thinking". `activityMark` also receives `doing` (`"thinking" | "working" | "writing"`) while a run goes on and `work` (`ActivityWork`: the kind of step, or `"team"`) while it is working, and the mark inherits `--mf-look-x` / `--mf-look-y`, the direction of a pointer nearby; `data-near` is on its wrapper once the pointer has come within 70px. `ActivityFace` is exported from `/styled`; give it a `body`, a `badge` and `--mf-face` / `--mf-face-ink` to draw your own. `MessageList` takes `jumpMark`, shown on "Jump to latest" in place of the arrow, and `jumpEndMark`, which takes its place there when the reply ends out of sight. `MessageComposer`'s send, stop and queue buttons carry `data-chat-send`; put it on a custom one to give the mark its start.
- **Steps and specialists look like what they are (`styled/transcript/StepGlyph.tsx`, `styled/transcript/WorkLanes.tsx`)**: a step has a picture of its kind of work, taken from its tool's name, that moves while it runs; its tick fades and a failure or a stop stays marked. Specialists dispatched one after another are lines under a heading that counts who is back (`ActivityLabels.teamWorking`, `teamBack`, `teamCutOff`, `teamDone`), each with a mark, the current step and then the first sentence of the result in the same style. `ActivityLabels.specialist` names one from its handle. They fold into the heading once all are back and the reply goes on. `Message` and `TranscriptFlow` take `specialistMark(handle, { state, live, index })` for a host's own faces.
- **A turn reads in order (`styled/TranscriptFlow.tsx`, `styled/transcript/flow.ts`, `styled/transcript/WorkLanes.tsx`)**: the "Working" header, call count and rail are gone. Lookups between two sentences are one line that opens, with a picture for each: those that run together are lit together, one that follows another takes the next place, and past five the oldest are a number; changes, decisions, specialists and host-owned work keep their own. Nothing moves or folds when a run ends. With the new `isLatest` prop on `Message`, an earlier turn with more than four notes folds them into one line, out of the reader's sight, and the latest one shows "Worked for 17s" beside its time.
- **Even text, readable steps (`hooks/use-smooth-text.ts`, `styled/transcript/Phrase.tsx`)**: streamed text is released at an even pace, never more than 0.3 s behind and in full when the stream ends. A step's words change in place, stay long enough to read, and are skipped when the step is over within 0.4 s.
- **Waiting says less (`styled/transcript/labels.ts`)**: the mark shows that the agent is thinking, and the elapsed time appears from 20 s. `message.statusText` still shows beside it. Screen readers hear finished sentences, step results and requests for a decision instead of tokens.
- **Lost connections (`client/stream-liveness.ts`)**: `createStreamLiveness` takes `onQuiet`, called when an unfinished stream has been silent for 30 s and when it speaks again. A message with `metadata.connection_lost` reads "Reconnecting".

### Behavior changes

- `ActivityLabels`: `waiting` now defaults to "Waiting for you". New: `thinking` (read out, not shown), `reconnecting`, `background`, `needsAttention`, `complete`, `steps`, `andMore`, `someFailed`. Removed with the header: `activityRegion` and the labels for grouped specialists and parallel work.
- A host that sends an empty transcript (`{ version: 1, status: "running", blocks: [] }`) before the first output gets the mark in the place of the first sentence. `waitingLabel`, then `message.statusText`, show beside it.
- `ActivityLabels.queued` is read out, not shown: a step that has not begun is a dimmed picture.
- A failed reply shows the mark with state `"failed"`; it showed none.
- A step never shows its tool's code name, on hover or when opened, with or without labels. `ActivityLabels.calls` is removed and `failed` reads "This reply stopped before it finished".
- `decodeFrame` is removed, and waiting text is plain instead of resolving out of random characters.
- `MediaGenerationCard` shows how long a generation has taken from 20 s, and has no moving colour field.

### Fixes

- **A key for a dialog does not answer the approval behind it (`styled/ToolApprovalPanel.tsx`)**: with a source, a picture or a host's dialog open, Escape closed it and declined the waiting approval, and Enter approved it. The panel takes the two keys only while no dialog is open over it, and not from a key something else has used or that is held down.
- **Words already read no longer fade in again (`styled/transcript/styles.ts`)**: each time writing moved on, and when the reply ended, every word of that text replayed its entrance, because its `animation-name` hung on an attribute of its row.
- **No rebuilt rows while a reply streams (`client/useMiiflowChat.ts`, `styled/markdown/`)**: a frame about the model's context (`is_context_update`) no longer makes an empty message, a table waits for its `|---|` line instead of showing as pipes first, and a list keeps its elements when another item or a blank line arrives. Every `<li>` now holds its text in a `<p>`, as only loose lists did; `.chat-prose li > p` has no margin.
- **Text cut off by a stop does not show its raw characters (`styled/MarkdownContent.tsx`, `styled/TranscriptFlow.tsx`)**: `MarkdownContent` takes `cutOff`, which keeps the unfinished tail repaired (half a table, an open `**`, a partial marker) without the caret or the word fade. `TranscriptFlow` passes it to `renderText` as the third argument for text marked `interrupted`.
- **Signs with nothing in them yet are held back (`styled/markdown/repair.ts`)**: an opening `**` or backtick, a bare bullet, heading or quote sign, a half-written picture and a closing fence in progress no longer show for a moment while text streams, nor when it is cut off there. Emphasis after an amount like `$4,210` is closed as well.
- **A step settles as soon as its reply ends (`styled/transcript/WorkLanes.tsx`)**: the pause that lets each state be read while the reply runs no longer delays the last ones by up to 1.2 s after a stop.
- **An open specialist is not rebuilt when the saved trace takes over (`styled/reasoning/build-steps.ts`)**: step ids count the work shown instead of repeating a chunk's `sequence`, which a live stream and its saved trace number differently.
- **The mark stays put under a picture and beside an avatar (`styled/transcript/styles.ts`, `styled/Message.tsx`)**: it moved 8px and 12px when the reply ended. A transcript beside an avatar no longer has padding between its last line and the time.
- **The default file card follows the surface (`styled/artifacts/ArtifactInlineCard.tsx`)**: its colours come from the text around it, so its title can be read in dark mode. The `--miiflow-artifact-*` variables still win.
- **A call that never started is not shown as interrupted (`styled/transcript/flow.ts`)**: one the server turned down is left out once the run moves on.
- **An opened lookup stays open when another joins it (`styled/transcript/WorkLanes.tsx`)**.
- **"Jump to latest" is readable in dark mode, and shows sooner (`styled/ScrollToBottomButton.tsx`, `styled/StableMessageList.tsx`)**: its background used a token that was never defined, so it stayed white. It uses `--chat-surface-raised`. With `StableMessageList` it now also appears as soon as output the reader has not seen is below the screen; before, only past 800px. In a narrow list it is a round arrow at the side. Pressing it no longer drops focus: a mouse leaves the caret where it was, a keyboard moves to the end of the transcript.
- **Keyboard focus is not lost when "Jump to latest" goes away (`styled/StableMessageList.tsx`)**: tabbing to it can bring the end into sight, which hides it. Focus then moves to the end of the list, as it does when the button is pressed.
- **The caret stays in the message box (`composer/LexicalChatInput.tsx`, `styled/MessageComposer.tsx`)**: Escape no longer blurs the editor, and pressing Stop with a mouse no longer takes focus. Escape still closes an open command menu and still reaches the host.
- **A requested stop is not an error (`styled/transcript/WorkLanes.tsx`)**: steps cut off by the reader's own stop say `labels.stopped` in the quiet colour. `labels.interrupted` stays for replies that failed. A step's chevron no longer wraps onto a line of its own.
- **Empty rows take no space (`styled/StableMessageList.tsx`)**: a child that renders nothing no longer adds a gap at the end, which let the reader scroll past a pinned question.
- **Contrast (`styles/tokens.css`)**: the light default of `--chat-text-subtle` goes from 50% to 60% black, 5.7:1 on white.
- **A scroll just before new text is kept (`styled/StableMessageList.tsx`, `styled/scroll-rules.ts`)**: a scroll made in the same frame as a change to the reply was undone, because the list repositioned before the scroll event arrived. One press of the up arrow at the bottom now leaves it, instead of being pulled back while the browser animates the move. Wheeling back to the bottom resumes following.
- **Focus after stopping by keyboard (`styled/MessageComposer.tsx`)**: focus moves to the message box when the stop button goes away instead of falling to the page. 
- **A withdrawn answer is not drawn (`styled/TranscriptFlow.tsx`, `styled/transcript/flow.ts`)**: a transcript text block marked `withdrawn` is skipped, so a draft the server rejected no longer stays above its replacement.
- **Longer step labels (`styled/transcript/styles.ts`)**: a tool step's label uses the row's full width and wraps to three lines before it is cut; opening the step shows it whole. Failure reasons and the steps inside a specialist are never cut. Text in the transcript and the approval card is at least 12px, with more contrast.

## 0.22.0

A chat that lays itself out by its own width, uploads that show progress and let you keep typing, queued messages with Steer, sortable and correctly dated tables, and host actions on chat media. Several props and defaults change behaviour; read **Behavior changes** before upgrading.

### Features

- **Thread layout follows the chat's own width (`layout/ThreadLayoutProvider.tsx`, `layout/layout-tiers.ts`, `interactions/WorkPanel.tsx`, `interactions/WorkPanelInline.tsx`)**: `ChatLayout` measures its host and switches between a `wide` tier (above 700px) and a `narrow` tier (below 660px). Wide hosts get the result panel as a resizable side column; narrow hosts render it inline as a collapsible card that can open full screen. The conversation stays interactive while the panel is inline and is made inert only while it is open full screen. `ThreadLayoutProvider`, `useThreadLayout`, `THREAD_LAYOUT`, `classifyTier`, `deriveTier` and their types are exported from `/styled`. The resize separator follows the width that actually renders, capped at 60% of the measured layout (never above 800px), for both keyboard and pointer.
- **One compact document toolbar for result panels (`interactions/WorkPanelHeader.tsx`, `interactions/WorkPanel.tsx`)**: every result type gets a 40px toolbar with icon and title, on a flat surface with one divider. `WorkPanel` takes an optional `icon`, `label`, opt-in `keepMounted`, footer and content-scroll props. `useWorkPanelTitle()` lets embedded content avoid repeating the title. `WorkItemHeader` gives cards a shared identity and navigation (`titleId`, `headingLevel`, `status` hooks), and `WorkPanelActions` places domain actions in the persistent panel footer.
- **Result panels keep your place (`interactions/WorkPanel.tsx`, `interactions/WorkPanelInline.tsx`, `interactions/focus-trap.ts`)**: closing a panel returns focus to what opened it, else to where focus entered it from, else to the conversation, and leaves focus alone when you are already working elsewhere. Escape in a text field, select or ARIA slider does not close a side or inline panel. Content that already holds focus when the panel opens keeps it. An expanded inline card scrolls its content and keeps its footer actions in view when the host limits its height.
- **Queued messages and Steer (`styled/MessageComposer.tsx`)**: with the new `queue` prop (`MessageComposerQueue`), sending during a turn goes to `onSubmit` for the host to queue instead of being blocked. Queued messages show in a tray above the composer with Steer (Send now when not streaming), Edit and Remove. `QueuedMessages` and `QueuedComposerMessage` are exported. Without `queue` the composer behaves as before.
- **Upload progress, cancellable uploads and sends that wait (`styled/MessageComposer.tsx`)**: `onUploadFile(file, options?)` receives `UploadFileOptions` (`onProgress(loaded, total)`, `signal`). File chips show a progress ring and size ("12 / 33 MB"), and removing a file aborts its upload. Send pressed during an upload reads "Sends when uploaded" and sends once the upload finishes; pressing again cancels. If an upload fails, the draft stays in the composer. `onSubmit` gets an optional fourth argument, `uploadedAttachments`. Empty (0-byte) files are refused with a "File is empty" chip. `WelcomeScreen` forwards `onUploadFile`. `UploadedComposerAttachment` and `UploadFileOptions` are exported.
- **Next-message links in answers (`client/useMiiflowChat.ts`, `styled/Message.tsx`)**: an answer can suggest the next message inline with `<next-message actual="…">label</next-message>`, which sends `actual` (or the label) through `ChatProvider`'s `onSendMessage` in one click. Hosts using `useMiiflowChat` opt in with `nextMessageLinks: true`, and only when their message renderer supports those links; headless and custom renderers stay off by default. `MessageComposer`'s `followUpSuggestions` prop and `FollowUpSuggestionsPlugin` are deprecated on arrival: the prop is ignored, and both go in the next major version.
- **Host controls in the composer and welcome screen (`styled/ComposerToolbar.tsx`, `styled/WelcomeScreen.tsx`, `styled/ChatLayout.tsx`)**: `MessageComposer` takes `toolbarSlot`, `WelcomeScreen` takes `composerToolbarSlot` and `section` (`"all"`, `"intro"` or `"suggestions"`), `ComposerToolbar` takes `startSlot`, and `ChatLayout` takes `welcomeFooter`. Composers with `@` or `/` providers expose Add context and Skills controls; Attach now comes first. The default hint reads "Enter to send · Shift + Enter for a new line" and shows without focus, except in composers up to 640px wide and on touch screens. Welcome suggestions accept `{ message, title, description?, icon? }` with an optional `emblem` slot; string suggestions still work. `WelcomeScreen layout="intro"` with `ChatLayout showComposerOnWelcome` keeps the bottom composer.
- **Stable history scrolling (`styled/StableMessageList.tsx`, `styled/MessageList.tsx`)**: passing `scrollAnchorId` (`null` when there is no local send) turns on one scroll controller. It opens at the end, glides a sent question to the top (instant under `prefers-reduced-motion`), follows a reply that outgrows the screen once the reader scrolls back down, and keeps the first visible message in place when older ones are prepended. `scrollPreviousItemPeek` keeps a sliver of the previous turn. `history={{ hasOlder, loading, error, onLoadOlder }}` adds paging back with retry. The scroll control becomes a "Jump to latest" pill more than 800px from the bottom; `ScrollToBottomButton` takes a `label`. Callers that leave out `scrollAnchorId` keep the original engine.
- **Host actions on chat media (`styled/MediaLightbox.tsx`, `styled/MediaGenerationCard.tsx`)**: `ChatProvider` accepts `renderMediaActions(media, { surface, origin })`, drawn on media tiles (galleries, attachments, inline previews, finished background videos) and under the item in `MediaLightbox`. A click on an action never opens the lightbox. `MediaLightbox` takes its own `renderActions`, and the action context carries `close()`. `MediaItem` and `MediaChunkData` carry `fileAssetId`, `sourceUrl`, `creativeId`, `creativeUnsaved` and `creativeHasStoredMedia`. `MediaLightbox`, `useMediaLightbox` and the media types are exported from the root and `/styled`.
- **Background work in the transcript (`styled/transcript/ToolActivity.tsx`, `utils/background-wait.ts`, `styled/TranscriptFlow.tsx`)**: `ToolActivityProvider`, `useToolActivity` and the `ToolActivity` / `ToolActivityResolver` types let a host drive a tool's lane status, label and details. `ToolActivity.active` and `defaultExpanded` control the header ("Background work", "Needs attention") and folding. While work is active, timestamps and completion actions are hidden with their space kept. `ToolActivityProvider`, `readBackgroundWait`, `isBackgroundWaitOpen`, `BackgroundWait` and the `StreamingChunk` type are exported from the root, `TranscriptFlow` from `/styled`. `StreamingChunk.backgroundTaskId` and `backgroundWaitId` bind each tool card to its own durable wait.
- **Approvals (`styled/ToolApprovalPanel.tsx`)**: `onApproveStanding` and `standingApprovalLabel` add a third action that approves this call and later calls of the same tool, for a scope the host decides (`slots.StandingApprovalButton` replaces it). `ToolApprovalSlots` accepts `Header` and an `actionsAfterDetails` hook. Enter approves only when focus isn't on another control.
- **Clarification as a work item (`styled/ClarificationPanel.tsx`)**: clarification uses the shared work-item card and can expand into the result panel without losing answers. Optional `feedback` travels with it. Answers stay visible until the host accepts the submission or replaces the prompt; `ActionSubmission` and `InteractionActionRequest` give host adapters a shared acceptance lifecycle with stable retry keys. Native interaction results say "Loading…" while they load and "Couldn't load this result." on failure, with a Retry that keeps focus; `useMiiflowChat({ nativeInteractions: true })` advertises support only when the host mounts the renderer and an authenticated `InteractionProvider`.
- **Sortable assistant tables (`styled/visualizations/TableVisualization.tsx`, `utils/table-ordering.ts`)**: header sort buttons with `aria-sort` cycle ascending, descending, off. Dates sort as dates and empty values go last. Number, currency and progress columns align right with tabular numerals. Cells take keyboard focus, show their full text on focus, and copy with Cmd/Ctrl+C. String cells render markdown http(s) links as links. `compareTableValues`, `parseTableDateOnly`, `tableBadgeTone` and `TableCellText` are exported from the root.
- **Tone tokens (`styles/`)**: `--chat-tone-{neutral,info,success,warning,danger}-{fg,bg}` (light and dark defaults) and optional `--chat-table-header-ink` / `--chat-table-rule`. Tables, KPI blocks, citation, attachment and command chips draw from them on one chip size, so hosts can map them to their own palette. Markdown tables follow `---:` / `:---:` column alignment and drop the tinted header band and rounded frame.
- **Media and uploads (`utils/media-generation.ts`, `utils/media.ts`, `styled/ReservedImage.tsx`)**: the live generation card covers `image_generate`, `image_edit`, `video_generate`, GPT Image Sunburst and Nano Banana 3 / 2.1 / 2 Lite, and sizes its placeholder from the requested aspect ratio (now including 4:5, 5:4, 3:2, 2:3). Message and markdown images reserve their box before they load (`Attachment.width` / `height`, default 320×240). A failed preview reads "Preview unavailable: <filename>". The default upload allow-list adds XML and uses registered video MIME types, so `.mov` uploads are accepted.
- **Editing and citations (`styled/Message.tsx`, `styled/CitationSources.tsx`)**: Edit message uses the rich-text input, so `@` mentions come back as chips. Esc cancels, Cmd/Ctrl+Enter sends. A citation source whose payload is JSON or a Python literal shows as a nested key/value list in the Formatted view. `MessageActionBar` and `Message` accept `confirmedCorrect`, which shows "Thanks!" instead of the thumbs. `SuggestedActions` accepts an `icon`.
- **Composer typeahead exports (`/composer`)**: `TypeaheadActiveDescendant` and `useDetachIdleTypeaheadAnchor`, exported from `@miiflow/assistant-ui/composer`, give custom Lexical typeaheads the same `aria-activedescendant` and idle-anchor handling as the built-in `/` and `@` menus.

### Bug Fixes

- **A dropped connection left the chat working forever (`client/stream-liveness.ts`, `client/useMiiflowChat.ts`)**: a stream that closes before the answer finishes now fails with a message asking the reader to refresh and check for a result before retrying. When the server sends heartbeat frames, 60 seconds of silence counts as a dropped connection; servers that send none are never timed out. `createStreamLiveness`, `StreamInterruptedError` and `STREAM_INTERRUPTED` are exported from `/client` for hosts that read the stream themselves.
- **One key press could decide several approvals (`styled/ToolApprovalPanel.tsx`)**: with more than one approval waiting on the page, Enter and Esc no longer act on any of them. Each is decided with its own buttons, and the shortcut hint shows only when one is waiting.
- **A run that failed after answering hid its answer (`styled/TranscriptFlow.tsx`)**: an answer the server marked final now shows as the conclusion under a failed run. The header still says the run failed.
- **Failed steps showed internal text (`styled/transcript/WorkLanes.tsx`)**: a failed step's row shows the reason itself, without the `[ref:…]` citation key or the "Tool execution failed" wrapper. Citation keys are also removed from the expanded tool output.
- **Pie chart labels clipped in narrow chats (`styled/visualizations/ChartVisualization.tsx`, `styled/visualizations/pie-label-layout.ts`, `styled/visualizations/usePieLabelLayout.ts`)**: outside slice labels ("Microsoft: 8%") were placed from the chart height only and could run past the chart edge in a phone-width or side-panel chat. The pie now measures its width and keeps every label inside the box: it keeps the default pie where labels fit, shrinks it slightly when that is enough, and otherwise moves "name: pct%" into the legend, which wraps and stays on even when `config.legend` is false. Legend shares use `--chat-text`, falling back to `#1D2033` in hosts that do not load the package tokens (such as the extension side panel), with the swatch in the slice colour, and the chart grows taller rather than squeezing the pie under a long legend: the legend height counts every line of an item that wraps inside itself (a long "name: pct%" in a narrow side panel chart), at the chart box's own font size and line height, so the pie keeps at least a 60 px radius and the legend stays inside the chart box. `computePieLayout`, `usePieLabelLayout` and the related helpers and types are exported from `/styled`, so a host chart can use the same layout.
- **Long source links in the citation dialog (`styled/CitationSources.tsx`)**: a long URL wraps inside the dialog on a phone, its full address is the link's accessible name and hover title, and its colour is readable in both themes.
- **Error text was hard to read in dark mode (`styles/tokens.css`)**: `--chat-error` has its own dark value.
- **Table dates showed a day early west of UTC (`styled/visualizations/TableVisualization.tsx`)**: date-only `YYYY-MM-DD` values were parsed as UTC midnight. They show their calendar day now, and a value that isn't a date shows as written instead of "Invalid Date".
- **Table link cells linked plain words (`styled/visualizations/TableVisualization.tsx`)**: a cell is a link only for an absolute http(s), mailto or tel URL, an in-app `/path`, or a bare domain. Link colours are readable in dark mode.
- **Missing borders (`styled/visualizations/TableVisualization.tsx`, `styled/ClarificationPanel.tsx`)**: the table header rule and the clarification text field's accent border are back. `cn()` had read the arbitrary colours as border widths and dropped them.
- **The embedded chat failed for good after its empty thread was swept (`client/useMiiflowChat.ts`)**: a `thread_not_found` 404 now replaces the session, re-registers runtime tools and resends the turn once.
- **Media generation frames lost their ratio (`styled/MediaGenerationCard.tsx`)**: portrait frames narrow instead of being cut off, and a wide frame in a narrow chat no longer clips its status text.
- **Focus escaped modal dialogs (`styled/MessageActionBar.tsx`, `styled/MediaLightbox.tsx`, `styled/CitationSources.tsx`)**: the "Share feedback" dialog, the media lightbox and the citation source dialog keep Tab inside and return focus to what opened them. Feedback category chips are toggle buttons with `aria-pressed`. The overlay focus trap reaches native `video` and `audio` controls.
- **Composer menus pointed `aria-activedescendant` at nothing (`composer/CommandTokenPlugin.tsx`)**: the attribute is removed while the `/` or `@` list is empty or loading, follows the pointer highlight, and empty "Typeahead menu" listboxes no longer stay in the page. Command chips use the label from `ChatProvider`'s `resolveCommandToken`, and a sent `@<id>:<kind>` token renders as its chip.
- **Keyboard and screen-reader gaps**: a hidden "Jump to latest" button is no longer a Tab stop (`ScrollToBottomButton`). A `WelcomeScreen` that scrolls with nothing focusable becomes a focusable region. Video placeholders without a poster no longer hide their label under the play circle. Clarification focus rings are no longer clipped. Holding Enter can't send the draft, and IME Enter is left to composition (`LexicalChatInput`).
- **Declining an approval stored an invented reason (`styled/ToolApprovalPanel.tsx`)**: Decline calls `onReject()` with no reason instead of "User declined this action". Approval evidence no longer implies a tool finished; execution status drives live lanes.
- **Layout and render defects**: long links wrap inside message bubbles (`styles/prose.css`). A run reloaded mid-way no longer leaves its activity rail open unless the reader scrolled up. A live reasoning step keeps its entrance animation, revoked blob URLs from a previous media scope no longer flash, and `useStreaming`'s `abortSignal` updates in the render the stream starts. Add context collapses to icon-only at the compact breakpoint, like Attach and Skills.

### Behavior changes

- **Tables keep the agent's row order.** Before, they were sorted by the first column ascending. Numeric columns align right by default.
- **Clarification controls are native radios and checkboxes.** Question tabs are replaced by a step list in the footer. Selecting no longer advances on its own: use Previous/Next, or Enter in the text field. Hosts querying toggle buttons must use the radio/checkbox roles and checked state. Retained panels are hidden and inert; key editors by their domain target.
- **`CommandProvider.fetch` may return `{ commands, error? }`.** Providers returning arrays stay valid. Direct callers must normalise with `Array.isArray(result) ? result : result.commands` and handle `result.error`. `composerRef` exposes `appendText` and `focus`.
- **`VisualizationActionHandler` must acknowledge.** Return `{ accepted: true }` only after accepting a submission, and `{ accepted: false }` or throw on rejection; `void` is no longer accepted. The unacknowledged `visualization-form-submit` window-event fallback is removed.
- **Product images load from their source only after the user chooses to load them.**
- **The built-in welcome input is `MessageComposer`.** It keeps text and files when an async send rejects or returns `{ accepted: false }`, and applies the same file validation as the active composer.
- **Default upload allow-list.** The unregistered `video/mov`, `video/wmv`, `video/flv` and `video/mkv` names are replaced by their registered MIME types. `onReject` gets `undefined` when Decline is pressed with no reason.

### Dependencies

- **`react-syntax-highlighter` ^15 → ^16 (security).** v15 pulled in `prismjs ~1.27.0`, which has a DOM-clobbering advisory (GHSA-x7hr-w5r2-h6wg, fixed in 1.30.0). v16 depends on `prismjs ^1.30.0`. `refractor` 5 is ESM-only, so CJS test tooling (for example Jest) may need to transform it.
- **Other runtime dependencies:** `react-markdown` ^9 → ^10.1, `@shadcn/react` ^0.2 → ^0.3.1, `tailwind-merge` ^2.6.1, `remend` ^1.4, `@chenglou/pretext` ^0.0.5. Peer dependencies are unchanged.

## 0.21.0

KPI blocks whose arrows agree with their numbers, live placeholders for image and video generation, and file links in an answer that open the file. 0.19.0 and 0.20.0 were never published to npm; this is the first release to carry them.

### Features

- **KPI cards state facts; the renderer does the arithmetic (`styled/visualizations/KpiVisualization.tsx`, `styled/visualizations/kpi.ts`)**: the arrow follows the sign of `change`, and its colour comes from the new `polarity` (`higher_is_better` / `lower_is_better` / `neutral`; none means a grey chip). `KpiMetric` gains `previous`, `status` (good/warning/bad, for a judgment that isn't a delta), `note`, `breakdown` (`[{ label, value, share }]`) and `meter` (`{ value, label }`). The block is one panel with hairline dividers; the hero is a full-width band that shows its breakdown, sparkline or meter beside the value, and cells wrap in balanced rows. The schema coerces off-enum `polarity`/`status` and nested numbers, so one loose field no longer fails the whole block. The shared logic is exported as the `kpi` namespace from `styled`, along with the `KpiPolarity`, `KpiStatus`, `KpiBreakdownItem` and `KpiMeter` types. **Behavior change:** `metric.color`, `config.colors`, `config.animate` and `isStreaming` are now ignored (still on the type), and `trend` is read only when `polarity` is absent — a payload sending `trend: "down"` with `"+5%"` now shows an up arrow. Send `polarity` (and `status` for judgments) instead.
- **Live media generation (`styled/MediaGenerationCard.tsx`)**: an image or video generation tool call holds a slot the size of its aspect ratio, with an animated placeholder, instead of a bare tool spinner, and resolves to the finished media or a failed / interrupted / unavailable state. Background video jobs are polled through `ChatProvider`'s new `resolveMediaGeneration(jobId, signal)` — bounded, backing off on errors, with a "Refresh preview" retry — and become a playable `<video>`. Without a resolver the card says the video is processing.
- **Links to a message's files (`styled/markdown/artifact-references.tsx`)**: `[Report](ARTIFACT:id)` in an answer opens that file through `Message`'s `onArtifactOpen`, or its download URL. `MarkdownContent` takes new `artifacts` and `onArtifactOpen` props. An id that names no file on the message renders as plain text, and `stripInlineMarkers` keeps a marker link's label.
- **Approval outcomes in the activity lanes (`styled/transcript/WorkLanes.tsx`)**: a tool whose approval was decided reads "Approved" or "Declined" and counts as finished, from the new `StreamingChunk.approvalOutcome`. `ActivityLabels` gains `approved` and `declined` keys — code building a complete `ActivityLabels` object (not the `Partial` the `activityLabels` prop takes) must add them. A transcript waiting on a background task reads "Waiting for background task".
- **Currency per table column (`styled/visualizations/TableVisualization.tsx`)**: `TableColumn.currencyCode` (ISO 4217) formats a `currency` column in that currency. **Behavior change:** a `currency` column without `currencyCode` used to be formatted as USD and now renders as a plain number; set `currencyCode: "USD"` where you relied on the old default.

### Bug Fixes

- **A file link in an answer opened the current chat in a new tab (`styled/markdown/components.tsx`, `styled/markdown/MarkdownBlock.tsx`)**: react-markdown blanked the unknown `ARTIFACT:` scheme to `href=""`. Marker links are now resolved, and no `<a href="">` is drawn for any scheme: a link the URL allowlist rejects renders as its label.
- **Skill-only messages showed an empty bubble (`styled/markdown/components.tsx`)**: skill chips were stripped as routing scaffolding. Only mode chips are hidden now, so a selected skill shows in the message body.
- **KPI text spilled into adjacent cards (`styled/visualizations/KpiVisualization.tsx`)**: long notes, values, units and change chips wrap inside their cell, and breakdown value columns shrink in narrow panels.
- **Repeated calls to one tool inside a specialist shared a result (`client/useMiiflowChat.ts`)**: nested tool calls were matched by name, so a second call overwrote the first. They are matched by `tool_call_id` now, and a completed tool chunk carries its observation in `content`.

## 0.20.0

The ordered agent transcript is redrawn as an activity rail: where execution is now, and what ran at the same time.

### Features

- **Activity header (`styled/transcript/RunHeader.tsx`)**: the full-width grey toggle is replaced by a content-width strip — mark, state, a ticking clock, and live agent/call counts — with a travelling line under it while the run works. On completion it reads "Worked for …" and folds the activity above the answer, as before.
- **Rail and parallel lanes (`styled/TranscriptFlow.tsx`, `styled/transcript/WorkLanes.tsx`)**: speech, reasoning and work sit on one rail; only the live slot carries the activity accent. Work that ran concurrently forks into lanes — specialists dispatched from one step, or tool calls whose measured run intervals overlap — each with a status light, current action and timer, and merges into one line with wall time, total work and the speed-up. Any lane expands inline: a specialist's steps, or a tool's call and output.
- **Customisation**: `Message` takes `activityMark(state, { live })` for a host mark (the package draws an unbranded one in `--chat-activity`), and `activityLabels` to override any string (`DEFAULT_ACTIVITY_LABELS`, `ActivityLabels`, `ActivityMarkRenderer`, `ActivityState` are exported). A host that only sets `waitingMark` keeps it while the run works. New optional CSS variables: `--chat-surface` (tokens.css), `--chat-activity`, `--chat-rule`; `BrandingData.fontFamilyMono` maps to `--chat-font-mono`. Every connector is drawn opaque (text mixed into `--chat-surface`), so crossing lines never darken.
- **Motion only where it carries information**: entrances play only for slots that arrive while the reader watches; a transcript loaded finished mounts still; `prefers-reduced-motion` stops all of it.

### Bug Fixes

- **A second, empty avatar under every running transcript with specialists (`styled/Message.tsx`)**: the legacy reasoning panel's standalone avatar was gated on reasoning steps but not on the panel itself, so it rendered beside the transcript that replaced the panel.

## 0.19.0

Entity references: an assistant's mention of a host-side object (a schedule, a workflow run, a report…) renders as a named chip that navigates in-app and can carry a hover card.

### Features

- `EntityText`: plain-text values (a table visualization's string cells) render their entity ids as the same chips the Markdown link form gets; `EntityReference` reads the host resolver from `ChatRenderContext` when rendered outside a Markdown body. `TableVisualization` string cells use it.
- **`entity:` links (`styled/markdown/entity-references.tsx`)**: a Markdown link whose destination is `entity:<kind>/<id>` renders as a chip instead of an anchor. The wire form carries only kind, id and the label the host's server baked in; the host supplies the rest through `ChatProvider`'s new `resolveEntity({ kind, id, label })` — `label`, `icon`, `href`, `onNavigate` (in-app navigation; modified clicks still follow `href`) and `renderHoverCard(trigger)`. With no resolver, or an unknown kind, the chip still shows the label: an unresolved reference never renders as a dead link or a raw id.
- **Bare ids while streaming**: `ChatProvider`'s `entityPrefixes` (prefix → kind, e.g. `{ sched_: "schedule" }`) lets the renderer promote a bare id — the model's own text before the host links it, or a message persisted before linking existed — to the same chip. Ids inside code blocks, existing links and URLs are left alone; an inline code span that is exactly one id is promoted. Hand a stable object: the regex is cached per map identity.
- `ENTITY_HREF_SCHEME`, `entityHref`, `parseEntityHref` and the `EntityResolver` / `EntityResolution` / `EntityReferenceInfo` types are exported from the package root.

## 0.18.0

Streaming without layout shift, and an embedded widget that recovers from a lost connection instead of going dead. Plus mobile composer and keyboard/screen-reader fixes.

### Bug Fixes

- **Every token remounted the whole answer (`styled/MarkdownContent.tsx`)**: the react-markdown `components` map was built inline on each render, which hands React a new component type for every `<p>`, `<li>` and `<code>` — and React answers a new type by unmounting and rebuilding the subtree. Every streamed delta re-parsed the full document and tore its DOM down; images re-requested, code re-highlighted, text selection lost. The overrides are now defined once at module scope (`styled/markdown/components.tsx`) and read their inputs from a render context. The document is split into top-level blocks (`marked` lexer) rendered by a memoised `MarkdownBlock`, so only the block still receiving text re-parses.
- **Completion remounted it again (`styled/Message.tsx`)**: the body swapped from a `StreamingText` wrapper to a bare `MarkdownContent` when `isStreaming` flipped. One tree now, for both states; `StreamingText` is deprecated. The timestamp/action row is in the layout from the first token, invisible, so nothing below the answer moves when it lands.
- **Unterminated markdown flashed (`styled/markdown/repair.ts`)**: `**bold` showed as asterisks, then re-laid-out bold when the close arrived; an open fence swallowed the rest of the message as prose-turned-code. The live block's tail is repaired with `remend` and an open fence is closed, so the styled form appears from the first token.
- **One React commit per model token (`client/useMiiflowChat.ts`)**: `onMessageUpdate` fired per SSE frame. Frames are now coalesced to one update per animation frame (`client/frame-scheduler.ts`); a commit is a snapshot of the accumulators, so frame order cannot be inverted by batching. `parseSSEStream` takes `{ schedule }` for tests (`scheduleSync` restores per-frame updates).
- **The reasoning panel folded from the full trace, unlocked (`styled/reasoning/ReasoningStream.tsx`)**: at completion it painted every step open for a frame, then folded, with no scroll lock. It now folds the window that was on screen and locks the transcript for the fold. It also folds the moment the answer starts (`answerStarted`, derived by `Message` from the text), so nothing above the streaming text changes height while it types; the header keeps counting and offers "Show N steps". A trace the reader opened stays open.
- **Three waiting affordances swapped before the first token**: typing dots, then a thinking row, then the panel — each a different height. The panel now owns the whole run for an assistant row: a waiting line (`waitingLabel`, `waitingMark`), the live steps and the finished summary are three faces of one element with a constant header height.
- **One lost connection left the widget dead (`client/useMiiflowChat.ts`, `client/network.ts`)**: browsers report an unreachable backend as a bare `TypeError` ("Load failed" on iOS), and the hook treated it as final: init failed once and never retried, and a message sent afterwards was silently dropped. Init now retries network failures, 5xx and 429 with backoff (up to 30s) and immediately on the browser's `online` event; a cached token is dropped only when the server actually rejects it. `error` clears as soon as init connects, and a message sent before then waits for the session instead of vanishing.
- **A failed send said "Sorry, I encountered an error" whatever happened (`client/failure-text.ts`)**: a network failure now says either that the message may not have been sent or that the reply was cut off after the server received it, in the transcript and in `error` alike. Nothing is resent automatically — the server does not deduplicate turns, so a replay could run a turn (and its tool actions) twice. Stop pressed while a send waits for its session removes that turn at once and `onUserMessageCreated` never fires; a stopped send no longer clears a newer send's streaming state.
- **A websocket reconnect could move the conversation to a new, empty thread (`client/useMiiflowChat.ts`, `client/session.ts`)**: any handshake failure was treated as a bad token and re-ran init, which starts a fresh thread once the current one has messages and drops the registered client tools; after three failures it stopped reconnecting for good. The socket is now keyed on the thread, so a token update no longer closes a healthy connection. An expiring token is refreshed through `/api/embed/refresh`, and a refreshed token is applied only to the thread it was issued for (a refresh that lands after `startNewThread` is dropped, in the websocket and the media loader alike). After repeated failures the widget checks the session instead of guessing: it keeps waiting while the backend is unreachable, restarting or rate limited, and gives up — with a log line — only when the session is refused or checks keep succeeding without the socket opening. It reconnects immediately on `online`. Concurrent refreshes of one token share a single request. Requires a backend whose refresh endpoint re-issues for the token's own thread; against an older one, an older tab of a visitor with several tabs open gives up its socket rather than switching threads.
- **Phones zoomed into the composer on focus (`composer/LexicalChatInput.tsx`, `styled/MessageComposer.tsx`, `styled/WelcomeScreen.tsx`)**: iOS zooms into any focused field under 16px, and the editor was 14px (the welcome composer re-applied 14px on top). The editor and its placeholder are now 16px below the `md` breakpoint, desktop keeps 14px, and the welcome composer is 16px at every width.
- **The composer could be squeezed off screen (`styled/ChatLayout.tsx`)**: in a short viewport — a phone with the keyboard open — the footer shrank along with the message list. It no longer shrinks; only the history gives up height.
- **The clarification panel could not be completed from the keyboard (`styled/ClarificationPanel.tsx`)**: radio groups skipped choices, Enter selected nothing, focus was lost when the question changed, and Enter in the last custom answer did nothing. Choices are now toggle buttons (`aria-pressed`), so Tab reaches each one and Enter or Space selects it; focus follows the active question; Enter in a custom answer advances or submits; question tabs are named ("Question 2 of 3, answered") and tied to their panels. Hosts that styled or queried the old `radio`/`checkbox` inputs need to update.
- **Screen readers announced an unnamed text box (`composer/LexicalChatInput.tsx`)**: the placeholder is painted over the editor, not an attribute. The editor now carries `aria-label` and `aria-multiline` from the new `ariaLabel` prop (default "Message"); pass a stable name, not a rotating placeholder.
- **A tool step with no description showed its raw name (`styled/reasoning/tool-label.ts`)**: `apply_report_patch` rendered in monospace in the step list, event timeline and live label. It now reads "Apply report patch" in body text, with the raw name kept in the hover title; `RunStepTool.label` holds the readable name when `isSlugOnly` is true.
- **`useStreamingMinHeight` reserved the wrong height and dropped it at completion**: it measured plain text at line-height 1.5 while prose renders at 1.65 under a 37em cap, ignored block margins, bailed on fences, and released in one frame at the end. Removed; the transcript reserves a live turn's space from the viewport instead (see `MessageList`). `measureMessageHeight` / `clearMeasurementCache` remain exported but are deprecated.

### Features

- **Anchored turns (`styled/MessageList.tsx`)**: opt a turn in with `data-message-id` and `data-scroll-anchor="true"` on the direct child and the user's message pins near the top while the answer streams down into reserved space (`--chat-turn-fill`), ChatGPT-style. Hosts that pass plain rows keep the following behaviour. New props `scrollPreviousItemPeek` and `defaultScrollPosition`.
- **Per-word reveal (`styled/markdown/rehype-animate-words.ts`)**: newly arrived words in the live block fade in over 160ms (`--chat-word-in-ms`). A block keeps its (inert) word spans once it has streamed, so completion re-renders nothing; blocks that never streamed carry no extra markup. Honours reduced motion. `MarkdownContent` gains `isStreaming` and `animateText`.
- **Lists re-parse one item at a time (`styled/markdown/split-blocks.ts`)**: a tight list is one `<ul>`/`<ol>` built around per-item memoised blocks, so a growing list — the commonest answer shape — re-parses only the item still receiving text instead of the whole list on every frame.
- **`ChatRenderContext` (`context`)**: the render inputs (`resolveCommandToken`, `isDarkSurface`, `onVisualizationAction`, `viewerRole`) on their own context, so a message body does not re-render when the message list changes.
- `Message` is memoised. Pass referentially stable callbacks to benefit.
- **`NetworkError`, `isNetworkError` (`client`)**: tell "could not reach the backend" apart from an answer the backend gave. Every embed call — `initSession`, `createThread`, `uploadFile`, `sendToolResult` and the rest — now rejects with `NetworkError` when the connection fails, including a response body that drops midway, where it used to reject with a bare `TypeError`. HTTP failures now include the response body in their message.
- **`humanizeToolName` (`styled`)**: the readable form of a tool's name, as used by the step list.

### Deprecations

- `StreamingText`, `justCompleted`, `measureMessageHeight`, `clearMeasurementCache` — removed in the next major.

## 0.17.0

### Bug Fixes

- **Every message remounted twice per turn (`client/useMiiflowChat.ts`, `types/message.ts`)**: the hook replaced the `assistant-pending-…` placeholder with a freshly minted `assistant-…` message on the first frame, then renamed that to the server's id at completion. Consumers key rows on `msg.id` (as the README shows), so React unmounted and remounted the whole message both times — the second as a hard cut from the live reasoning steps to the finished answer: `StreamingText` swapped for `MarkdownContent`, the reasoning panel remounted collapsed with its "already seen" and expanded state reset, and the reserved streaming height released, all in one commit. A message now keeps the id it was created with for its whole life; the persisted id arrives as the new `ChatMessage.serverId` (on the user message too, in place of the mid-stream id rewrite). Send that one back to the server; key on `id`. A turn that fails after content has streamed now keeps the partial message, finalized, ahead of the error bubble instead of leaving it marked streaming; a turn that ends without a single frame touching the message drops the placeholder instead of leaving it waiting forever.
- **Blank row instead of the waiting indicator during internal tools (`styled/Message.tsx`, `styled/reasoning/ReasoningStream.tsx`)**: `Message` opened the reasoning panel as soon as any reasoning chunk existed, but `buildRunSteps` drops `tool_search`, `create_plan`, `unknown` and `dispatch_assistant`, and the panel renders nothing for zero steps — so a turn opening with `tool_search` (most turns on a tool-heavy assistant) hid the indicator and drew nothing until the first real tool. The gate is now the built steps, computed once in `Message` and handed to `ReasoningStream` through a new `steps` prop.
- **Reasoning steps snapped shut at completion unless the host passed `justCompleted` (`styled/reasoning/ReasoningStream.tsx`)**: with the id stable, the streaming→complete edge now happens on one component instance and `ReasoningStream` observes it itself, so the fold into "Thought for …" runs for every consumer. `justCompleted` remains for hosts that still remount the completed message.
- **The setup status line never reached `<Message>` (`styled/Message.tsx`)**: "Getting started…" was exposed only as `statusText` on the hook, with no `Message` prop to give it to, so the waiting state showed a bare dot. The streaming message now carries `ChatMessage.statusText` and `Message` renders it as the indicator's label; a `waitingLabel` prop overrides it.
- **`useMiiflowChat` dropped `visualizations` / `medias` / `artifacts` from its public messages (`client/useMiiflowChat.ts`)**: the 0.16.0 `Message` fallback to `message.visualizations` never reached hook consumers, because the hook's `ChatMessage` mapping omitted the three fields it had collected. Mapped now.

### Internal

- `parseSSEStream` (the test seam) takes `{ optimisticId, assistantMsgId }` in place of a session and an id, never creates a message (`onMessageCreate` is gone), and reports the persisted user message through `onUserMessagePersisted` rather than `onUserMessageIdUpdate`.

## 0.16.0

### Bug Fixes

- **`[VIZ:id]` markers rendered as raw text (`client/useMiiflowChat.ts`, `styled/Message.tsx`, `types/message.ts`)**: `Message` resolves an inline visualization by looking its id up in the `visualizations` it was given, and nothing in the package ever supplied that list — the SSE parser had no `visualization` branch, and `assistant_complete` was read for `metadata.sources` only. So every consumer of `useMiiflowChat` saw a literal `[VIZ:<hex>]` in the answer where the Adlyse app, which implements its own reader, drew a chart. The parser now collects `visualization` frames (replacing by id, since ids are content-derived and a re-render reuses one) and prefers the persisted `message.metadata.visualizations` at completion, because the server prunes renders the assistant left unembedded. `ChatMessage` gains `visualizations`, and `Message` falls back to `message.visualizations` when the prop is omitted — so `<Message message={msg} />` now renders inline charts with no host changes. `medias` and `artifacts` get the same message-level fallback.
- **`artifact` frames were dropped the same way (`client/useMiiflowChat.ts`)**: `ChatMessage.artifacts` was declared but never populated, so inline PDF/HTML cards never appeared for package consumers either. Now collected alongside visualizations.
- **Unresolvable inline markers reached the reader (`styled/Message.tsx`, `utils/inline-markers.ts`)**: the plain-text path stripped `[MEDIA:…]`, and then only when the message had media, so an unmatched `[VIZ:…]` or `[SA:…]` was rendered verbatim. All three are now stripped through one `stripInlineMarkers` helper (newly exported) that shares the parser's marker grammar.
- **`~approx~` struck through everything between two tildes (`styled/MarkdownContent.tsx`)**: `remark-gfm` defaults `singleTilde` to `true`, which GitHub itself does not — a lone `~` opens strikethrough. Assistants write `~` for "approximately" constantly, so any answer carrying two of them ("(~$25 AOV implied, 0.20-0.33x ROAS) … (~$810 AOV implied)") rendered the whole span struck out. The plugin is now configured with `singleTilde: false`, so only `~~text~~` strikes.

### Features

- **`HANDLED_STREAM_EVENT_TYPES` export (`client`)**: the SSE frame types the parser acts on. Pinned in CI against the server's own `SSE_EVENT_TYPES`, so a frame added on the server can no longer be silently ignored here.
- **KPI bento redesign (`styled/visualizations/KpiVisualization.tsx`)**: The bento layout drops the per-index rainbow palette — tinted gradient backgrounds, colored accent stripes, glow shadows, colored labels and a gradient-filled sparkline — for one neutral card: a single gray border, a neutral uppercase label, and a sparkline stroked in `currentColor`. Color now means something, because only the trend carries it, and as text rather than a filled pill. The rhythm tightens with it: gaps 16px → 12px, explicit card min-heights, `mt-auto` bottom-aligning the trend row so hero and satellites share a baseline, retuned `cqi` value clamps, and a wider satellite min track (140px → 168px). Rendering-only — the `KpiMetric` data contract is unchanged.

### Internal

- `MessageProps.message` is typed `ChatMessage` rather than `MessageData`. Every added field is optional, so a plain `MessageData` still satisfies it.

## 0.15.0

### Features

- **Reasoning rendered as steps in the transcript (`styled/reasoning/`)** *(recorded after the fact — shipped in 0.15.0 without an entry)*: `Message` renders live reasoning through the new `ReasoningStream`: a rolling window of the last three steps while the run is live, older ones fading out above, collapsing to one "Thought for 2:14 · 6 steps" line once it ends. A step is a thought plus the tool calls it justified, built by the exported `buildRunSteps` (with `INTERNAL_TOOLS` / `isInternalTool`) — the single grouping rule shared with durable-trace replay. New `Message` prop `justCompleted`, for hosts whose completed message is a different element from the streaming one.
- **`LexicalChatInput` as a form field (`composer/LexicalChatInput.tsx`, `composer/hydrate.ts`)**: New optional props `submitOnEnter` (default `true`; `false` makes Enter insert a paragraph and Shift+Enter a line break, for a saved-prompt / scheduled-message editor that reads its value from `onChange`), `initialContent` (hydrated once on mount from the same plain-text projection the editor emits, so `/id:kind` substrings become chips again) and `resolveTokenLabel` (display label for rehydrated chips with opaque ids). `onSubmit` is now optional and the imperative handle gains `setContent(text)`. New export `$hydrateFromEncodedText` for hosts that mount their own `LexicalComposer`. Additive — the chat contract is unchanged.
- **Host-attested embed identity (`client/session.ts`, `client/types.ts`)**: `MiiflowChatConfig` gains `userData` — the exact JSON string your server HMAC-signed — and `initSession` now forwards it verbatim as `X-Embed-User-Data` alongside `X-Embed-Signature` and `X-Embed-Timestamp`. Previously `hmac` and `timestamp` were declared on the config and never sent, so a signed session could never verify and every embed fell back to anonymous. All three fields travel together or not at all; `userData` is passed through unserialized because re-encoding it would invalidate the signature. `hmac` is now documented as hex HMAC-SHA256 of `` `${userData}|${timestamp}` `` and `timestamp` as Unix seconds within five minutes of server time.
- **Container-driven KPI visualization (`styled/visualizations/KpiVisualization.tsx`)**: KPI cards now size from their own container — intrinsic `auto-fit` column templates and `cqi`-based `clamp()` value type — instead of Tailwind viewport breakpoints, which mis-sized every card because the chat panel is far narrower than the window. Cards shed columns and step their numbers down as the panel narrows rather than clipping, long labels and values wrap instead of overflowing, and the bento hero/satellite split stacks on container width. Rendering-only: the `KpiMetric` data contract is unchanged.

### Bug Fixes

- **Short user bubbles stretched to full width (`styled/Message.tsx`)**: A viewer bubble shares its wrapper with the timestamp and the invisible hover action bar, so a one-word message rendered a wide bubble padded with what looked like trailing whitespace. The bubble is now `w-fit` and end-aligned.
- **Command chip sat below the text baseline (`composer/CommandTokenView.tsx`)**: Command pills in the composer read as optically low against adjacent text; corrected with a 1px lift.

## 0.14.0

### Features

- **`auth_prompt` visualization (`styled/visualizations/AuthPromptVisualization.tsx`)**: New built-in visualization type that renders a "connect this integration" card when the assistant hits an unauthorized provider or OAuth-protected MCP server. Adds the `AuthPromptVisualization` component and `AuthPromptVisualizationProps` / `AuthPromptVisualizationData` / `authPromptVisualizationSchema` exports, extends `VisualizationType` with `"auth_prompt"`, and adds an `auth_connect` variant to `VisualizationActionEvent`. The package never runs OAuth itself — it reports intent through `onAction` and the host drives the flow; without `onAction` no button is drawn. Additive: hosts that register their own `auth_prompt` visualization are unaffected.
- **Rewritten message typography (`styles/prose.css`, `styled/MarkdownContent.tsx`)**: All `.chat-prose` rules now live in a single stylesheet shared by both `styles.css` and `styles-no-preflight.css` (previously two hand-maintained copies that had drifted), covering headings, lists, tables, blockquotes, inline and fenced code, heading anchors, and an inverted variant for user bubbles. `MarkdownContent` now applies `.chat-prose` on a wrapper element — under react-markdown v9 its `className` prop was silently dropped, so the stylesheet had been dead CSS. Agent prose spans the full thread width, single newlines render as line breaks (`remark-breaks`), and two new theming tokens are honored: `--chat-font-mono` and `--chat-message-font-size`. Hosts that compensated for the previously-unstyled prose may need to drop their overrides.
- **`isDarkSurface` on `ChatProvider` (`context/ChatProvider.tsx`)**: New optional prop telling the package whether the host surface is dark, for choices CSS variables can't express — currently the syntax-highlighting theme for code blocks. Defaults to `false`. Note: `MarkdownContent` no longer infers dark mode from the OS `prefers-color-scheme` (which rendered dark code blocks inside light apps); dark-surface hosts should pass `isDarkSurface` or the explicit `darkCodeTheme` prop.
- **`streamStartedAt` on `Message` / `ReasoningPanel` (`styled/ReasoningPanel.tsx`)**: New optional epoch-ms prop for the run's durable start time, so the live "thinking for Ns" counter stays correct when the panel remounts (e.g. navigating away from a thread and back) instead of restarting at zero. Omit it to keep the previous mount-relative timing.
- **Pending tool chip at block start (`client/useMiiflowChat.ts`)**: The SSE parser now handles the `is_tool_streaming` frame and shows a pending tool chip the moment a tool-use block opens, rather than waiting for argument generation to finish (tens of seconds of dead air on large tool calls). The later `is_tool_planned` frame merges into that chip by `tool_call_id`.
- **`findToolChunkIndex` export (`client/tool-chunk-matching.ts`)**: New exported helper plus `MatchableToolChunk` / `ToolFrame` types from the `client` entry, giving hosts that write their own SSE reducers the same tool-frame-to-chunk correlation the built-in parser uses. `StreamingChunk` gains an optional `toolCallId` field.
- **Inline image attachments (`styled/MessageAttachments.tsx`)**: Image attachments now render as inline thumbnails that open the shared `MediaLightbox` (Esc to close, arrow-key paging across all images in the message, body scroll-lock) instead of a file chip. Images whose URL fails to load fall back to the downloadable file chip. New optional `align` prop keeps thumbnails flush with right-aligned viewer messages.
- **Sub-agent transfer attribution (`styled/subagent/SubagentPanel.tsx`)**: `SubagentChunkData` gains an optional `transferred` flag for runs where a sub-agent was handed the turn and answered the user directly. When set, `SubagentPanel` still shows the sub-agent's tool work but notes who wrote the answer instead of repeating the reply that already appears as the message body. Additive and backward compatible.

### Bug Fixes

- **Attachment-only messages were swallowed (`composer/LexicalChatInput.tsx`, `styled/Message.tsx`)**: Sending an image with no caption did nothing — the Lexical input dropped submit intent when the text was empty. Submit intent is now emitted unconditionally and the owning composer decides sendability. The transcript had the mirror bug: a caption-less image vanished from history because the content row was gated on text; it now renders when there are attachments.
- **Composer stayed locked across conversations (`styled/MessageComposer.tsx`, `hooks/use-message-composer.ts`)**: The submit latch was held for the whole lifetime of the host's `onSubmit` promise, so a host that kept it open until the assistant finished locked the composer for every other conversation it was reused in. The latch now guards only the submit handshake, and a new optional `isStreaming` prop on `MessageComposer` / `useMessageComposer` is the per-conversation gate — it also blocks Enter, which previously bypassed the Stop-button swap. `WelcomeScreen` gains a matching optional `disabled` prop.
- **Parallel same-name tool calls collapsed into one row (`client/useMiiflowChat.ts`)**: When a turn ran several calls of the same tool at once, frames were matched by tool name, so all of them folded into a single chunk and the wrong row was completed. Id-bearing frames now match strictly by `tool_call_id`; only id-less legacy frames keep the most-recent-same-name fallback.
- **Preamble text left in the answer bubble (`client/useMiiflowChat.ts`)**: The parser now honors `is_answer_retraction`, clearing optimistically streamed answer tokens that the server retracts as pre-tool-call narration; the text re-arrives as a thinking chunk. The existing `is_tool_planned` clear remains as a backstop for older servers.

## 0.13.0

### Features

- **Copy + edit on user messages (`styled/Message.tsx`)**: Viewer (user) messages now surface a hover action bar — copy is always available, and an inline `UserMessageEditor` (Esc to cancel, Cmd/Ctrl+Enter to send) appears when the new optional `onEditSubmit` prop is provided, letting host apps wire ChatGPT-style edit-and-resubmit. Additive and backward compatible: the bar and editor never render without the prop, and existing `Message` / `MessageList` usage is unchanged.

## 0.12.0

### Features

- **Full-width assistant responses (`styled/Message.tsx`)**: Assistant responses now fill the message column instead of being capped at 85% width, matching the reading layout of Claude / ChatGPT / Gemini. User messages are unchanged — still right-aligned, messenger-style, and capped at 85%. The reasoning panel above a response widens to full width so it aligns with the response body. Styling-only: the public `MessageList` / `Message` component APIs are unchanged.

## 0.11.0

**Breaking:** now requires **React 19** (`react`/`react-dom` `>=19`), up from `>=18`. The new scroll engine below is built on React 19. Projects still on React 18 should stay on `0.10.x` until they upgrade — this is published as a minor bump (not a patch) so `^0.10.0` ranges won't pick it up automatically.

### Features

- **Rebuilt chat scroll engine (`MessageList`)**: The styled `MessageList` now renders on the shadcn message-scroller engine (`@shadcn/react`) instead of the in-house `useAutoScroll` hook. Scrolling is more robust — it follows streamed output only while the reader is pinned to the live edge, preserves the reader's position when earlier content changes height (no yank-to-bottom mid-read), and opens the transcript at the latest turn. The public `MessageList` API is unchanged (`children` / `autoScroll` / `showScrollToBottom` / `className`); each direct child is wrapped in a scroll-anchored item internally, and the floating scroll-to-bottom button now derives its visibility from the engine's live-edge state. The legacy `useAutoScroll` hook and headless `MessageList` primitive remain exported for backward compatibility.

## 0.10.0

### Features

- **Instant-paint branding & session caching**: New `initialBranding` prop on `ChatProvider`/`useMiiflowChat` lets the host render the branded shell on first paint without waiting on the network (SSR-safe). The hook also caches the auth token + branding config per visitor in `client/session.ts`, so a returning visitor sees their real branding immediately and the backend can skip the public-key handshake (`Authorization: Bearer` fast path); a rejected stale token transparently falls back to the full handshake.
- **Init-time client tool registration**: New `tools` prop on `MiiflowChatConfig` folds known-at-mount client tool definitions into the `init` round-trip instead of a separate `registerTools()` call. Backward compatible — if the backend doesn't acknowledge the folded tools (`registeredTools`), the hook self-heals with a fallback registration call. Dynamic tools can still be added later via `registerTools()`.
- **Early-send message queuing**: Messages sent before the session finishes initializing now await the in-flight `init()` promise in `client/useMiiflowChat.ts` instead of being silently dropped, so the composer is safe to use the moment it renders.
- **Multi-question `ClarificationPanel`**: Agents can ask several related clarification questions in one panel with tabbed navigation, answered in any order, each with optional free-text input alongside predefined options. New exported `ClarificationQuestion` and `ClarificationAnswer` types capture answers as structured data (no text parsing) for deterministic server-side recording; the SSE parser falls back to the legacy single-question shape for old history.
- **`ComposerToolbar` component**: New reusable toolbar (exported from `styled/`) with an optional attach-file button, keyboard hint, and customizable trailing slot for send/stop actions, shared across `MessageComposer` and `WelcomeScreen` for consistent layout.
- **`LexicalChatInput` enhancements**: New `insertText` imperative handle lets toolbar buttons insert trigger characters (e.g. `/` or `@`) at the caret to open typeahead pickers, plus a new `placeholderClassName` prop; the placeholder now animates on change with Framer Motion (respecting `prefers-reduced-motion`).
- **Chat shell polish**: Smoother animations and transitions across `ChatHeader`, `ChatLayout`, `MessageComposer`, and `WelcomeScreen`; welcome-screen suggestion pills now render as compact bordered buttons with hover states.

## 0.9.0

### Features

- **`resolveCommandToken` provider prop**: New optional `ChatProvider` callback `resolveCommandToken(id, kind) => { label?, tag? }` lets the host app customize how inline command-token chips (e.g. `@<id>:ad-account` mentions) render in both the composer and rendered markdown. Returning `tag` replaces the default uppercase kind pill with a custom node (e.g. a platform logo); returning `label` overrides the id text. The wire format still only carries id + kind, so this is the integration point for resolving display info against the host's data layer.

## 0.8.1

### Bug Fixes

- **Embed WebSocket no longer reconnects forever with an expired token**: `useMiiflowChat`'s reconnect loop captured the session once and reused the same JWT on every retry, so once the token expired the client looped indefinitely with exponential-backoff-capped 403s (~one rejected handshake every 30s per stale tab). The reconnect path now reads the latest `sessionRef.current` on each attempt, detects handshake-time failures (`onclose` before `onopen`), refreshes the session via `initSession`, and caps consecutive auth refreshes at 3 before giving up.

### Security

- **Embed token no longer travels in the WebSocket URL**: `buildWebSocketUrl` previously appended `embed_token=<jwt>` as a query parameter, which leaked the JWT (and the tenant / assistant / thread IDs it carries) into server access logs and any intermediate proxies. The token is now passed via `Sec-WebSocket-Protocol` (`embed-token.<jwt>`) alongside a `miiflow.v1` marker protocol that the server echoes back. Requires server-side support for the new subprotocol; the server remains backward-compatible with older chat-ui versions that still send the token in the URL.

## 0.8.0

### Features

- **Refreshed tool approval UX**: `ToolApprovalPanel` redesigned with a raised CTA, pulsing header indicator, inline parameter-preview chips, keyboard shortcuts (Enter to approve, Escape to decline), and a `slots` prop for brand-aligned overrides. Approval panels now render full-width within the message column. A new `toolLabel` field on `ToolApprovalData` lets callers surface human-readable tool names.
- **Skill tagging in the composer**: New `CommandTokenNode`, `CommandTokenPlugin`, and `CommandTokenView` in `composer/` enable inline skill invocation via `/id:kind` syntax. `ChatComposerCommand` and `CommandProvider` types drive typeahead-based skill selection.
- **`@mode` / `@guideline` / `@ad_account` mentions**: Command-token system extended to recognize `@`-prefixed mentions in both composer input and rendered markdown (`MarkdownContent`, `MessageComposer`) so chips render consistently in drafts and history.
- **Multi-agent handoff infrastructure**: `useMiiflowChat` reworked to support multi-agent orchestration with a new `SubagentChunkData` streaming event, subagent status tracking, and nested rendering via a `SubagentPanel` component.
- **Reasoning panel revamp**: `ReasoningPanel` gains a `HeaderIndicator`, a one-shot halo animation on stream→complete, a "Thought for Xs" duration preview ahead of the summary, and renames output labels from "tools" to "sources" for clarity.
- **Clarification panel scrolling + answered state**: Long multi-part questions now scroll within a `max-h-[40vh]` container. `onSubmit` is optional and a new `answer` prop renders a read-only "answered" state for history scrollback.
- **Branding CSS variable expansion**: New customization points exposed via `useBrandingCSSVars` — `--chat-font-family`, `--chat-approval-accent`, `--chat-approve-bg`, `--chat-reject-bg-hover`, `--chat-clarification-accent`.
- **Internal tools hidden from timelines**: `tool_search` and `create_plan` are now suppressed from `EventTimeline`, `PlanTimeline`, and `ReasoningPanel` to reduce cognitive load when agents discover or plan in the background.
- **Preamble narration cleanup**: `useMiiflowChat` clears narration text emitted before a tool call so it isn't conflated with the final answer.

### Bug Fixes

- **Reasoning panel summary ordering**: "Thought for Xs" now precedes the summary preview in completed reasoning traces.
- **Tool approval layout**: Removed the 80% max-width constraint that visually de-emphasized approval gates inside long messages.

## 0.7.0

### Features

- **Artifact rendering**: New `styled/artifacts/` module with `ArtifactInlineCard`, `ArtifactList`, and a pluggable artifact `registry`. `Message` renders artifact attachments inline; streaming types (`types/streaming.ts`) gain artifact event variants so the agent's `ArtifactResult` marker (PDF, HTML, etc.) flows end-to-end.
- **Message feedback actions**: `MessageActionBar` gains `onReportIncorrect` and `onConfirmCorrect` handlers, with a portaled feedback popover offering category chips ("Incorrect or incomplete", "Wrong data", "Bad recommendation", etc.) plus free-text details. Wires the chat UI into the mistake-recording / hybrid-memory pipeline.

### Bug Fixes

- **`KpiVisualization` numeric change rendering**: Distinguish `0` / `null` / `undefined` for `metric.change`; numeric values now render with a signed prefix (`+1.2`), and `0` no longer hides the trend chip.

## 0.6.0

### Features

- **Table `media` column type**: Render image/video thumbnails inline in tables. Cells accept raw URLs, media objects, or `media_ref:<id>` sentinels that resolve against the message-level `medias` bag. Clicks open a table-wide lightbox that navigates across rows and columns.
- **Message-level media grid + lightbox**: Multi-media messages render as a responsive grid of clickable tiles. Lightbox is portaled into `document.body` (escapes transformed ancestors), locks body scroll, and supports keyboard navigation.
- **Per-cell hover popover**: Replaced the row-wide hover card with a per-cell popover — selectable text, icon-only copy button, fit-content width, viewport-flip when near the edge. Long cell contents line-clamp on the inner `div` so table layout is preserved.
- **`ToolApprovalPanel`**: Human-in-the-loop tool approval UI for confirming mutating tool calls before execution.
- **Streaming min-height**: New `useStreamingMinHeight` hook keeps messages from visually collapsing mid-stream; paired with a `measureMessage` utility.
- **Image compression utility**: `utils/compress-image.ts` for client-side image resizing before upload.
- **System messages in client tools**: Client-side tool handlers now receive system messages in addition to user/assistant turns.
- **Citation + markdown tweaks**: Small UX refinements to `CitationSources` and `MarkdownContent` rendering.

### Bug Fixes

- Add `"media"` to the table column-type zod enum so payloads with media columns pass schema validation (fixes "Invalid table visualization data" error)
- Resolve `media_ref:<id>` cell values against the message's `medias` array so thumbnails render instead of broken image icons
- Plumb `medias` through `Message` → `VisualizationRenderer` → `TableVisualization` so visualizations can see the media bag

## 0.5.2

### Features

- **Floating composer**: Composer no longer reserves a fixed space with a top border; messages scroll naturally behind it with a gradient fade mask on the message list
- **Consistent send button states**: Unified dark button style (`gray-900`/`zinc-100`) across disabled, enabled, hover, and streaming states — replaces the inconsistent grey/white/blue transitions
- **Streaming stop indicator**: Stop button now shows a subtle background flash animation to indicate active streaming

### Bug Fixes

- Fix stop button icon being invisible in dark mode (black icon on black background)

## 0.5.0

### Features

- **Media rendering support**: Export `MediaChunkData` type from `styled` entry point
- **Inline image/video display**: `Message` component renders media items (images, videos) returned by tool executions (e.g., image generation tools) below the message text

### Bug Fixes

- Fix media items not rendering in `Message` component when passed via `medias` prop

## 0.4.0

- Add CI-based bidirectional sync + release v0.4.0
- Add `@miiflow/chat-ui/client` export with `useMiiflowChat` hook, session management, token utils, tool validation
- Add `BrandingData` type and `useBrandingCSSVars` hook
- Refactor `headless.tsx` to use `useMiiflowChat` instead of inline SSE streaming
