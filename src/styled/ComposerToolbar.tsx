import { AtSign, Paperclip, WandSparkles } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../utils/cn";

/**
 * Bottom toolbar row for composers: attach, context and skills buttons, host
 * controls, an Enter-to-send hint and a trailing slot for the send/stop
 * button. The hint hides in composers 640px wide or narrower, and truncates
 * before the buttons give way when the row is short of space.
 */
export function ComposerToolbar({
  onAttachClick,
  onContextClick,
  onSkillsClick,
  startSlot,
  disabled,
  hint = "Enter to send · Shift + Enter for a new line",
  showHint = true,
  endSlot,
  className,
}: {
  /** Renders the attach (paperclip) button when provided. */
  onAttachClick?: () => void;
  onContextClick?: () => void;
  onSkillsClick?: () => void;
  /** Host controls after the built-in buttons (e.g. a mode switch). */
  startSlot?: ReactNode;
  disabled?: boolean;
  /** Keyboard hint beside the send button. Pass showHint={false} to hide. */
  hint?: string;
  showHint?: boolean;
  /** Send / stop button. */
  endSlot?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-1 min-w-0", className)}>
      {onAttachClick && (
        <button
          type="button"
          title="Attach files"
          aria-label="Attach files"
          onClick={onAttachClick}
          disabled={disabled}
          className="chat-composer-attach chat-composer-secondary"
        >
          <Paperclip size={16} aria-hidden="true" />
          <span>Attach</span>
        </button>
      )}
      {onContextClick && (
        <button
          type="button"
          className="chat-composer-attach chat-composer-secondary"
          title="Add accounts or data tables (@)"
          aria-label="Add context"
          onClick={onContextClick}
          disabled={disabled}
        >
          <AtSign size={16} aria-hidden="true" />
          <span>Add context</span>
        </button>
      )}
      {onSkillsClick && (
        <button
          type="button"
          className="chat-composer-attach chat-composer-secondary"
          title="Choose a skill or search guidelines (/)"
          aria-label="Skills"
          onClick={onSkillsClick}
          disabled={disabled}
        >
          <WandSparkles size={16} aria-hidden="true" />
          <span>Skills</span>
        </button>
      )}

      {startSlot}

      <div className="flex-1 min-w-0" />

      {showHint && <span className="chat-composer-hint">{hint}</span>}

      {endSlot}
    </div>
  );
}
