import { LexicalComposer } from "@lexical/react/LexicalComposer";
import {
  LexicalComposerContext,
  useLexicalComposerContext,
} from "@lexical/react/LexicalComposerContext";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { AnimatePresence, motion } from "framer-motion";
import { usePrefersReducedMotion } from "../hooks/use-reduced-motion";
import {
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  CLEAR_HISTORY_COMMAND,
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_LOW,
  KEY_ENTER_COMMAND,
  KEY_ESCAPE_COMMAND,
  type EditorState,
  type LexicalEditor,
  type LexicalNode,
} from "lexical";
import {
  forwardRef,
  useCallback,
  useEffect,
  useInsertionEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { cn } from "../utils/cn";
import { CommandTokenNode, $isCommandTokenNode } from "./CommandTokenNode";
import { CommandTokenPlugin } from "./CommandTokenPlugin";
import { CommandMenuContext } from "./CommandMenuContext";
import { $hydrateFromEncodedText, type ResolveTokenLabel } from "./hydrate";
import type {
  ChatComposerSubmitPayload,
  ChatComposerToken,
  CommandProvider,
} from "./types";

const EDITOR_THEME = {
  paragraph: "chat-composer-paragraph",
};

export interface LexicalChatInputHandle {
  /** Clear the editor contents and reset history. */
  clear: () => void;
  /** Programmatically submit the current editor contents. */
  submit: () => void;
  /** Focus the editor. */
  focus: () => void;
  /**
   * Insert text at the caret (or at the end when there is no selection) and
   * focus the editor. Used by toolbar buttons to type trigger characters
   * like "/" or "@" so the matching typeahead opens.
   */
  insertText: (text: string) => void;
  /** Append a starting prompt without replacing the draft or its command chips. */
  appendText: (text: string) => void;
  /** Open a provider at the end of the draft with a valid trigger boundary. */
  insertTrigger: (trigger: string) => void;
  /**
   * Replace the editor contents with the plain-text projection of an earlier
   * payload (`/id:kind` substrings become chips again) and reset history.
   */
  setContent: (text: string) => void;
}

export interface LexicalChatInputProps {
  placeholder?: string;
  /**
   * Accessible name for the editable region. The visible placeholder is a
   * painted overlay, not an attribute, and it often rotates, so a screen
   * reader needs a stable name of its own.
   */
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
  /** Tailwind classes applied to the inner ContentEditable element. */
  inputClassName?: string;
  /** Tailwind classes applied to the placeholder overlay (e.g. font sizing). */
  placeholderClassName?: string;
  /** Slot for additional Lexical plugins (mounted inside LexicalComposer). */
  children?: ReactNode;
  /**
   * Called whenever the editor's plain-text projection changes. Use this to
   * gate a parent-rendered submit button on `text.trim().length > 0`.
   */
  onChange?: (payload: ChatComposerSubmitPayload) => void;
  /** Called on submit — Enter without Shift (when `submitOnEnter`) or `submit()`. */
  onSubmit?: (payload: ChatComposerSubmitPayload) => void | Promise<void>;
  /**
   * Whether Enter (without Shift) submits. Default true — the chat contract.
   * Set false when the editor is a form FIELD (a schedule's message, a saved
   * prompt): Enter then inserts a paragraph and Shift+Enter a line break, and
   * the owner reads the value from `onChange`.
   */
  submitOnEnter?: boolean;
  /**
   * Content to hydrate on mount, in the same plain-text projection the editor
   * emits (`payload.text`). Read ONCE — remount with a `key` to reset.
   */
  initialContent?: string;
  /** Display label for a rehydrated chip whose id is opaque; defaults to the id. */
  resolveTokenLabel?: ResolveTokenLabel;
  /**
   * Optional slash-command typeahead. When omitted, the editor behaves like
   * a plain rich-text input.
   */
  commandProvider?: CommandProvider | null;
  /**
   * Multiple typeahead providers, one per trigger character (e.g. `/` for
   * skills + modes, `@` for ad accounts). When supplied, this takes
   * precedence over the singular `commandProvider`. Each provider mounts its
   * own `CommandTokenPlugin` instance.
   */
  commandProviders?: CommandProvider[];
}

function readPayload(editor: LexicalEditor): ChatComposerSubmitPayload {
  let text = "";
  const tokens: ChatComposerToken[] = [];
  editor.getEditorState().read(() => {
    const root = $getRoot();
    text = root.getTextContent();
    const collect = (node: LexicalNode) => {
      if ($isCommandTokenNode(node)) {
        tokens.push({
          id: node.getCommandId(),
          kind: node.getCommandKind(),
          label: node.getCommandLabel(),
        });
      }
      if ($isElementNode(node)) {
        for (const child of node.getChildren()) collect(child);
      }
    };
    collect(root);
  });
  return { text, tokens };
}

export const LexicalChatInput = forwardRef<
  LexicalChatInputHandle,
  LexicalChatInputProps
>(function LexicalChatInput(
  {
    placeholder = "Type a message...",
    ariaLabel = "Message",
    disabled = false,
    className,
    inputClassName,
    placeholderClassName,
    children,
    onChange,
    onSubmit,
    submitOnEnter = true,
    initialContent,
    resolveTokenLabel,
    commandProvider,
    commandProviders,
  },
  ref,
) {
  const initialConfig = useMemo(
    () => ({
      namespace: "ChatComposer",
      theme: EDITOR_THEME,
      nodes: [CommandTokenNode],
      editable: !disabled,
      // Runs once inside the editor's first update — the one place initial
      // content can be seeded without a flash of empty editor.
      editorState: initialContent
        ? () => $hydrateFromEncodedText(initialContent, resolveTokenLabel)
        : undefined,
      onError: (error: Error) => {
        console.error("[chat-ui composer]", error);
      },
    }),
    // The initial config can't change after mount; `disabled` is applied via editor.setEditable below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <LexicalComposer initialConfig={initialConfig}>
      <ChatInputBody
        placeholder={placeholder}
        ariaLabel={ariaLabel}
        disabled={disabled}
        className={className}
        inputClassName={inputClassName}
        placeholderClassName={placeholderClassName}
        onChange={onChange}
        onSubmit={onSubmit}
        submitOnEnter={submitOnEnter}
        resolveTokenLabel={resolveTokenLabel}
        commandProvider={commandProvider}
        commandProviders={commandProviders}
        imperativeHandle={ref}
      >
        {children}
      </ChatInputBody>
    </LexicalComposer>
  );
});

function ChatInputBody({
  placeholder,
  ariaLabel,
  disabled,
  className,
  inputClassName,
  placeholderClassName,
  children,
  onChange,
  onSubmit,
  submitOnEnter = true,
  resolveTokenLabel,
  commandProvider,
  commandProviders,
  imperativeHandle,
}: LexicalChatInputProps & {
  imperativeHandle: React.ForwardedRef<LexicalChatInputHandle>;
}) {
  const [editor] = useLexicalComposerContext();
  const prefersReducedMotion = usePrefersReducedMotion();
  // Updated in an insertion effect, not during render: it runs before every
  // layout effect of the commit, so a child calling back in the same commit
  // still reads the new value.
  const onSubmitRef = useRef(onSubmit);
  useInsertionEffect(() => {
    onSubmitRef.current = onSubmit;
  });
  const openCommandMenus = useRef(new Set<string>());
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);
  const commandMenuState = useMemo(() => ({
    isOpen: commandMenuOpen,
    isOpenNow: () => openCommandMenus.current.size > 0,
  }), [commandMenuOpen]);

  useEffect(() => {
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  // Emits submit intent unconditionally — including on empty text. Whether a
  // message is actually sendable depends on state this component cannot see
  // (attachments, uploads in flight, streaming), so the owning composer makes
  // that call in its onSubmit. Gating on text here silently swallowed
  // attachment-only messages: the parent enabled its send button on
  // `hasText || files.length`, and the click reached a no-op.
  const submit = useCallback(() => {
    void onSubmitRef.current?.(readPayload(editor));
  }, [editor]);

  useImperativeHandle(
    imperativeHandle,
    () => ({
      clear: () => {
        editor.update(() => {
          const root = $getRoot();
          root.clear();
        });
      },
      submit,
      focus: () => editor.focus(),
      appendText: (text: string) => {
        editor.focus(() =>
          editor.update(() => {
            const root = $getRoot();
            const prefix = root.getTextContent().trim() ? "\n\n" : "";
            root.selectEnd();
            const selection = $getSelection();
            if ($isRangeSelection(selection))
              selection.insertRawText(prefix + text);
          }),
        );
      },
      insertTrigger: (trigger: string) => {
        editor.focus(() =>
          editor.update(() => {
            const root = $getRoot();
            const text = root.getTextContent();
            root.selectEnd();
            const selection = $getSelection();
            if ($isRangeSelection(selection)) {
              selection.insertText(
                (text && !/\s$/.test(text) ? " " : "") + trigger,
              );
            }
          }),
        );
      },
      setContent: (text: string) => {
        editor.update(() => {
          $hydrateFromEncodedText(text, resolveTokenLabel);
          $getRoot().selectEnd();
        });
        editor.dispatchCommand(CLEAR_HISTORY_COMMAND, undefined);
      },
      insertText: (text: string) => {
        editor.focus(() => {
          editor.update(() => {
            let selection = $getSelection();
            if (!$isRangeSelection(selection)) {
              $getRoot().selectEnd();
              selection = $getSelection();
            }
            if ($isRangeSelection(selection)) {
              selection.insertText(text);
            }
          });
        });
      },
    }),
    [editor, submit, resolveTokenLabel],
  );

  // Intercept Enter (without Shift) and trigger submit, unless the
  // command-token typeahead menu is open — in which case the typeahead's
  // own LOW-priority handler takes the key to select an option. In field
  // mode (submitOnEnter=false) nothing is registered, so RichTextPlugin's
  // default Enter = new paragraph applies.
  useEffect(() => {
    if (!submitOnEnter) return;
    return editor.registerCommand(
      KEY_ENTER_COMMAND,
      (event) => {
        if (openCommandMenus.current.size > 0) return false;
        const keyboard = event as KeyboardEvent | null;
        if (keyboard?.isComposing || editor.isComposing() || keyboard?.keyCode === 229) return false;
        if (keyboard?.shiftKey) return false;
        keyboard?.preventDefault();
        // Holding Enter after accepting a suggestion must not send its draft.
        if (keyboard?.repeat) return true;
        submit();
        return true;
      },
      COMMAND_PRIORITY_HIGH,
    );
  }, [editor, submit, submitOnEnter]);

  // Lexical's own Escape blurs the editor, and what is typed next goes nowhere.
  // An open command menu still closes on it, and the key still reaches the
  // host, so a dialog around the editor closes as usual.
  useEffect(
    () =>
      editor.registerCommand(
        KEY_ESCAPE_COMMAND,
        () => openCommandMenus.current.size === 0,
        COMMAND_PRIORITY_LOW,
      ),
    [editor],
  );

  const handleCommandMenuStateChange = useCallback(
    (isOpen: boolean, trigger: string) => {
      if (isOpen) openCommandMenus.current.add(trigger);
      else openCommandMenus.current.delete(trigger);
      setCommandMenuOpen(openCommandMenus.current.size > 0);
    },
    [],
  );

  const handleChange = useCallback(
    (_state: EditorState) => {
      if (!onChange) return;
      const payload = readPayload(editor);
      onChange(payload);
    },
    [editor, onChange],
  );

  return (
    <div className={cn("relative w-full", className)}>
      {/* The placeholder is absolutely positioned; this wrapper (not the padded
          outer div) is its containing block so it overlays the editable text
          exactly, regardless of caller padding. */}
      <div className="relative">
        <RichTextPlugin
          contentEditable={
            <ContentEditable
              ariaLabel={ariaLabel}
              ariaMultiline
              className={cn(
                // iOS zooms focused editors below 16px. Preserve desktop sizing.
                "outline-none w-full text-base md:text-sm leading-relaxed",
                "min-h-[24px] max-h-[200px] overflow-y-auto",
                "text-gray-900 dark:text-zinc-100",
                disabled && "opacity-50 cursor-not-allowed",
                inputClassName,
              )}
            />
          }
          placeholder={
            <div
              className={cn(
                "pointer-events-none absolute inset-0 flex items-center overflow-hidden",
                "text-base md:text-sm text-gray-400 dark:text-zinc-500 select-none",
                placeholderClassName,
              )}
            >
              {prefersReducedMotion ? (
                <span className="truncate">{placeholder}</span>
              ) : (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={placeholder}
                    className="truncate"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                  >
                    {placeholder}
                  </motion.span>
                </AnimatePresence>
              )}
            </div>
          }
          ErrorBoundary={LexicalErrorBoundary}
        />
      </div>
      <OnChangePlugin onChange={handleChange} />
      <HistoryPlugin />
      {(() => {
        // Plural takes precedence; fall back to singular for back-compat.
        // We mount one plugin per provider so different triggers (e.g. `/`
        // and `@`) can each fire their own typeahead. The menu-open ref is
        // shared so submit-on-Enter is gated whichever menu is open.
        const providers =
          commandProviders && commandProviders.length > 0
            ? commandProviders
            : commandProvider
              ? [commandProvider]
              : [];
        return providers.map((p, i) => (
          <CommandTokenPlugin
            key={`${p.trigger ?? "/"}-${i}`}
            commandProvider={p}
            onMenuStateChange={handleCommandMenuStateChange}
          />
        ));
      })()}
      <CommandMenuContext.Provider value={commandMenuState}>
        {children}
      </CommandMenuContext.Provider>
    </div>
  );
}

// Re-export so consumers that mount their own LexicalComposer can grab the
// editor instance for advanced wiring.
export { useLexicalComposerContext, LexicalComposerContext };
