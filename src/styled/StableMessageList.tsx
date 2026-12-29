import {
  Children,
  forwardRef,
  isValidElement,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from "react";
import type { MessageListProps } from "./MessageList";
import { cn } from "../utils/cn";
import { ScrollToBottomButton } from "./ScrollToBottomButton";
import {
  clampedTo,
  EDGE_PX,
  glideOffPath,
  hasUnseenOutput,
  HOLD_POSITION,
  movedByReader,
  readScroll,
  seenAfter,
  type Tail,
} from "./scroll-rules";

type Mode = "initial" | "anchored" | "reading" | "following";
type Landmark = { id: string; top: number; bottom: number };
/** A programmatic smooth scroll in flight: where it is heading, and the last
 *  position it was seen at (a glide only moves from there toward `target`). */
type Glide = { target: number; from: number };
const SCROLL_KEYS: Record<string, "up" | "down"> = {
  ArrowUp: "up",
  PageUp: "up",
  Home: "up",
  ArrowDown: "down",
  PageDown: "down",
  End: "down",
  " ": "down",
};
// Quiet time after the last glide frame that counts as "the glide stopped",
// for browsers without `scrollend` (and as a backstop for a stalled glide).
// The first frame can take longer to arrive.
const GLIDE_SETTLE_MS = 150;
const GLIDE_START_MS = 300;
// "Jump to latest" shows this far from the end, or sooner when output the
// reader has not seen is below.
const JUMP_TO_LATEST_THRESHOLD_PX = 800;

const prefers = (query: string) =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia(query).matches;

/** The box around an element's contents, without space it only reserves. */
function contentBox(el: Element): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(el);
  const box = range.getBoundingClientRect?.();
  return box?.height ? box : el.getBoundingClientRect();
}

/** One owner for positioning, prepends, and delayed layout. Opt-in so existing
 * package consumers retain the original scroller's contract.
 *
 * Modes: `anchored` holds a just-sent message near the top while its reply
 * grows below; `reading` keeps whatever the reader is looking at in place;
 * `following` sticks to the bottom. A send glides to its anchor. The reader
 * scrolling releases the hold, and reaching the bottom resumes following once
 * the reply has outgrown the screen (see `readScroll`). */
