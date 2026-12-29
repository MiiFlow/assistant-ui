/**
 * The turn's stylesheet, injected with the panel keyframes (so it also reaches
 * a Shadow DOM host). Classes are `mf-tx-*`, and item kinds are `mf-tx-k-*`,
 * so a content class can never restyle a line.
 *
 * Motion rules:
 * - Only what is under way moves: the mark, the picture of a running step, the
 *   face of a working specialist. What has ended is still, once its tick has
 *   shown and gone.
 * - Finishing never restyles words: a line has one ink and one height, and its
 *   picture says how it stands.
 * - An animation starts because something arrived or changed, never because an
 *   attribute around it did: no rule here may give a word that is already on
 *   screen another `animation-name`, which would play its entrance again.
 * - Only `opacity` and `transform` animate, apart from small colour changes and
 *   the one fold: specialists closing into their heading once the reply has
 *   moved on. Rows keep their height while their words change.
 * - Only a turn that was watched while it ran moves. `data-watched` says so to
 *   what loops; it can appear later, when a loaded turn goes on, so what enters
 *   carries `data-enters`, decided once when it mounts.
 */
export const TRANSCRIPT_CSS = `
.mf-tx,.mf-tx-below{
--mf-tx-accent:var(--chat-activity,var(--chat-primary));
--mf-tx-surface:var(--chat-surface,#ffffff);
--mf-tx-rule:var(--chat-rule,color-mix(in srgb,var(--chat-text) 18%,var(--mf-tx-surface)));
--mf-tx-thread:color-mix(in srgb,var(--chat-text) 14%,var(--mf-tx-surface));
--mf-tx-muted:color-mix(in srgb,var(--chat-text) 70%,transparent);
--mf-tx-ok:var(--chat-tone-success-fg,#19734A);
--mf-tx-ease:cubic-bezier(.22,1,.36,1);
position:relative;min-width:0;font-family:var(--chat-font-family,inherit)}
.mf-tx-flow{container-type:inline-size;display:flex;flex-direction:column;gap:10px;min-width:0}
.mf-tx-item{min-width:0}
.mf-tx-item[hidden]{display:none}
.mf-tx-enter{animation:mf-tx-in 180ms var(--mf-tx-ease) both}
@keyframes mf-tx-in{from{opacity:0}}

.mf-tx-lane{min-width:0}
.mf-tx-lane-row{display:grid;grid-template-columns:34px minmax(0,1fr);align-items:start;width:100%;min-height:28px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--mf-tx-muted);font:inherit;font-size:14px;line-height:22px;text-align:left;transition:color 180ms ease-out}
button.mf-tx-lane-row{cursor:pointer}
.mf-tx-slot{width:24px;height:28px;display:grid;place-items:center}
/* The chevron takes no width of its own, so it never wraps onto a line alone. */
.mf-tx-lane-text{display:block;min-width:0;padding:3px 19px 3px 0;overflow-wrap:anywhere}
.mf-tx-lane:is([data-status="failed"],[data-status="interrupted"]:not([data-stopped]),[data-partial])>.mf-tx-lane-row .mf-tx-lane-act,.mf-tx-tail[data-failed]{color:var(--chat-error)}
.mf-tx-team-failure{color:var(--chat-error)}
.mf-tx-note{font-size:14px;color:var(--mf-tx-muted)}
.mf-tx-lane-time{font-variant-numeric:tabular-nums}
.mf-tx-tag{font-size:12px;font-weight:600;padding:1px 6px;border-radius:4px;box-shadow:inset 0 0 0 1px var(--mf-tx-rule)}
.mf-tx-chev{display:inline-flex;align-items:center;flex-shrink:0;margin:0 -19px 0 8px;vertical-align:-1px;transition:transform 180ms var(--mf-tx-ease)}
[aria-expanded="true"]>*>.mf-tx-chev{transform:rotate(90deg)}
@media (hover:hover){button.mf-tx-lane-row:hover{color:var(--chat-text)}}
@media (pointer:coarse){button.mf-tx-lane-row{min-height:44px}button.mf-tx-lane-row .mf-tx-slot{height:44px}button.mf-tx-lane-row .mf-tx-lane-text{padding:11px 19px 11px 0}}
.mf-tx-folded{margin-bottom:6px;grid-template-columns:minmax(0,1fr)}
.mf-tx-folded .mf-tx-slot{display:none}

/* A step: the picture of what it does, and on its corner how it ended. */
.mf-tx-glyph{position:relative;display:grid;place-items:center;width:24px;height:24px;border-radius:8px;--mf-tx-glyph:transparent;background:var(--mf-tx-glyph);color:var(--mf-tx-muted);transition:color 180ms ease-out,background-color 180ms ease-out}
.mf-tx-slot{isolation:isolate}
.mf-tx-glyph[data-status="running"]{color:color-mix(in srgb,var(--mf-tx-accent) 78%,var(--chat-text));--mf-tx-glyph:color-mix(in srgb,var(--mf-tx-accent) 13%,var(--mf-tx-surface))}
.mf-tx-glyph[data-status="queued"] .mf-tx-picture{opacity:.55}
/* Lookups in a row share a line: a picture for each, in the order they began,
   then the words of one. Past five, the oldest are a number. */
.mf-tx-lane-row[data-tokens]{grid-template-columns:auto minmax(0,1fr)}
/* Beside several pictures the words keep to one line, so the row keeps its
   height while they change. Opened, it says them all in full. */
[data-tokens="many"]>.mf-tx-lane-text{display:flex;align-items:baseline}
[data-tokens="many"]>.mf-tx-lane-text>*{flex:none;white-space:pre}
[data-tokens="many"]>.mf-tx-lane-text>.mf-tx-lane-title{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
[data-tokens="many"]>.mf-tx-lane-text>.mf-tx-lane-title:has([data-changing]){text-overflow:clip}
.mf-tx-tokens{display:flex;align-items:center;gap:4px;width:auto;margin-right:10px}
.mf-tx-more{font-size:12px;font-weight:600;font-variant-numeric:tabular-nums}
.mf-tx-tokens[data-slid="0"]>:not(.mf-tx-more){animation:mf-tx-slid-a 220ms var(--mf-tx-ease)}
.mf-tx-tokens[data-slid="1"]>:not(.mf-tx-more){animation:mf-tx-slid-b 220ms var(--mf-tx-ease)}
@keyframes mf-tx-slid-a{from{transform:translateX(28px)}}
@keyframes mf-tx-slid-b{from{transform:translateX(28px)}}
.mf-tx-picture{width:16px;height:16px;overflow:visible}
.mf-tx-picture g{transform-box:fill-box;transform-origin:center}
.mf-tx-icon{position:absolute;right:-4px;bottom:-4px;width:12px;height:12px;border-radius:50%;box-shadow:0 0 0 1.5px var(--mf-tx-surface)}
.mf-tx-icon circle{fill:var(--mf-tx-ok)}
.mf-tx-icon path{stroke:var(--mf-tx-surface);stroke-dasharray:1}
.mf-tx-icon:is([data-status="failed"],[data-partial]) circle{fill:var(--chat-error)}
.mf-tx-icon[data-status="interrupted"] circle{fill:color-mix(in srgb,var(--chat-text) 60%,var(--mf-tx-surface))}
.mf-tx-icon[data-draw]{animation:mf-tx-stamp 180ms var(--mf-tx-ease) both}
:is(.mf-tx-glyph,.mf-tx-mate-mark)>.mf-tx-icon[data-status="done"]:not([data-partial]){opacity:0;animation:mf-tx-tick 1.5s var(--mf-tx-ease)}
@keyframes mf-tx-tick{0%{opacity:0;transform:scale(.4)}12%,80%{opacity:1;transform:none}100%{opacity:0;transform:none}}
.mf-tx-icon[data-draw] path{animation:mf-tx-draw 180ms var(--mf-tx-ease) 120ms both}
@keyframes mf-tx-stamp{from{opacity:0;transform:scale(.4)}}
@keyframes mf-tx-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.mf-tx-picture[data-enters]{animation:mf-tx-in 180ms var(--mf-tx-ease)}
.mf-tx[data-watched] .mf-tx-glyph[data-status="running"] .mf-tx-picture g{animation:var(--play) 1.8s cubic-bezier(.45,.05,.4,1) infinite}
.mf-tx-picture g:nth-of-type(2){animation-delay:140ms!important}
.mf-tx-picture g:nth-of-type(3){animation-delay:280ms!important}
[data-kind="search"]{--play:mf-tx-seek}
[data-kind="web"]{--play:mf-tx-turn}
[data-kind="chart"]{--play:mf-tx-grow}
[data-kind="chart"] g{transform-origin:bottom!important}
:is([data-kind="table"],[data-kind="list"],[data-kind="doc"]){--play:mf-tx-rule}
:is([data-kind="table"],[data-kind="list"],[data-kind="doc"]) g{transform-origin:left!important}
[data-kind="image"]{--play:mf-tx-rise}
[data-kind="write"]{--play:mf-tx-scribble}
[data-kind="tool"]{--play:mf-tx-slide}
[data-kind="tool"] g:nth-of-type(2){animation-direction:reverse!important}
@keyframes mf-tx-seek{0%,100%{transform:none}25%{transform:translate(1.6px,-1px)}50%{transform:translate(1.2px,1.4px)}75%{transform:translate(-1.2px,.8px)}}
@keyframes mf-tx-turn{0%,100%{transform:none}50%{transform:scaleX(.12)}}
@keyframes mf-tx-grow{0%,60%,100%{transform:none}25%{transform:scaleY(.35)}}
@keyframes mf-tx-rule{0%,70%,100%{transform:none}30%{transform:scaleX(.2)}}
@keyframes mf-tx-rise{0%,70%,100%{transform:none}30%{transform:translateY(2.6px)}}
@keyframes mf-tx-scribble{0%,60%,100%{transform:none}15%,45%{transform:translate(1.6px,-.4px) rotate(5deg)}30%{transform:translate(-.6px,.4px) rotate(-4deg)}}
@keyframes mf-tx-slide{0%,100%{transform:none}50%{transform:translateX(-3.6px)}}
.mf-tx-dot{width:7px;height:7px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--mf-tx-muted)}
.mf-tx-dot[data-failed]{box-shadow:inset 0 0 0 1.5px var(--chat-error)}

/* Work that follows work hangs on one hairline, drawn down to what is new. */
.mf-tx-k-work,.mf-tx-mate,.mf-tx-team>.mf-tx-lane{position:relative}
.mf-tx-k-work:not([hidden]):not(:has(>.mf-tx-team[data-open])):has(+.mf-tx-k-work:not([hidden]))::after,.mf-tx-mate:not(:last-child)::after,.mf-tx-team>.mf-tx-lane::after{content:"";position:absolute;left:11.5px;top:29px;bottom:-9px;width:1px;background:var(--mf-tx-thread);transform-origin:top;pointer-events:none}
.mf-tx-mate:not(:last-child)::after{top:25px;bottom:-7px}
.mf-tx-team>.mf-tx-lane::after{top:27px;bottom:-7px}
/* Taller rows for a finger: the marks sit 8px lower, and so do the threads. */
@media (pointer:coarse){
/* Touch rows already add 16px. Leave room for the message actions. */
.mf-tx-flow{gap:6px}
.mf-tx-k-work::after{top:37px!important;bottom:-13px!important}
.mf-tx-mate::after{top:33px!important;bottom:-15px!important}
.mf-tx-team>.mf-tx-lane::after{top:35px!important;bottom:-15px!important}
}
.mf-tx:not([data-settled]) :is(.mf-tx-k-work:has(+.mf-tx-k-work.mf-tx-enter),.mf-tx-mate:has(+.mf-tx-mate[data-enters]))::after{animation:mf-tx-thread 240ms var(--mf-tx-ease) backwards}
@keyframes mf-tx-thread{from{transform:scaleY(0)}}
/* Its thread belongs to the specialists; folded, there is nothing to lead to. */
.mf-tx-team>.mf-tx-lane::after{transition:opacity 180ms ease-out}
.mf-tx-team:not([data-open])>.mf-tx-lane::after{opacity:0}

/* Specialists: one line each, at one height and in one ink from start to end. */
.mf-tx-mates{display:grid;grid-template-rows:0fr;visibility:hidden;opacity:0;transition:grid-template-rows 240ms var(--mf-tx-ease),opacity 180ms ease-out,visibility 0s 240ms}
/* The room below is for the last mark's corner, which the fold would cut. */
.mf-tx-mates>div{min-height:0;overflow:hidden}
.mf-tx-mates>div::after{content:"";display:block;height:4px}
.mf-tx-team[data-open]>.mf-tx-mates{grid-template-rows:1fr;visibility:visible;opacity:1;transition-delay:0s}
.mf-tx-mate{margin-top:4px}
.mf-tx-mate>.mf-tx-mate-row{display:flex;align-items:center;color:var(--mf-tx-muted)}
.mf-tx-mate-row>.mf-tx-slot{flex:none;margin-right:10px}
.mf-tx-mate-row.mf-focus:focus-visible{outline-offset:-2px}
@media (hover:hover){.mf-tx-mate-row:hover{background:color-mix(in srgb,var(--chat-text) 4%,transparent)}}
button.mf-tx-lane-row:active{background:color-mix(in srgb,var(--chat-text) 8%,transparent)}
/* The text takes the whole line, so the chevron stays put while words change. */
.mf-tx-mate-text{flex:1 1 0;display:flex;align-items:baseline;gap:8px;min-width:0;overflow:hidden}
.mf-tx-mate-name{flex:none;max-width:55%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;color:var(--chat-text)}
/* What it does and what it found are one text in one look: finishing must not restyle it. */
.mf-tx-mate-text .mf-tx-lane-act{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--mf-tx-muted)}
.mf-tx-mate-text .mf-tx-lane-act:has([data-changing]){text-overflow:clip}
/* Opened, it says the same in full just below. */
.mf-tx-mate-row[aria-expanded="true"] .mf-tx-lane-act{display:none!important}
.mf-tx-mate-end{flex:none;display:flex;align-items:center;gap:8px;padding:0 8px;font-size:12px}
.mf-tx-mate-end .mf-tx-chev{margin:0}
@container (max-width:460px){
[data-tokens="many"]>.mf-tx-lane-text>.mf-tx-lane-title{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal;overflow-wrap:anywhere}
.mf-tx-mate-text{display:block;padding:3px 0}
.mf-tx-mate-name{display:block;max-width:none}
.mf-tx-mate-text .mf-tx-lane-act{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;min-height:22px;white-space:normal;overflow-wrap:anywhere}
.mf-tx-mate[data-status="failed"] .mf-tx-lane-act{-webkit-line-clamp:unset}
.mf-tx-mate>.mf-tx-mate-row{align-items:start}
/* Two lines are tall enough for a finger; the mark stays beside the name. */
.mf-tx-mate>.mf-tx-mate-row>.mf-tx-slot{height:28px!important}
.mf-tx-mate::after{top:25px!important;bottom:-7px!important}
.mf-tx-mate-end{min-height:28px}
}
.mf-tx-mate-mark{position:relative;display:grid;place-items:center;width:24px;height:24px}
.mf-tx-mate-who{display:grid;place-items:center}
.mf-tx-mate>.mf-tx-lane-body{padding:4px 0 12px 34px}
.mf-tx-mate[data-enters]{animation:mf-tx-join 180ms var(--mf-tx-ease) 60ms backwards}
@keyframes mf-tx-join{from{opacity:0;transform:translateY(-4px)}}
/* Use the same moving tool picture as the rest of the turn. Its place at
   the corner of the platform is also where the ending will appear. */
.mf-tx-mate-mark>.mf-tx-glyph{position:absolute;right:-6px;bottom:-4px;width:14px;height:14px;border-radius:50%;box-shadow:0 0 0 1px var(--mf-tx-surface)}
.mf-tx-mate-mark .mf-tx-picture{width:13px;height:13px;stroke-width:1.8}
.mf-tx[data-watched] .mf-tx-team:not([data-open]) .mf-tx-mate-mark .mf-tx-picture g{animation:none}
.mf-tx-mate[data-status="queued"] .mf-tx-mate-who{opacity:.5}

/* The old words leave before the new ones come, on one line, inside the row. */
:is(.mf-tx-lane-text,.mf-tx-tail){overflow-x:clip}
.mf-tx-phrase{position:relative}
.mf-tx-new{animation:mf-tx-in 180ms var(--mf-tx-ease) 100ms both}
.mf-tx-old{position:absolute;inset:0 auto auto 0;width:max-content;white-space:nowrap;pointer-events:none;animation:mf-tx-out 120ms ease-out both}
@keyframes mf-tx-out{to{opacity:0;transform:translateY(-4px)}}
.mf-tx[data-watched] .mf-tx-lane[data-arrived]>.mf-tx-lane-row .mf-tx-lane-text{animation:mf-tx-in 180ms var(--mf-tx-ease) 400ms both}

/* The mark's line. While the reply runs it takes the room its footer will, so
   nothing moves when the one replaces the other. */
.mf-tx-tail{display:flex;align-items:center;gap:10px;margin-top:-2px;min-height:28px;font-size:14px;line-height:20px;color:var(--mf-tx-muted);font-variant-numeric:tabular-nums}
.mf-tx-tail[data-running]{min-height:var(--chat-action-size,28px);margin-bottom:calc(-8px - var(--mf-tx-foot-lap,0px))}
.mf-tx-tail:first-child{margin-top:8px}
.mf-tx-below{display:flow-root}
.mf-tx-tail-slot{flex:none;width:28px;height:28px;margin-left:-2px;display:grid;place-items:center}

.mf-tx-lane-body{padding:2px 0 8px 34px;min-width:0}
.mf-tx-term{margin:2px 0;padding:8px 12px;border-radius:8px;background:color-mix(in srgb,var(--chat-text) 5%,transparent);font:12px/1.6 var(--chat-font-mono,ui-monospace,monospace);color:var(--mf-tx-muted);white-space:pre-wrap;word-break:break-word;max-height:16rem;overflow:auto}
.mf-tx-term-out{color:var(--chat-text)}

.mf-tx-reasoning>summary{display:inline-flex;align-items:center;min-height:28px;font-size:14px;color:var(--mf-tx-muted);cursor:pointer}
.mf-tx-reasoning-body{font-size:14px;line-height:1.6;color:var(--mf-tx-muted)}

/* The cursor stands after the newest word, so a word is nearly there at once.
   For every word of a turn, not only while it is written: see the motion rules. */
.mf-tx .chat-prose [data-mf-word]{animation-name:mf-tx-word}
@keyframes mf-tx-word{from{opacity:.45}}
/* An earlier turn has arrived for good. What it folds away is hidden, and would
   arrive again when shown. This is set once and never taken back. */
.mf-tx[data-settled] :is(.chat-prose [data-mf-word],.mf-tx-enter,.mf-tx-mate[data-enters],.mf-tx-picture[data-enters],.mf-tx-tokens>*,.mf-tx-icon[data-draw],.mf-tx-icon[data-draw] path,.mf-tx-new,.mf-face[data-mood="done"] *){animation:none!important}
/* A cursor inside an opened specialist stands still. */
.mf-tx .mf-chip-caret{animation:none!important;opacity:.6}

.mf-tx-edge,.mf-tx-caret{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;opacity:0;transition:opacity 120ms ease-out;z-index:1}
.mf-tx-edge-mark{position:absolute;display:grid;place-items:center;width:28px;height:28px;left:-14px;top:-14px;transform-origin:left center;transition:transform 180ms var(--mf-tx-ease)}
.mf-tx-edge[data-alone] .mf-tx-edge-mark{transform:scale(1.2)}
.mf-tx-edge[data-state="none"] *{animation-play-state:paused!important}
.mf-tx-caret::before{content:"";position:absolute;left:-1px;top:-9px;width:3px;height:18px;border-radius:2px;background:var(--mf-tx-accent)}
.mf-tx .chat-prose[data-streaming="true"]>*::after,.mf-tx .chat-prose[data-streaming="true"]>*>li>p::after{display:none!important}
.mf-tx-rest{display:inline-block;width:28px;height:24px;flex-shrink:0}

.mf-tx-mark{--mf-face:var(--mf-tx-accent)}
.mf-tx-mate-face{--mf-face:color-mix(in srgb,var(--chat-text) 62%,var(--mf-tx-surface))}

/* A face. Each part moves for one reason, so moods blend into each other. */
.mf-face{position:relative;display:block;flex:none;--mf-face-ink:var(--chat-surface,#fff)}
.mf-face svg{display:block;overflow:visible}
.mf-face g,.mf-face path{transform-box:fill-box;transform-origin:center}
.mf-face-head,.mf-face-glance,.mf-face-lids,.mf-face-smile,.mf-face-flat{transition:transform 180ms cubic-bezier(.22,1,.36,1),opacity 180ms ease-out}
.mf-face-look{transform:translate(calc(var(--mf-look-x,0)*2.8px),calc(var(--mf-look-y,0)*2px));transition:transform 120ms cubic-bezier(.22,1,.36,1)}
.mf-face-flat{opacity:0;transform:scaleX(.6)}
/* A smile is for the reader: writing to them, asking them, done. */
.mf-face:is([data-mood="thinking"],[data-mood="working"],[data-mood="failed"],[data-mood="stopped"],[data-mood="queued"]) .mf-face-flat{opacity:1;transform:none}
.mf-face:is([data-mood="thinking"],[data-mood="working"],[data-mood="failed"],[data-mood="stopped"],[data-mood="queued"]) .mf-face-smile{opacity:0;transform:scaleY(.2)}
.mf-face[data-mood="thinking"] .mf-face-glance{transform:translate(2.4px,-2.2px)}
.mf-face[data-mood="working"] .mf-face-glance{transform:translate(1px,-1.8px)}
.mf-face[data-mood="writing"] .mf-face-glance{transform:translate(2.2px,-1.2px)}
.mf-face[data-mood="writing"] .mf-face-lids{transform:scaleY(.82)}
.mf-face[data-mood="queued"] .mf-face-lids{transform:scaleY(.2)}
.mf-face:is([data-mood="failed"],[data-mood="stopped"]) .mf-face-lids{transform:scaleY(.42)}
.mf-face:is([data-mood="failed"],[data-mood="stopped"],[data-mood="queued"]) svg{filter:saturate(.35);opacity:.7}
.mf-face[data-mood="waiting"] .mf-face-head{transform:rotate(-7deg)}
.mf-face[data-mood="waiting"] .mf-face-lids{transform:scale(1.12)}
.mf-face svg{transition:opacity 180ms ease-out}
[data-watched] .mf-face:is([data-mood="thinking"],[data-mood="working"],[data-mood="writing"]) .mf-face-eyes{animation:mf-face-blink 4.2s ease-in-out calc(var(--mf-face-n,0)*-1.3s) infinite}
.mf-tx[data-watched] .mf-face[data-mood="thinking"] .mf-face-glance{animation:mf-face-ponder 4.8s cubic-bezier(.45,.05,.4,1) infinite}
.mf-tx[data-watched] [data-noticed] .mf-face[data-mood] .mf-face-glance,.mf-tx[data-watched] .mf-face[data-noticed][data-mood] .mf-face-glance{animation:none;transform:none}
.mf-tx[data-watched] .mf-face[data-mood="waiting"] .mf-face-head{animation:mf-face-ask 2.4s ease-in-out infinite}
.mf-face[data-mood="done"][data-live] .mf-face-head{animation:mf-face-hop 520ms cubic-bezier(.22,1,.36,1)}
.mf-face[data-mood="done"][data-live] .mf-face-eyes{animation:mf-face-glad 520ms ease-out}
@keyframes mf-face-blink{0%,93%,100%{transform:none}96.5%{transform:scaleY(.08)}}
@keyframes mf-face-ponder{0%,38%,100%{transform:translate(2.4px,-2.2px)}48%,86%{transform:translate(-2.4px,-2.2px)}}
@keyframes mf-face-ask{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(-3deg) translateY(-1px)}}
@keyframes mf-face-hop{30%{transform:translateY(-3px) rotate(-6deg)}}
@keyframes mf-face-glad{15%,60%{transform:scale(1.25,.25)}}
.mf-face-badge{position:absolute;right:-4px;bottom:-4px;display:grid;place-items:center;width:16px;height:16px;border-radius:50%;background:var(--mf-face-badge,var(--mf-tx-surface,var(--chat-surface,#fff)));box-shadow:0 0 0 1px var(--mf-tx-rule,transparent)}
.mf-face-badge>*{width:10px;height:10px;object-fit:contain}
@media (forced-colors:active){.mf-face{--mf-face:ButtonText;--mf-face-ink:ButtonFace}}

.mf-result[data-arrives]{animation:mf-result 420ms cubic-bezier(.22,1,.36,1) both}
@keyframes mf-result{from{opacity:0;transform:scale(.985)}}
@media (prefers-reduced-motion:reduce){
.mf-tx *,.mf-tx *::before,.mf-tx *::after,.mf-face *,.mf-result{animation:none!important;transition:none!important}
}
`;
