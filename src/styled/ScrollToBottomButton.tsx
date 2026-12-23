import type { MouseEvent } from "react";
import { useMouseKeepsFocus } from "../hooks/use-mouse-keeps-focus";
import { cn } from "../utils/cn";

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
}: ScrollToBottomButtonProps) {
  // Pressing it hides it, and a hidden button cannot keep focus.
  const press = useMouseKeepsFocus();
  return (
    <button
      type="button"
      {...press}
      onClick={onScrollToBottom}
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
      {/* ArrowDown icon — inline SVG to avoid lucide-react dependency */}
      <svg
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
      </svg>
      {label && <span className="chat-jump-label">{label}</span>}
    </button>
  );
}