export const StableMessageList = forwardRef<HTMLDivElement, MessageListProps>(
  function StableMessageList(
    {
      children,
      className,
      autoScroll = true,
      showScrollToBottom = true,
      jumpMark,
      jumpEndMark,
      jumpEndNote,
      scrollAnchorId = null,
      scrollPreviousItemPeek,
      history,
    },
    forwardedRef,
  ) {
    const viewport = useRef<HTMLDivElement | null>(null);
    const content = useRef<HTMLDivElement | null>(null);
    const spacer = useRef<HTMLDivElement | null>(null);
    const endOfList = useRef<HTMLSpanElement | null>(null);
    const jumpLayer = useRef<HTMLDivElement | null>(null);
    const mode = useRef<Mode>("initial");
    const lastAnchor = useRef<string | null>(null);
    const landmarks = useRef<Landmark[]>([]);
    const expectedTop = useRef(0);
    const glide = useRef<Glide | null>(null);
    // Set when the next positioning should glide rather than jump: a send, or
    // the jump-to-latest button.
    const glideNext = useRef(false);
    const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const touchY = useRef<number | null>(null);
    const [withinJumpThreshold, setWithinJumpThreshold] = useState(true);
    const [ready, setReady] = useState(false);
    const props = useRef({
      scrollAnchorId,
      scrollPreviousItemPeek,
      autoScroll,
      history,
    });
    props.current = {
      scrollAnchorId,
      scrollPreviousItemPeek,
      autoScroll,
      history,
    };
    const rows = () =>
      Array.from(
        content.current?.querySelectorAll<HTMLElement>(
          ":scope > [data-message-id]",
        ) ?? [],
      );
    // The jump button goes away once the end is in sight, pressed or not, and a
    // hidden button cannot keep focus. A keyboard reader on it carries on from
    // the end: the next Tab leaves the list, not back up to its first control.
    const leaveJumpButton = useCallback(() => {
      if (jumpLayer.current?.querySelector("button:focus-visible"))
        endOfList.current?.focus({ preventScroll: true });
    }, []);
    // How much of the transcript's end has been on screen, and its last size.
    const seenTail = useRef<Tail | null>(null);
    const lastTail = useRef<Tail | null>(null);
    // The next resize is content the reader opened or closed, not new output.
    const ownResize = useRef(false);
    const updateJumpVisibility = useCallback(() => {
      const el = viewport.current;
      if (!el) return;
      let unseen = false;
      const messages = rows();
      const last = messages[messages.length - 1];
      if (last) {
        // What the message says, not its row: a live reply's row reserves a
        // screen, and does not grow while the text fills it.
        const box = contentBox(last.firstElementChild ?? last);
        let end = box.bottom;
        let height = box.height;
        // A host's own rows after the messages (a plan to approve, an error)
        // are part of the end; most of the time they are empty.
        for (let next = last.nextElementSibling; next && next !== spacer.current; next = next.nextElementSibling) {
          const row = next.getBoundingClientRect();
          if (!row.height) continue;
          end = Math.max(end, row.bottom);
          height += row.height;
        }
        const now: Tail = {
          id: last.dataset.messageId,
          count: messages.length,
          height,
          width: el.clientWidth,
        };
        seenTail.current = seenAfter(seenTail.current, lastTail.current, now, {
          inView: end - el.getBoundingClientRect().bottom <= EDGE_PX,
          own: ownResize.current,
        });
        lastTail.current = now;
        // A glide is still on its way to what was sent, or to the end.
        unseen =
          !glide.current && mode.current !== "following" && hasUnseenOutput(seenTail.current, now);
      }
      const within =
        !unseen &&
        el.scrollHeight - el.clientHeight - el.scrollTop <= JUMP_TO_LATEST_THRESHOLD_PX;
      if (within) leaveJumpButton();
      setWithinJumpThreshold(within);
    }, [leaveJumpButton]);
    // The transcript's height at the last correction or accepted scroll.
    const lastHeight = useRef(0);
    // A host can hide a mounted list (`display: none`, as a tab does). It has no
    // geometry then, and nothing read from it means anything.
    const shown = useRef(false);
    const wasHidden = useRef(false);
    // The frame that will undo a clamp, while one is due.
    const clampFrame = useRef(0);
    const isHidden = useCallback(() => {
      const el = viewport.current;
      if (el?.clientHeight) shown.current = true;
      else if (shown.current) wasHidden.current = true;
      return shown.current && !el?.clientHeight;
    }, []);
    const captureLandmarks = useCallback(() => {
      const el = viewport.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      // Every row, not only those in view: a scroll noticed late lands on rows
      // whose place from before it is needed (see `takeUnseenScroll`).
      landmarks.current = rows().map((row) => {
        const box = row.getBoundingClientRect();
        return { id: row.dataset.messageId!, top: box.top - top, bottom: box.bottom - top };
      });
    }, []);
    const capture = useCallback(() => {
      const el = viewport.current;
      if (!el) return;
      captureLandmarks();
      // Safari reports a position past the end while it bounces; coming back
      // from there is not a scroll up.
      expectedTop.current = Math.min(el.scrollTop, el.scrollHeight - el.clientHeight);
      lastHeight.current = el.scrollHeight;
      updateJumpVisibility();
    }, [captureLandmarks, updateJumpVisibility]);

    // The gap left above a pinned message. Defaults to the transcript's own
    // top padding, so a sent question sits where a conversation's first
    // message does rather than under a sliver of the previous turn.
    const pinGap = () => {
      const body = content.current;
      const explicit = props.current.scrollPreviousItemPeek;
      if (explicit !== undefined || !body) return explicit ?? 0;
      return parseFloat(getComputedStyle(body).paddingTop) || 0;
    };

    // The scroll offset at which the anchor sits at its pin, or null.
    const pinTop = () => {
      const el = viewport.current;
      const anchorId = props.current.scrollAnchorId;
      const anchor =
        anchorId && rows().find((row) => row.dataset.messageId === anchorId);
      if (!el || !anchor) return null;
      return (
        anchor.getBoundingClientRect().top -
        el.getBoundingClientRect().top +
        el.scrollTop -
        pinGap()
      );
    };

    const endGlide = () => {
      glide.current = null;
      if (settleTimer.current) clearTimeout(settleTimer.current);
      settleTimer.current = null;
    };

    // Whether the viewport went up since the last accepted position. The first
    // frames of a key press scrolling up are still close to the bottom, and
    // following from there would pull the reader back mid-press.
    const leavingBottom = (el: HTMLElement) =>
      el.scrollTop < expectedTop.current - 1 && !clampedTo(el, expectedTop.current);

    // After the reader moved the viewport: follow from the bottom (once any
    // pinned reply has outgrown the screen), otherwise hold their place.
    const settleFromPosition = () => {
      const el = viewport.current;
      if (!el) return;
      const follow = !leavingBottom(el) && readScroll(el, pinTop()).follow;
      mode.current = follow && props.current.autoScroll ? "following" : "reading";
      capture();
    };

    // Content that got shorter can leave the viewport past its new bottom, and
    // the browser pulls it back: a move nobody made. Noted as it happens, since
    // content that grows again before the next correction hides the reason.
    const noteClamp = useCallback(() => {
      const el = viewport.current;
      if (!el || isHidden()) return false;
      if (!clampedTo(el, glide.current ? glide.current.from : expectedTop.current)) return false;
      if (glide.current) glide.current.from = el.scrollTop;
      else expectedTop.current = el.scrollTop;
      return true;
    }, [isHidden]);

    // Whether something scrolled the viewport and its scroll event is still to
    // come: the event waits for the next frame, and a reply can grow before it.
    const scrolledUnseen = () => {
      const el = viewport.current;
      // A send or "Jump to latest" just asked for a new position.
      if (!el || mode.current === "initial" || glideNext.current) return false;
      noteClamp();
      return glide.current
        ? glideOffPath({ ...glide.current, scrollTop: el.scrollTop })
        : movedByReader(el.scrollTop, expectedTop.current, mode.current === "following");
    };

    // Accept that scroll. The layout may already have changed with it, so what
    // to hold is where the landmarks were, moved by as far as the reader went;
    // reading them again here would take the change for part of the scroll.
    const takeUnseenScroll = () => {
      const el = viewport.current;
      if (!el) return;
      const moved = el.scrollTop - expectedTop.current;
      endGlide();
      landmarks.current = landmarks.current.map((mark) => ({
        ...mark,
        top: mark.top - moved,
        bottom: mark.bottom - moved,
      }));
      // At the bottom as the reader saw it, or as it is now.
      const { scrollTop, clientHeight } = el;
      const pin = pinTop();
      const follow =
        moved >= 0 &&
        [lastHeight.current, el.scrollHeight].some(
          (scrollHeight) => readScroll({ scrollTop, scrollHeight, clientHeight }, pin).follow,
        );
      mode.current = follow && props.current.autoScroll ? "following" : "reading";
    };

    const correct = useCallback(() => {
      const el = viewport.current;
      const body = content.current;
      const fill = spacer.current;
      if (!el || !body || !fill || isHidden()) return;
      if (wasHidden.current) {
        // Back on screen: wherever the browser put the viewport, nobody
        // scrolled. Go straight to where the mode points.
        wasHidden.current = false;
        glideNext.current = false;
        endGlide();
        expectedTop.current = el.scrollTop;
      }
      // Before anything below moves the viewport or changes its height.
      const unseen = scrolledUnseen();
      if (unseen) takeUnseenScroll();
      const anchorId = props.current.scrollAnchorId;
      const peek = pinGap();
      const items = rows();
      const anchor = items.find((row) => row.dataset.messageId === anchorId);
      // Keep the same reservation even after manual scrolling or completion.
      // Never let reply shrinkage clamp scrollTop before we can correct it.
      const layout = getComputedStyle(body);
      const paddingTop = parseFloat(layout.paddingTop) || 0;
      const paddingBottom = parseFloat(layout.paddingBottom) || 0;
      const gap = parseFloat(layout.rowGap) || 0;
      const available = Math.max(
        0,
        el.clientHeight - peek - paddingTop - paddingBottom,
      );
      body.style.setProperty("--chat-turn-fill-self", `${available}px`);
      body.style.setProperty(
        "--chat-turn-fill",
        `${Math.max(0, available - gap - (anchor?.offsetHeight ?? 0))}px`,
      );
      if (anchor) {
        const withoutFill = fill.offsetTop - anchor.offsetTop;
        fill.style.height = `${Math.max(0, el.clientHeight - peek - withoutFill - paddingBottom)}px`;
      } else fill.style.height = "0px";

      if (mode.current === "initial")
        mode.current = anchor ? "anchored" : "following";
      const viewportTop = el.getBoundingClientRect().top;
      const bottom = Math.max(0, el.scrollHeight - el.clientHeight);
      const target =
        mode.current === "anchored" && anchor
          ? Math.min(
              bottom,
              Math.max(
                0,
                el.scrollTop + anchor.getBoundingClientRect().top - viewportTop - peek,
              ),
            )
          : mode.current === "following"
            ? bottom
            : null;
      if (target !== null) {
        const smooth = glideNext.current || glide.current !== null;
        glideNext.current = false;
        if (!smooth || prefers("(prefers-reduced-motion: reduce)")) {
          endGlide();
          el.scrollTop = target;
        } else if (
          Math.abs(target - el.scrollTop) > 1 &&
          (!glide.current || Math.abs(target - glide.current.target) > 1)
        ) {
          // Start, or re-aim when the destination moved (content above the
          // anchor changed size, or the bottom moved while following). Never
          // assign scrollTop mid-glide: that would cancel the animation.
          glide.current = { target, from: el.scrollTop };
          el.scrollTo({ top: target, behavior: "smooth" });
          armSettle(GLIDE_START_MS);
        } else if (!glide.current) {
          el.scrollTop = target;
        }
      } else {
        endGlide();
        // The first message in view that is still there.
        const reference = landmarks.current.find(
          (mark) => mark.bottom > 0 && items.some((row) => row.dataset.messageId === mark.id),
        );
        const row =
          reference &&
          items.find((item) => item.dataset.messageId === reference.id);
        if (row && reference)
          el.scrollTop +=
            row.getBoundingClientRect().top - viewportTop - reference.top;
      }
      if (!glide.current) capture();
      ownResize.current = false;
      lastHeight.current = el.scrollHeight;
      if (mode.current === "following" && !props.current.autoScroll)
        mode.current = "reading";
      // Its scroll event will find nothing left to do, this included.
      if (unseen) loadHistory();
      // eslint-disable-next-line react-hooks/exhaustive-deps -- helpers read refs only
    }, [capture, isHidden, noteClamp]);

    // The glide stopped. Short of its target with no gesture from the reader
    // (those end the glide in `release`), it was stalled, not taken over.
    // Either way, finish where the current mode points now: exactly, since a
    // glide can come to rest a fraction of a pixel away.
    const settleGlide = () => {
      const el = viewport.current;
      if (!glide.current || !el) return;
      if (isHidden()) return endGlide();
      if (!scrolledUnseen()) {
        // Where the glide left the viewport is our own doing.
        endGlide();
        expectedTop.current = el.scrollTop;
      }
      correct();
    };
    function armSettle(ms: number) {
      if (settleTimer.current) clearTimeout(settleTimer.current);
      settleTimer.current = setTimeout(settleGlide, ms);
    }

    useLayoutEffect(() => {
      if (lastAnchor.current !== scrollAnchorId) {
        if (scrollAnchorId) {
          // The first layout is hidden until positioned; jump there.
          if (ready) glideNext.current = true;
          mode.current = "anchored";
        } else if (mode.current === "anchored") mode.current = "reading";
        lastAnchor.current = scrollAnchorId;
      }
      correct();
    });
    // Shown once the first layout is positioned (the effect above runs first);
    // a layout effect, so it is never painted unpositioned.
    useLayoutEffect(() => {
      setReady(true);
    }, []);

    useLayoutEffect(() => {
      const el = viewport.current;
      if (!el) return;
      const hold = () => {
        release();
        ownResize.current = true;
      };
      el.addEventListener("scrollend", settleGlide);
      el.addEventListener(HOLD_POSITION, hold);
      return () => {
        el.removeEventListener("scrollend", settleGlide);
        el.removeEventListener(HOLD_POSITION, hold);
        if (settleTimer.current) clearTimeout(settleTimer.current);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- helpers read refs only
    }, []);

    useLayoutEffect(() => {
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(correct);
      if (viewport.current) observer.observe(viewport.current);
      if (content.current) observer.observe(content.current);
      // Observe individual rows too: two rows can change in opposite directions
      // without changing the overall height of the transcript.
      for (const row of rows()) observer.observe(row);
      return () => observer.disconnect();
    }, [children, correct]);

    useLayoutEffect(() => {
      if (typeof MutationObserver === "undefined" || !content.current) return;
      const observer = new MutationObserver(() => {
        if (!noteClamp()) return;
        // Content that grows back to the same height by the next frame reports
        // no resize, so nothing else would undo the clamp.
        cancelAnimationFrame(clampFrame.current);
        clampFrame.current = requestAnimationFrame(() => {
          clampFrame.current = 0;
          correct();
        });
      });
      observer.observe(content.current, { childList: true, characterData: true, subtree: true });
      return () => {
        cancelAnimationFrame(clampFrame.current);
        clampFrame.current = 0;
        observer.disconnect();
      };
    }, [correct, noteClamp]);

    // The reader started scrolling. Releasing before the scroll lands keeps a
    // resize correction from snapping them back mid-gesture; scrolling down
    // while following is the one gesture that cannot need releasing.
    const release = (direction: "up" | "down" | "unknown" = "unknown") => {
      endGlide();
      if (direction === "down" && mode.current === "following") {
        if (viewport.current) expectedTop.current = viewport.current.scrollTop;
        return;
      }
      // The browser can move the viewport before a wheel's handler runs, and its
      // scroll event then finds nothing new: this may already be the bottom.
      if (direction === "down") return settleFromPosition();
      mode.current = "reading";
      capture();
    };
    const loadHistory = () => {
      const state = props.current.history;
      if (
        viewport.current &&
        viewport.current.scrollTop <= 200 &&
        state?.hasOlder &&
        !state.loading &&
        !state.error
      ) {
        state.onLoadOlder();
      }
    };
    const items = Children.toArray(children).filter(
      (child): child is ReactElement<Record<string, unknown>> =>
        isValidElement(child),
    );
    return (
      <div
        className="chat-anchored-list relative flex-1 overflow-hidden"
        data-scroll-mode={mode.current}
      >
        <div
          ref={(el) => {
            viewport.current = el;
            if (typeof forwardedRef === "function") forwardedRef(el);
            else if (forwardedRef) forwardedRef.current = el;
          }}
          role="region"
          aria-label="Messages"
          tabIndex={0}
          className="h-full overflow-y-auto chat-scrollbar"
          style={{
            overscrollBehavior: "contain",
            overflowAnchor: "none",
            scrollBehavior: "auto",
            visibility: ready ? "visible" : "hidden",
          }}
          onWheel={(event) => {
            if (event.deltaY) {
              release(event.deltaY < 0 ? "up" : "down");
              if (event.deltaY < 0) loadHistory();
            }
          }}
          onTouchStart={(event) => {
            touchY.current = event.touches[0]?.clientY ?? null;
          }}
          onTouchMove={(event) => {
            const y = event.touches[0]?.clientY;
            const previous = touchY.current;
            touchY.current = y ?? null;
            // A finger moving up scrolls the transcript down.
            release(
              y === undefined || previous === null || y === previous
                ? "unknown"
                : y < previous
                  ? "down"
                  : "up",
            );
          }}
          onKeyDown={(event) => {
            const direction = SCROLL_KEYS[event.key];
            if (direction && event.target === event.currentTarget)
              release(event.key === " " && event.shiftKey ? "up" : direction);
          }}
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) release();
          }}
          onPointerUp={(event) => {
            // A scrollbar press that ended at the bottom resumes following.
            if (event.target === event.currentTarget) settleFromPosition();
          }}
          onScroll={() => {
            if (isHidden()) return;
            // A clamp's own event can come before the frame that undoes it;
            // taking the position now would make the clamp the reader's place.
            if (wasHidden.current || (clampFrame.current && !glide.current)) return correct();
            updateJumpVisibility();
            const el = viewport.current!;
            const current = glide.current;
            if (current) {
              if (
                glideOffPath({
                  from: current.from,
                  target: current.target,
                  scrollTop: el.scrollTop,
                })
              ) {
                endGlide();
                settleFromPosition();
              } else if (Math.abs(el.scrollTop - current.target) <= 1) {
                settleGlide();
              } else {
                current.from = el.scrollTop;
                armSettle(GLIDE_SETTLE_MS);
              }
              return;
            }
            if (Math.abs(el.scrollTop - expectedTop.current) <= 1) {
              // Refresh the reading position without resetting the baseline:
              // small reader movements must still accumulate past the tolerance.
              if (mode.current === "reading") captureLandmarks();
              return;
            }
            // Also catches assistive technology and scrollbar scrolls.
            settleFromPosition();
            loadHistory();
          }}
        >
          <div
            ref={content}
            role="log"
            aria-relevant="additions text"
            className={cn("relative flex flex-col gap-6 p-4 pb-12", className)}
          >
            {history && (history.hasOlder || history.error) && (
              <div className="text-center text-sm" aria-live="polite">
                {history.loading ? (
                  "Loading earlier messages…"
                ) : history.error ? (
                  <button type="button" onClick={history.onLoadOlder}>
                    Could not load messages. Retry
                  </button>
                ) : (
                  <button type="button" onClick={history.onLoadOlder}>
                    Load earlier messages
                  </button>
                )}
              </div>
            )}
            {items.map((child) => (
              <div
                key={child.key}
                data-message-id={child.props["data-message-id"]}
                // A host's slot with nothing in it takes no gap either; those
                // gaps would let the reader scroll past a pinned question.
                className="empty:hidden"
              >
                {child}
              </div>
            ))}
            <div
              ref={spacer}
              aria-hidden="true"
              style={{ height: 0, marginTop: -24, flexShrink: 0 }}
            />
            {/* Out of the flow, so it needs a place: the end, inside the padding. */}
            <span ref={endOfList} tabIndex={-1} className="sr-only" style={{ bottom: 1 }}>
              End of the conversation
            </span>
          </div>
        </div>
        {showScrollToBottom && (
          <div ref={jumpLayer} className="chat-jump-layer">
            <ScrollToBottomButton
              label="Jump to latest"
              mark={jumpMark}
              endMark={jumpEndMark}
              endNote={jumpEndNote}
              isAtBottom={withinJumpThreshold}
              onScrollToBottom={() => {
                leaveJumpButton();
                mode.current = "following";
                glideNext.current = true;
                correct();
              }}
            />
          </div>
        )}
      </div>
    );
  },
);
