import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useMouseKeepsFocus } from "../hooks/use-mouse-keeps-focus";
import { cn } from "../utils/cn";
import { usePrefersReducedMotion } from "../hooks/use-reduced-motion";
import { look, rest } from "./transcript/look";

export interface ScrollToBottomButtonProps {
  /** Whether the viewport is at the bottom (hides button when true) */
  isAtBottom: boolean;
  /** Callback to scroll to bottom */
  onScrollToBottom: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Additional CSS classes */
  className?: string;
  /** Visible text beside the arrow, e.g. "Jump to latest". Without it the
   *  button is a round icon labelled "Scroll to bottom" for assistive tech. */
  label?: string;
  /** Accompanies the label, e.g. the agent's mark while it is still busy
   *  below. It gets 20px of height; a taller one may overlap the padding. */
  mark?: ReactNode;
  /** How it ended, for a reader who was not at the end to see it: takes the
   *  place of a `mark` that is taken away, until they get there. */
  endMark?: ReactNode;
  endNote?: string;
}

/**
 * A floating button that appears when the user has scrolled up,
 * allowing them to quickly jump back to the latest messages.
 * Fades in/out based on scroll position.
 *
 * While hidden (at the bottom) the button stays mounted for the fade, so it is
 * made `inert` with tabIndex -1: an invisible control must not be a Tab stop
 * or appear in the accessibility tree (V3-BUG-271).
 */
export function ScrollToBottomButton({
  isAtBottom,
  onScrollToBottom,
  className,
  label,
  mark: busyMark,
  endMark,
  endNote,
}: ScrollToBottomButtonProps) {
  const busy = !!busyMark;
  const [was, setWas] = useState(busy);
  // Once the reader gets there the button fades out as it is; the next time
  // it is an arrow again.
  const [missed, setMissed] = useState<"no" | "yes" | "seen">("no");
  if (was !== busy) {
    setWas(busy);
    setMissed(busy || isAtBottom ? "no" : "yes");
  } else if (missed === "yes" && isAtBottom) setMissed("seen");
  else if (missed === "seen" && !isAtBottom) setMissed("no");
  const mark = busyMark || (missed !== "no" && endMark);
  // Pressing it hides it, and a hidden button cannot keep focus.
  const press = useMouseKeepsFocus();
  // A face here looks at a pointer nearby, as it does in the reply.
  const face = useRef<HTMLSpanElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const looks = !!mark && !isAtBottom && !reducedMotion;
  useEffect(() => {
    const el = face.current;
    if (!looks || !el) return;
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = el.getBoundingClientRect();
      look(el, event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      rest(el);
    };
  }, [looks]);
  return (
    <button
      type="button"
      {...press}
      onClick={onScrollToBottom}
      data-has-status={mark ? "" : undefined}
      inert={isAtBottom}
      tabIndex={isAtBottom ? -1 : undefined}
      aria-label={label ? undefined : "Scroll to bottom"}
      className={cn(
        "chat-jump absolute bottom-4 left-1/2 -translate-x-1/2 z-10",
        "flex items-center justify-center",
        label ? "h-8 gap-1.5 rounded-full px-3 text-[13px] font-medium" : "w-8 h-8 rounded-full",
        "bg-[var(--chat-surface-raised,#ffffff)] border border-solid border-[color-mix(in_srgb,var(--chat-text)_18%,transparent)]",
        "shadow-subtle hover:shadow-button-hover",
        "text-[var(--chat-text-subtle)] hover:text-[var(--chat-text)]",
        "transition-all duration-200",
        isAtBottom
          ? "opacity-0 pointer-events-none translate-y-2"
          : "opacity-100 translate-y-0",
        className,
      )}
    >
      {mark && <span ref={face} className="grid h-5 min-w-5 place-items-center" data-watched="" aria-hidden>{mark}</span>}
      {/* ArrowDown icon — inline SVG to avoid lucide-react dependency */}
      {(!mark || label) && <svg
        aria-hidden
        width={label ? 14 : 16}
        height={label ? 14 : 16}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 5v14" />
        <path d="m19 12-7 7-7-7" />
      </svg>}
      {label && (
        <span className="chat-jump-label">
          {label}
          {missed === "yes" && endMark && endNote && <span className="chat-jump-note"> · {endNote}</span>}
        </span>
      )}
    </button>
  );
}
