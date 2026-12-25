import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type UIEventHandler,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Maximize2, X } from "lucide-react";
import { useThreadLayout } from "../layout/ThreadLayoutProvider";
import { assignRef } from "../utils/assign-ref";
import { THREAD_LAYOUT } from "../layout/layout-tiers";
import { isFieldTarget, trapTabKey } from "./focus-trap";
import { WorkPanelHeader } from "./WorkPanelHeader";
import { InlineWorkPanelFrame, WorkPanelModal } from "./WorkPanelInline";

/** An element focus can go back to: still shown, outside `panel`, not the page itself. */
function canTakeFocus(element: HTMLElement | null, panel: Element | null) {
  return (
    !!element &&
    element.isConnected &&
    element !== document.body &&
    !panel?.contains(element) &&
    !element.closest("[inert], [hidden]") &&
    !(element as HTMLButtonElement).disabled
  );
}

interface PanelContext {
  activeId: string | null;
  activeResourceId: string | null;
  /** The narrow inline card's collapsed state; the layout owns it so every frame and entry path agrees. */
  activeCollapsed: boolean;
  setActiveCollapsed(collapsed: boolean): void;
  open(id: string, resourceId?: string, opts?: { collapsed?: boolean }): void;
  focus(): void;
  close(): void;
  /** Focus entered the active panel from `origin`: where closing it returns, when the opener is gone. */
  noteEntry(origin: EventTarget | null): void;
  container: HTMLDivElement | null;
}
const Context = createContext<PanelContext | null>(null);
export const useWorkPanel = () => useContext(Context);
const FooterContext = createContext<HTMLDivElement | null>(null);
const TitleContext = createContext<string | null>(null);
/** The rendered document title, so embedded content can avoid repeating it safely. */
export const useWorkPanelTitle = () => useContext(TitleContext);

interface FrameRegistry {
  /** The frame (side section, inline card, or modal) of the active panel. */
  setActiveFrame(element: HTMLElement | null): void;
  /** Chat host root the open-full modal makes inert while it is up. */
  layoutRoot: HTMLElement | null;
}
const FrameRegistryContext = createContext<FrameRegistry>({
  setActiveFrame: () => {},
  layoutRoot: null,
});

/** Domain actions stay with their state owner, but remain visible while scrolling. */
export function WorkPanelActions({ children }: { children: ReactNode }) {
  const container = useContext(FooterContext);
  return container ? createPortal(children, container) : <>{children}</>;
}

/**
 * The widest the result column can actually render: PANEL_MAX, or the
 * PANEL_MAX_SHARE of the measured layout (also the column's inline max-width)
 * when that is smaller. Not floored at PANEL_MIN, because the CSS cap is not either, so
 * the separator never reports a width the panel does not render. An unmeasured
 * layout (0) falls back to PANEL_MAX.
 */
function workPanelMaxWidth(layoutWidth: number): number {
  if (!Number.isFinite(layoutWidth) || layoutWidth <= 0) {
    return THREAD_LAYOUT.PANEL_MAX;
  }
  return Math.min(
    THREAD_LAYOUT.PANEL_MAX,
    Math.floor(layoutWidth * THREAD_LAYOUT.PANEL_MAX_SHARE),
  );
}

