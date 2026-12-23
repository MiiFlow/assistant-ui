import { useContext, useEffect, useState } from "react";
import { ChatRenderContext } from "../context/ChatProvider";
import { MediaTileActions } from "./MediaLightbox";
import { formatElapsed } from "./reasoning/atoms";
import type { MediaGeneration } from "../utils/media-generation";

/** Job states that no longer change. */
const SETTLED: readonly string[] = ["completed", "failed", "needs_review"];

export interface GenerationStatus {
  status: string;
  url?: string;
  /** The host's stored file for the finished video, for its media actions. */
  fileAssetId?: string;
}
export type ResolveMediaGeneration = (
  jobId: string,
  signal: AbortSignal,
) => Promise<GenerationStatus>;

/** The longest side of a generation frame, in CSS pixels. */
export const MEDIA_FRAME_MAX = 440;

/** Size a frame to its requested ratio within a MEDIA_FRAME_MAX box. The width
 * carries both caps (a portrait frame gets narrower instead of being clipped by
 * a height cap), so the box always keeps the ratio and never squashes. Accepts
 * "w / h" or a single number, like CSS aspect-ratio. */
export function mediaFrame(aspectRatio: string, kind: "image" | "video" = "video") {
  const parts = aspectRatio.split("/").map((part) => Number(part.trim() || NaN));
  const [w, h = 1] = parts;
  const valid =
    parts.length <= 2 && Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0;
  const fallback = kind === "image" ? 1 : 16 / 9;
  const ratio = valid ? w / h : fallback;
  const widthCap = Math.min(MEDIA_FRAME_MAX, MEDIA_FRAME_MAX * ratio);
  return {
    width: `min(100%, ${Number(widthCap.toFixed(2))}px)`,
    aspectRatio: valid ? `${w} / ${h}` : kind === "image" ? "1 / 1" : "16 / 9",
  };
}

interface PollRun {
  jobId: string | undefined;
  resolve: ResolveMediaGeneration | undefined;
  attempt: number;
  snapshot?: GenerationStatus;
  unavailable: boolean;
  playbackFailed: boolean;
}

function isSameRun(
  run: PollRun | null,
  jobId: string | undefined,
  resolve: ResolveMediaGeneration | undefined,
  attempt: number,
): run is PollRun {
  return !!run && run.jobId === jobId && run.resolve === resolve && run.attempt === attempt;
}

/** `previous` when it belongs to this run, else this run with nothing learned yet. */
function stateForRun(
  previous: PollRun | null,
  jobId: string | undefined,
  resolve: ResolveMediaGeneration | undefined,
  attempt: number,
): PollRun {
  return isSameRun(previous, jobId, resolve, attempt)
    ? previous
    : { jobId, resolve, attempt, unavailable: false, playbackFailed: false };
}

/** One stable slot while a paid background job runs. Polling only reads our
 * status endpoint; it never calls a generation tool or the provider. */
