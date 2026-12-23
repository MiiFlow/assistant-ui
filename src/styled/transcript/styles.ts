/**
 * The turn's stylesheet, injected with the panel keyframes (so it also reaches
 * a Shadow DOM host). Classes are `mf-tx-*`, and item kinds are `mf-tx-k-*`,
 * so a content class can never restyle a line.
 *
 * Motion rules:
 * - One thing loops at a time: the mark's own light and the sheen on the words
 *   beside it (`data-live`). A mark that breathes means it is the reader's turn.
 * - Text only fades; whatever moves uses `transform`. Lines keep their height.
 * - Only a turn that was watched while it ran moves (`data-watched`).
 */
export const TRANSCRIPT_CSS = `
.mf-tx{
--mf-tx-accent:var(--chat-activity,var(--chat-primary));
--mf-tx-surface:var(--chat-surface,#ffffff);
--mf-tx-rule:var(--chat-rule,color-mix(in srgb,var(--chat-text) 18%,var(--mf-tx-surface)));
--mf-tx-muted:color-mix(in srgb,var(--chat-text) 70%,transparent);
--mf-tx-ok:var(--chat-tone-success-fg,#19734A);
--mf-tx-ease:cubic-bezier(.22,1,.36,1);
position:relative;min-width:0;font-family:var(--chat-font-family,inherit)}
.mf-tx-flow{display:flex;flex-direction:column;gap:10px;min-width:0}
.mf-tx-item{min-width:0}
.mf-tx-item[hidden]{display:none}
.mf-tx-enter{animation:mf-tx-in 180ms var(--mf-tx-ease) both}
@keyframes mf-tx-in{from{opacity:0}}

.mf-tx-lane{min-width:0}
.mf-tx-lane-row{display:grid;grid-template-columns:28px minmax(0,1fr);align-items:start;width:100%;min-height:28px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--mf-tx-muted);font:inherit;font-size:14px;line-height:22px;text-align:left}
button.mf-tx-lane-row{cursor:pointer}
.mf-tx-slot{width:18px;height:28px;display:grid;place-items:center}
/* The chevron takes no width of its own, so it never wraps onto a line alone. */
.mf-tx-lane-text{display:block;min-width:0;padding:3px 19px 3px 0;overflow-wrap:anywhere}
.mf-tx-lane-title[data-lead]{font-weight:600;color:var(--chat-text)}
.mf-tx-lane-title[data-lead]+.mf-tx-lane-act{padding-left:4px}
/* A specialist's row changes its words many times; it keeps one line, so the rows below stay put. */
.mf-tx-lane[data-lead]:not([data-status="failed"]):not([data-status="interrupted"])>.mf-tx-lane-row .mf-tx-lane-text{display:flex;white-space:pre}
.mf-tx-lane[data-lead]:not([data-status="failed"]):not([data-status="interrupted"])>.mf-tx-lane-row .mf-tx-lane-act{min-width:0;overflow:hidden;text-overflow:ellipsis}
.mf-tx-lane:is([data-status="failed"],[data-status="interrupted"]:not([data-stopped]),[data-partial])>.mf-tx-lane-row .mf-tx-lane-act,.mf-tx-tail[data-failed]{color:var(--chat-error)}
.mf-tx-note{font-size:14px;color:var(--mf-tx-muted)}
.mf-tx-lane-time{font-variant-numeric:tabular-nums}
.mf-tx-tag{font-size:12px;font-weight:600;padding:1px 6px;border-radius:4px;box-shadow:inset 0 0 0 1px var(--mf-tx-rule)}
.mf-tx-chev{display:inline-flex;align-items:center;flex-shrink:0;margin:0 -19px 0 8px;vertical-align:-1px;transition:transform 180ms var(--mf-tx-ease)}
[aria-expanded="true"]>.mf-tx-lane-text>.mf-tx-chev{transform:rotate(90deg)}
@media (hover:hover){button.mf-tx-lane-row:hover{color:var(--chat-text)}}
@media (pointer:coarse){button.mf-tx-lane-row{min-height:44px}button.mf-tx-lane-row .mf-tx-slot{height:44px}button.mf-tx-lane-row .mf-tx-lane-text{padding:11px 19px 11px 0}}
.mf-tx-folded{margin-bottom:6px;grid-template-columns:minmax(0,1fr)}
.mf-tx-folded .mf-tx-slot{display:none}

.mf-tx-icon{width:15px;height:15px}
.mf-tx-icon path{stroke:var(--mf-tx-ok);stroke-dasharray:1}
.mf-tx-lane:is([data-status="failed"],[data-partial])>.mf-tx-lane-row .mf-tx-icon path{stroke:var(--chat-error)}
.mf-tx-lane[data-status="interrupted"]>.mf-tx-lane-row .mf-tx-icon path{stroke:var(--mf-tx-muted)}
.mf-tx-icon[data-draw] path{animation:mf-tx-draw 260ms var(--mf-tx-ease) 80ms both}
@keyframes mf-tx-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.mf-tx-dot{width:7px;height:7px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--mf-tx-muted)}
.mf-tx-dot[data-on]{background:var(--mf-tx-muted);box-shadow:none}
.mf-tx-dot[data-failed]{box-shadow:inset 0 0 0 1.5px var(--chat-error)}

.mf-tx-phrase{position:relative}
.mf-tx-new{animation:mf-tx-in 180ms var(--mf-tx-ease) 50ms both}
.mf-tx-old{position:absolute;inset:0 auto auto 0;width:100%;pointer-events:none;animation:mf-tx-out 120ms ease-out both}
@keyframes mf-tx-out{to{opacity:0;transform:translateY(-5px)}}
[data-live]>.mf-tx-lane-row .mf-tx-lane-title:not([data-lead]) .mf-tx-phrase:not([data-changing]),.mf-tx-tail[data-live] .mf-tx-phrase:not([data-changing]){background:linear-gradient(100deg,var(--mf-tx-muted) 40%,var(--chat-text) 50%,var(--mf-tx-muted) 60%) 100% 0/280% 100%;-webkit-background-clip:text;background-clip:text;color:transparent}
.mf-tx[data-watched] [data-live]>.mf-tx-lane-row .mf-tx-lane-title:not([data-lead]) .mf-tx-phrase:not([data-changing]),.mf-tx[data-watched] .mf-tx-tail[data-live] .mf-tx-phrase:not([data-changing]){animation:mf-tx-sheen 2s linear infinite}
@keyframes mf-tx-sheen{0%,15%{background-position:100% 0}85%,100%{background-position:0 0}}
.mf-tx[data-watched] .mf-tx-lane[data-arrived]>.mf-tx-lane-row .mf-tx-lane-text,.mf-tx[data-watched] .mf-tx-tail .mf-tx-lane-text{animation:mf-tx-in 180ms var(--mf-tx-ease) 400ms both}

.mf-tx-lane-body{padding:2px 0 8px 28px;min-width:0}
.mf-tx-term{margin:2px 0;padding:8px 12px;border-radius:8px;background:color-mix(in srgb,var(--chat-text) 5%,transparent);font:12px/1.6 var(--chat-font-mono,ui-monospace,monospace);color:var(--mf-tx-muted);white-space:pre-wrap;word-break:break-word;max-height:16rem;overflow:auto}
.mf-tx-term-out{color:var(--chat-text)}

.mf-tx-reasoning>summary{display:inline-flex;align-items:center;min-height:28px;font-size:14px;color:var(--mf-tx-muted);cursor:pointer}
.mf-tx-reasoning-body{font-size:14px;line-height:1.6;color:var(--mf-tx-muted)}

/* The cursor stands after the newest word, so that word shows at once. */
.mf-tx [data-live-text] .chat-prose [data-mf-word]{animation-name:mf-tx-word}
@keyframes mf-tx-word{from{opacity:.45}}
/* One thing loops at a time: the mark, not a cursor inside an opened specialist. */
.mf-tx .mf-chip-caret{animation:none!important;opacity:.6}

.mf-tx-edge{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;opacity:0;transition:opacity 120ms ease-out;z-index:1}
.mf-tx-edge>*{position:absolute;transition:opacity 120ms ease-out,transform 180ms var(--mf-tx-ease)}
.mf-tx-edge-mark{display:grid;place-items:center;width:22px;height:22px;left:-11px;top:-11px}
.mf-tx-edge-caret{left:-1px;top:-9px;width:3px;height:18px;border-radius:2px;background:var(--mf-tx-accent);opacity:0;transform:scaleY(.2)}
.mf-tx-edge[data-state="write"] .mf-tx-edge-mark{opacity:0;transform:scale(.3)}
.mf-tx-edge[data-state="write"] .mf-tx-edge-caret{opacity:1;transform:none}
.mf-tx .chat-prose[data-streaming="true"]>*::after,.mf-tx .chat-prose[data-streaming="true"]>*>li::after{display:none!important}
.mf-tx-rest{display:inline-block;width:22px;height:24px;flex-shrink:0}

.mf-tx-mark-arc{animation:mf-tx-arc 2s linear infinite}
@keyframes mf-tx-arc{to{stroke-dashoffset:-100}}
.mf-tx-mark[data-live] .mf-tx-mark-tick{animation:mf-tx-mark-draw 520ms var(--mf-tx-ease) both}
@keyframes mf-tx-mark-draw{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}
.mf-tx-mark[data-state="waiting"]{animation:mf-tx-breathe 2.4s ease-in-out infinite}
@keyframes mf-tx-breathe{50%{opacity:.5}}

.mf-result[data-arrives]{animation:mf-result 420ms cubic-bezier(.22,1,.36,1) both}
@keyframes mf-result{from{opacity:0;transform:scale(.985)}}
@media (prefers-reduced-motion:reduce){
.mf-tx *,.mf-tx *::before,.mf-tx *::after,.mf-tx-enter,.mf-result{animation:none!important;transition:none!important}
}
`;