/** A stable conversation column and a resizable result column; no transcript remount. */
export function WorkPanelLayout({ children }: { children: ReactNode }) {
  const { tier, hostWidth } = useThreadLayout();
  const [active, setActive] = useState<{
    id: string;
    resourceId?: string;
    collapsed?: boolean;
  } | null>(null);
  const activeId = active?.id ?? null;
  const activeResourceId = active?.resourceId ?? null;
  const activeCollapsed = active?.collapsed ?? false;
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(520);
  const returnFocus = useRef<HTMLElement | null>(null);
  // Where focus came from when it last entered the panel: closing returns
  // there when the opener is gone or was the page itself (an automatic open).
  const enteredFrom = useRef<HTMLElement | null>(null);
  const activeFrame = useRef<HTMLElement | null>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const [layoutRoot, setLayoutRoot] = useState<HTMLDivElement | null>(null);
  // max-width caps the column at a share of the layout; measure the layout so the
  // separator's value, range and keyboard steps follow the width that renders.
  // Only the derived cap is stored, so a resize that keeps the cap re-renders
  // nothing.
  const [maxWidth, setMaxWidth] = useState<number>(THREAD_LAYOUT.PANEL_MAX);
  useLayoutEffect(() => {
    if (!layoutRoot) return;
    // Content box, the base the CSS percentage resolves against.
    const contentWidth = () => {
      const style = getComputedStyle(layoutRoot);
      return (
        layoutRoot.clientWidth -
        (parseFloat(style.paddingLeft) || 0) -
        (parseFloat(style.paddingRight) || 0)
      );
    };
    // Zero-width reports (host temporarily hidden) keep the last measurement.
    const update = (next: number) => {
      if (next > 0) setMaxWidth(workPanelMaxWidth(next));
    };
    update(contentWidth());
    if (typeof ResizeObserver === "undefined") {
      const onResize = () => update(contentWidth());
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }
    const observer = new ResizeObserver((entries) => {
      update(entries[0]?.contentRect.width ?? 0);
    });
    observer.observe(layoutRoot);
    return () => observer.disconnect();
  }, [layoutRoot]);
  const minWidth = Math.min(THREAD_LAYOUT.PANEL_MIN, maxWidth);
  const clampWidth = (w: number) => Math.max(minWidth, Math.min(maxWidth, w));
  // The stored preference survives a narrower layout until the next resize;
  // what renders and what the separator announces is always the clamped width.
  const renderedWidth = clampWidth(width);
  // Updated in an insertion effect, not during render: it runs before every
  // layout effect of the commit, so a child calling back in the same commit
  // still reads the new value.
  const activeRef = useRef(active);
  useInsertionEffect(() => {
    activeRef.current = active;
  });
  const open = useCallback(
    (id: string, resourceId?: string, opts?: { collapsed?: boolean }) => {
      // Only a genuinely new panel takes over the return-focus target:
      // re-opening the active panel (an in-panel pick) would capture a
      // transient element — or <body> — and strand focus on close.
      if (activeRef.current?.id !== id) {
        returnFocus.current = document.activeElement as HTMLElement;
        enteredFrom.current = null;
      }
      setActive((previous) =>
        previous?.id === id
          ? // Re-opening the active panel is user intent: expand it. A
            // programmatic re-open ({ collapsed: true }) leaves it alone.
            {
              id,
              resourceId: resourceId ?? previous.resourceId,
              collapsed: opts?.collapsed === true ? previous.collapsed : false,
            }
          : { id, resourceId, collapsed: opts?.collapsed },
      );
    },
    [],
  );
  const close = useCallback(() => {
    const frame = activeFrame.current;
    setActive(null);
    requestAnimationFrame(() => {
      // Only focus the panel took with it: a close nobody did in the panel
      // (a thread switch, an answer sent from the composer, an unmount)
      // leaves focus where the person is working.
      const active = document.activeElement as HTMLElement | null;
      if (active && active !== document.body && active.isConnected && !frame?.contains(active)) return;
      // The opener, else where focus entered the panel from, else the
      // conversation itself: never the page body, where a keyboard user
      // starts over from the top.
      const target = [returnFocus.current, enteredFrom.current].find((element) =>
        canTakeFocus(element, frame),
      );
      if (target) {
        target.focus();
        return;
      }
      // Focusable only for this: a click on the conversation keeps leaving
      // focus where it was.
      const conversation = conversationRef.current;
      if (!conversation) return;
      conversation.tabIndex = -1;
      conversation.addEventListener("blur", () => conversation.removeAttribute("tabindex"), { once: true });
      conversation.focus({ preventScroll: true });
    });
  }, []);
  const noteEntry = useCallback((origin: EventTarget | null) => {
    // Only a place in the conversation: a menu or dialog portaled to the
    // page that hands focus back is gone by the time the panel closes.
    if (
      origin instanceof HTMLElement &&
      conversationRef.current?.contains(origin) &&
      canTakeFocus(origin, activeFrame.current)
    ) {
      enteredFrom.current = origin;
    }
  }, []);
  const focus = useCallback(() => {
    // View intent expands a collapsed narrow card first, so focus never lands
    // on the collapsed card's own Close button.
    setActive((previous) =>
      previous ? { ...previous, collapsed: false } : previous,
    );
    requestAnimationFrame(() => {
      activeFrame.current
        ?.querySelector<HTMLElement>("[data-panel-close]")
        ?.focus();
    });
  }, []);
  const setActiveFrame = useCallback((element: HTMLElement | null) => {
    activeFrame.current = element;
  }, []);
  const setActiveCollapsed = useCallback((collapsed: boolean) => {
    setActive((previous) => (previous ? { ...previous, collapsed } : previous));
  }, []);
  // A wide→narrow flip with a panel open arrives as the collapsed summary
  // card; the next View/Open expands it again. Only a MEASURED wide counts —
  // the unmeasured default (hostWidth 0) flipping to a narrow first
  // measurement is not a flip and must not collapse a just-opened panel.
  // Zero-width reports (host temporarily hidden) keep the last measurement.
  const prevLayout = useRef({ tier, hostWidth });
  useLayoutEffect(() => {
    const measuredWide =
      prevLayout.current.tier === "wide" && prevLayout.current.hostWidth > 0;
    if (measuredWide && tier === "narrow") {
      setActiveCollapsed(true);
    }
    if (hostWidth > 0) {
      prevLayout.current = { tier, hostWidth };
    }
  }, [tier, hostWidth, setActiveCollapsed]);
  const registry = useMemo(
    () => ({ setActiveFrame, layoutRoot }),
    [setActiveFrame, layoutRoot],
  );
  const value = useMemo(
    () => ({
      activeId,
      activeResourceId,
      activeCollapsed,
      setActiveCollapsed,
      open,
      close,
      focus,
      noteEntry,
      container,
    }),
    [
      activeId,
      activeResourceId,
      activeCollapsed,
      setActiveCollapsed,
      open,
      close,
      focus,
      noteEntry,
      container,
    ],
  );
  return (
    <Context.Provider value={value}>
      <FrameRegistryContext.Provider value={registry}>
        <div className="interaction-layout" ref={setLayoutRoot}>
          {/* Focusable only by script: where closing a panel lands when
              nothing else can take focus. */}
          <div className="interaction-conversation" ref={conversationRef}>
            {children}
          </div>
          <aside
            className="interaction-workspace"
            style={{
              width: renderedWidth,
              // One source for the cap: the CSS bound and the resizer clamp
              // both come from PANEL_MAX_SHARE.
              maxWidth: `${THREAD_LAYOUT.PANEL_MAX_SHARE * 100}%`,
            }}
            hidden={!activeId || tier === "narrow"}
            aria-label="Result panel"
          >
            <div
              role="separator"
              aria-label="Resize result panel"
              aria-orientation="vertical"
              aria-valuenow={renderedWidth}
              aria-valuemin={minWidth}
              aria-valuemax={maxWidth}
              tabIndex={0}
              className="interaction-resizer"
              onKeyDown={(event) => {
                if (["ArrowLeft", "ArrowRight"].includes(event.key)) {
                  event.preventDefault();
                  // Step from the rendered width, so there is no dead zone
                  // after the stored preference outgrew the layout cap.
                  setWidth((w) =>
                    clampWidth(
                      clampWidth(w) + (event.key === "ArrowLeft" ? 32 : -32),
                    ),
                  );
                }
              }}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                  const right =
                    event.currentTarget.parentElement!.getBoundingClientRect()
                      .right;
                  setWidth(clampWidth(right - event.clientX));
                }
              }}
            />
            <div ref={setContainer} className="interaction-panel-slot" />
          </aside>
        </div>
      </FrameRegistryContext.Provider>
    </Context.Provider>
  );
}