export function MediaGenerationCard({
  generation,
}: {
  generation: MediaGeneration;
}) {
  const resolve = useContext(ChatRenderContext)?.resolveMediaGeneration;
  const [attempt, setAttempt] = useState(0);
  // What one polling run (job, resolver, attempt) has learned. A new run reads
  // as fresh from its first render, with no reset pass in between. No run is
  // revisited: attempt only grows, and a card keeps its job.
  const [run, setRun] = useState<PollRun | null>(null);
  const jobId = generation.jobId;
  const current = isSameRun(run, jobId, resolve, attempt) ? run : null;
  const snapshot = current?.snapshot;
  const unavailable = current?.unavailable ?? false;
  const playbackFailed = current?.playbackFailed ?? false;
  const setPlaybackFailed = () =>
    setRun((previous) => ({
      ...stateForRun(previous, jobId, resolve, attempt),
      playbackFailed: true,
    }));
  useEffect(() => {
    if (!jobId || !resolve) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let errors = 0;
    let polls = 0;
    const update = (patch: Partial<PollRun>) =>
      setRun((previous) => ({
        ...stateForRun(previous, jobId, resolve, attempt),
        ...patch,
      }));
    const poll = async () => {
      try {
        const next = await resolve(jobId, controller.signal);
        if (controller.signal.aborted) return;
        update({ snapshot: next });
        errors = 0;
        if (SETTLED.includes(next.status)) return;
      } catch {
        if (controller.signal.aborted) return;
        if (++errors >= 3) {
          update({ unavailable: true });
          return;
        }
      }
      // Bound a mounted card's polling; a status refresh never regenerates media.
      if (++polls >= 360) {
        update({ unavailable: true });
        return;
      }
      timer = setTimeout(poll, errors ? 10000 : 5000);
    };
    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [jobId, resolve, attempt]);

  const [now, setNow] = useState(Date.now);
  const counting =
    !!generation.startedAt &&
    generation.state === "working" &&
    !(snapshot && SETTLED.includes(snapshot.status));
  useEffect(() => {
    if (!counting) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [counting]);
  const elapsed = generation.startedAt ? (now - generation.startedAt) / 1000 : 0;

  const frame = mediaFrame(generation.aspectRatio, generation.kind);
  if (snapshot?.status === "completed" && snapshot.url && !playbackFailed) {
    return (
      <div className="mf-result my-4" data-arrives="">
        <div className="overflow-hidden rounded-2xl" style={frame}>
          <video
            src={snapshot.url}
            controls
            playsInline
            preload="metadata"
            aria-label="Generated video"
            onError={setPlaybackFailed}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              background: "#111",
            }}
          />
        </div>
        {/* The host's actions (Save, Animate, ...), under the player: its own
          controls take the bottom edge. */}
        <MediaTileActions
          origin="inline"
          placement="below"
          media={{
            id: generation.id,
            url: snapshot.url,
            mediaType: "video",
            fileAssetId: snapshot.fileAssetId,
          }}
        />
      </div>
    );
  }
  const failed =
    generation.state === "failed" ||
    snapshot?.status === "failed" ||
    snapshot?.status === "needs_review";
  const stopped = generation.state === "stopped";
  const needsRefresh =
    unavailable ||
    playbackFailed ||
    (snapshot?.status === "completed" && !snapshot.url);
  const unsupported = !!generation.jobId && !resolve;
  const working = !failed && !stopped && !needsRefresh && !unsupported;
  const noun = generation.kind;
  const title = unsupported
    ? "Video is processing"
    : needsRefresh
      ? "Preview unavailable"
      : failed
        ? `Couldn't create this ${noun}`
        : stopped
          ? "Generation interrupted"
          : `${generation.editing ? "Editing" : "Creating"} your ${noun}`;
  return (
    <div
      className="relative my-4 rounded-2xl border"
      style={{
        ...frame,
        borderColor: "var(--chat-border, #ddd)",
        background: "var(--chat-panel-bg, #f3f2f7)",
      }}
    >
      <div
        role="status"
        aria-live="polite"
        aria-busy={working}
        className="relative flex h-full flex-col items-center justify-center gap-2 px-6 text-center"
        style={{ minHeight: 150, color: "var(--chat-text)" }}
      >
        <svg
          aria-hidden="true"
          width="30"
          height="30"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          className="mb-2 opacity-60"
        >
          {noun === "video" ? (
            <>
              <rect x="3" y="5" width="18" height="14" rx="3" />
              <path d="m10 9 5 3-5 3Z" />
            </>
          ) : (
            <>
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <circle cx="8" cy="8" r="1.5" />
              <path d="m3 17 5-5 4 4 4-6 5 7" />
            </>
          )}
        </svg>
        <span className="text-sm font-medium">
          {title}
          {/* Not announced: a clock read out every second drowns the reply. */}
          {working && elapsed >= 20 && (
            <span aria-hidden="true" style={{ fontVariantNumeric: "tabular-nums" }}>{` · ${formatElapsed(elapsed)}`}</span>
          )}
        </span>
        <span className="max-w-64 text-xs opacity-70">
          {unsupported
            ? "Check this generation in your workspace."
            : working
              ? noun === "video"
                ? "This can take a few minutes. You can leave and come back."
                : "Your image will appear here when it’s ready."
              : failed
                ? "The generation could not finish. You can ask to try again."
                : stopped
                  ? "No finished media was received."
                  : "Refresh the preview to check this generation again."}
        </span>
        {needsRefresh && resolve && (
          <button
            type="button"
            className="mt-2 rounded-lg border px-3 py-1.5 text-xs"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Refresh preview
          </button>
        )}
      </div>
    </div>
  );
}