/**
 * Portals preserve the caller's providers, including interaction/auth state.
 * In the narrow tier the panel renders inline at its own mount position; the
 * content lives in a stable host element that moves between frames, so a tier
 * flip or the open-full modal never remounts it.
 */
export function WorkPanel({
  id,
  title,
  inlineSummary,
  children,
  onClose,
  footer,
  contentRef,
  onContentScroll,
  label = "Result",
  icon,
  fullViewLink,
  fullBleed = false,
  keepMounted = false,
}: {
  id: string;
  title: string;
  /** Collapsed-card title in the narrow tier; defaults to `title`. */
  inlineSummary?: string;
  children: ReactNode;
  onClose?: () => void;
  /** Persistent actions outside the scrolling result body. */
  footer?: ReactNode;
  contentRef?: Ref<HTMLDivElement>;
  onContentScroll?: UIEventHandler<HTMLDivElement>;
  label?: string;
  /** Resource identity shared by side, inline and full-screen toolbars. */
  icon?: ReactNode;
  /** Open a standalone view instead of the narrow sheet. Null hides the action. */
  fullViewLink?: { href: string; label: string } | null;
  /** Let viewers with their own toolbar and gutters fill the content area. */
  fullBleed?: boolean;
  /** Retain an editor's local draft after its first open, scoped to this work item. */
  keepMounted?: boolean;
}) {
  const panel = useWorkPanel();
  const { tier } = useThreadLayout();
  const { setActiveFrame, layoutRoot } = useContext(FrameRegistryContext);
  const visible = panel?.activeId === id;
  const [opened, setOpened] = useState(false);
  const [fullOpen, setFullOpen] = useState(false);
  const [frameEl, setFrameEl] = useState<HTMLElement | null>(null);
  const [footerContainer, setFooterContainer] = useState<HTMLDivElement | null>(
    null,
  );
  // One stable host for the content portal, created once per work item; frames
  // physically adopt it, so swapping frames never remounts the content.
  const [contentEl] = useState<HTMLDivElement | null>(() =>
    typeof document === "undefined"
      ? null
      : Object.assign(document.createElement("div"), {
          className: "interaction-panel-body",
        }),
  );
  const mounted = visible || (keepMounted && opened);
  // The scrolling slot must die whole on close: sibling commit order unmounts
  // the content portal before the frame, and emptying the adopted host
  // collapses the slot's overflow, clamping its scrollTop before consumers
  // read it in their ref detach. Defer the content unmount by one commit on
  // the close path only; the open path still commits content before the frame
  // so ref-attach restores into a populated slot.
  const [contentMounted, setContentMounted] = useState(mounted);
  if (mounted && !contentMounted) setContentMounted(true);
  useEffect(() => {
    // One commit late on purpose (above), so this cannot be derived in render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!mounted && contentMounted) setContentMounted(false);
  }, [mounted, contentMounted]);
  if (visible && !opened) setOpened(true);
  // The layout owns the collapsed flag, so the expanded state is derived in
  // the same commit that opens/expands the panel — no post-paint flash.
  const expanded = !panel?.activeCollapsed;
  // A full-screen list can switch to a document with its own standalone view.
  if (fullOpen && (!visible || fullViewLink !== undefined)) setFullOpen(false);
  // The sheet unmounts its opener. Restore focus once the inline frame
  // is back and no longer inert, unless the content has taken focus.
  const openFullButton = useRef<HTMLButtonElement>(null);
  const wasFull = useRef(false);
  useEffect(() => {
    if (wasFull.current && !fullOpen && document.activeElement === document.body) {
      openFullButton.current?.focus();
    }
    wasFull.current = fullOpen;
  }, [fullOpen]);
  const wasVisible = useRef(false);
  useEffect(() => {
    if (wasVisible.current && !visible) onClose?.();
    wasVisible.current = visible;
  }, [visible, onClose]);
  const close = () => {
    onClose?.();
    panel?.close();
  };
  // Focus the close button when the panel opens; frame swaps after that (tier
  // flip, open full) must not steal focus from the content.
  const focusOnOpen = useRef(false);
  useEffect(() => {
    if (!visible) {
      focusOnOpen.current = false;
      return;
    }
    if (focusOnOpen.current || !frameEl) return;
    focusOnOpen.current = true;
    // Content that already holds focus (it put focus back on a control of
    // its own) keeps it.
    if (frameEl.contains(document.activeElement)) return;
    frameEl.querySelector<HTMLElement>("[data-panel-close]")?.focus();
  }, [visible, frameEl]);
  useEffect(() => {
    if (!visible || !frameEl) return;
    setActiveFrame(frameEl);
    return () => setActiveFrame(null);
  }, [visible, frameEl, setActiveFrame]);
  // A removed result or changed thread must not leave an empty pane open.
  const panelRef = useRef(panel);
  useInsertionEffect(() => {
    panelRef.current = panel;
  });
  useEffect(
    () => () => {
      if (panelRef.current?.activeId === id) panelRef.current.close();
    },
    [id],
  );
  const hostContent = useCallback(
    (slot: HTMLDivElement | null) => {
      if (slot && contentEl && contentEl.parentNode !== slot) {
        slot.appendChild(contentEl);
      }
      assignRef(contentRef, slot);
    },
    [contentEl, contentRef],
  );
  if (!panel) return null;
  const narrow = tier === "narrow";
  const contentSlot = (
    <div
      className="interaction-panel-content"
      style={fullBleed ? { padding: 0 } : undefined}
      ref={hostContent}
      onScroll={onContentScroll}
    />
  );
  const fullViewAction = fullViewLink ? (
    <a
      className="interaction-icon"
      href={fullViewLink.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={fullViewLink.label}
      title={fullViewLink.label}
    >
      <ExternalLink size={18} />
    </a>
  ) : narrow && fullViewLink === undefined ? (
    <button
      type="button"
      className="interaction-icon"
      ref={openFullButton}
      onClick={() => setFullOpen(true)}
      aria-label="Open full"
    >
      <Maximize2 size={18} />
    </button>
  ) : null;
  // The content portal is a sibling of the frames, so frame onKeyDown handlers
  // only see content events when the frame's own portal container re-targets
  // them (wide/modal). This wrapper is a React ancestor of the content — and of
  // WorkPanelActions portaled into the footer — so Escape/Tab from panel
  // content reach the panel in every placement, including the inline frame.
  const onContentKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const target = event.target as Node;
    // A domain control may own a portaled menu/dialog and its own focus trap.
    if (!contentEl?.contains(target) && !footerContainer?.contains(target)) {
      return;
    }
    if (event.key === "Escape") {
      // Two-level dismissal: the modal exits to the inline frame first.
      // `narrow && fullOpen` is the true "modal is up" condition — a tier flip
      // to wide unmounts the modal without resetting `fullOpen`.
      event.stopPropagation();
      if (narrow && fullOpen) setFullOpen(false);
      else if (!isFieldTarget(event.target)) close();
      return;
    }
    // Only the modal constrains Tab; the conversation stays interactive
    // behind the side panel and the inline frame.
    if (event.key === "Tab" && narrow && fullOpen && frameEl) {
      event.stopPropagation();
      trapTabKey(frameEl, event);
    }
  };
  return (
    <>
      {contentMounted && contentEl
        ? createPortal(
            <FooterContext.Provider value={footerContainer}>
              <TitleContext.Provider value={title}>
                <div
                  style={{ display: "contents" }}
                  onKeyDown={onContentKeyDown}
                  onFocus={(event) => {
                    // Focus arriving from outside the panel (a portaled menu
                    // returning focus is inside neither, and is skipped).
                    const from = event.relatedTarget as Node | null;
                    if (from && !contentEl?.contains(from) && !footerContainer?.contains(from) && !frameEl?.contains(from)) {
                      panel?.noteEntry(from);
                    }
                  }}
                >
                  {children}
                </div>
              </TitleContext.Provider>
            </FooterContext.Provider>,
            contentEl,
          )
        : null}
      {visible && !narrow && panel.container
        ? createPortal(
            <section
              ref={setFrameEl}
              className="interaction-panel"
              aria-label={title}
              onKeyDown={(event) => {
                // A domain control may own a portaled menu/dialog and its own focus trap.
                if (!event.currentTarget.contains(event.target as Node)) return;
                if (event.key === "Escape") {
                  event.stopPropagation();
                  if (!isFieldTarget(event.target)) close();
                }
              }}
            >
              <WorkPanelHeader title={title} label={label} icon={icon}>
                {fullViewAction}
                <button
                  data-panel-close
                  type="button"
                  onClick={close}
                  aria-label="Close result panel"
                >
                  <X size={18} />
                </button>
              </WorkPanelHeader>
              {contentSlot}
              <div
                className="interaction-panel-footer"
                ref={setFooterContainer}
              >
                {footer}
              </div>
            </section>,
            panel.container,
          )
        : null}
      {visible && narrow && !fullOpen ? (
        <InlineWorkPanelFrame
          ref={setFrameEl}
          title={title}
          summary={inlineSummary ?? title}
          label={label}
          icon={icon}
          expanded={expanded}
          onExpand={() => panel?.setActiveCollapsed(false)}
          onCollapse={() => panel?.setActiveCollapsed(true)}
          fullViewAction={fullViewAction}
          onClose={close}
          contentSlot={contentSlot}
          footerRef={setFooterContainer}
          footer={footer}
        />
      ) : null}
      {visible && narrow && fullOpen ? (
        <WorkPanelModal
          ref={setFrameEl}
          title={title}
          label={label}
          icon={icon}
          onClose={close}
          onExitFull={() => setFullOpen(false)}
          contentSlot={contentSlot}
          footerRef={setFooterContainer}
          footer={footer}
          inertRoot={layoutRoot}
        />
      ) : null}
    </>
  );
}
