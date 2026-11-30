/**
 * Layout for chat pie charts (V4-BUG-011).
 *
 * Recharts draws each slice label outside the pie, `PIE_LABEL_OFFSET` px past
 * the outer radius at the slice's mid angle, anchored so the text runs away
 * from the centre. Nothing keeps that text inside the SVG, so on a narrow
 * column (a 358 px chat bubble on a phone, or the extension side panel) a
 * label on the left or right was cut at the chart edge. `computePieLayout`
 * checks every label against the chart box and either shrinks the pie until
 * all labels fit or, when that would make the pie too small, drops the outside
 * labels and puts "name: pct%" in the legend, which is HTML and wraps.
 *
 * Pure TypeScript with no recharts or React import, so both chat renderers use
 * it: the web app's MUI chart (recharts 3) and this package's chart (recharts
 * 2). Everything that differs between them (measured width, label font, text
 * measurer) is an explicit input. The recharts numbers below are the same in
 * 2.15 and 3.x; the rendered tests read the drawn label positions, so a
 * recharts change that moves them fails a test.
 */

/** Recharts' default distance from the outer radius to a slice label (2.x and 3.x). */
export const PIE_LABEL_OFFSET = 20;
/** Space kept between a label and the chart's left or right edge. */
const EDGE_GAP = 8;
/** Recharts' default PieChart margin on each side (2.x and 3.x). */
export const PIE_CHART_MARGIN = 5;
const CHART_MARGIN = PIE_CHART_MARGIN;
/** Recharts' default legend item icon: 14 px swatch and its 4 px right margin (2.x and 3.x). */
const LEGEND_ITEM_ICON = 18;
/** Recharts' default legend item right margin (2.x and 3.x). */
const LEGEND_ITEM_MARGIN = 10;
/** A legend item's width beyond its text. */
const LEGEND_ITEM_CHROME = LEGEND_ITEM_ICON + LEGEND_ITEM_MARGIN;
/** Below this share of the default radius, labels give way to the legend. */
const MIN_RADIUS_SHARE = 0.75;
/** Pie size in legend mode, relative to the plot area recharts leaves after the legend. */
export const LEGEND_MODE_RADIUS = "80%";
const LEGEND_MODE_SHARE = 0.8;
/**
 * Smallest pie radius in legend mode. A long legend that wraps to many lines
 * would otherwise squeeze the pie to a few dozen px, so the chart grows taller
 * instead.
 */
export const MIN_LEGEND_MODE_RADIUS = 60;

export interface PieSlice {
  name: string;
  value: number;
}

/** Recharts counts every finite number, negatives included, toward a pie's total. */
const sliceValue = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

export function pieTotal(slices: PieSlice[]): number {
  return slices.reduce((sum, s) => sum + sliceValue(s.value), 0);
}

/** A slice's share of the total, computed and rounded as recharts' old labels did. */
export function piePercentLabel(value: number, total: number): string {
  const share = total !== 0 ? (sliceValue(value) / total) * 100 : 0;
  return `${share.toFixed(0)}%`;
}

export function pieSliceLabel(slice: PieSlice, total: number): string {
  return `${slice.name}: ${piePercentLabel(slice.value, total)}`;
}

/**
 * Lines one legend item takes when it is wider than the legend. Recharts
 * renders each item as an inline-block `li` (swatch, then the text in a
 * span), so an item that does not fit fills a line of its own and its text
 * wraps at spaces inside it.
 */
function wrappedItemLines(
  text: string,
  width: number,
  measureText: (text: string) => number,
): number {
  const room = width - LEGEND_ITEM_MARGIN;
  const space = measureText(" ");
  let lines = 1;
  let used = LEGEND_ITEM_ICON;
  let lineHasText = false;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const w = measureText(word);
    const add = lineHasText ? space + w : w;
    // The swatch counts as content, so even a first word can drop below it.
    if (used + add > room) {
      lines += 1;
      used = w;
    } else {
      used += add;
    }
    lineHasText = true;
  }
  return lines;
}

/**
 * Height of recharts' default bottom legend: items flow left to right and
 * wrap when the next one does not fit the chart width, and an item wider than
 * the chart wraps inside itself onto several lines. `measureText` and
 * `lineHeight` must be the legend's own font: it inherits the chart box's.
 */
export function estimateLegendHeight(
  width: number,
  items: string[],
  measureText: (text: string) => number,
  lineHeight: number,
): number {
  let lines = 0;
  // Width taken on the current line; 0 when no line is open.
  let used = 0;
  for (const item of items) {
    const w = measureText(item) + LEGEND_ITEM_CHROME;
    if (w > width) {
      lines += wrappedItemLines(item, width, measureText);
      // The item fills its last line, so the next one starts a new line.
      used = 0;
      continue;
    }
    if (used === 0 || used + w > width) {
      lines += 1;
      used = 0;
    }
    used += w;
  }
  return Math.max(lines, 1) * lineHeight + 6;
}

export interface PieLayoutInput {
  /** Measured chart width in px, or null before the first measurement. */
  width: number | null;
  height: number;
  slices: PieSlice[];
  showLegend: boolean;
  /** Width in px of a label as drawn. */
  measureText: (text: string) => number;
  /** Label font size in px; the legend text uses the same font. */
  fontSize?: number;
  /** Legend line height in px. Defaults to 1.5 times `fontSize`. */
  lineHeight?: number;
}

export interface PieLayout {
  /** px when labels are drawn, a percentage of the plot area in legend mode. */
  outerRadius: number | string;
  showSliceLabels: boolean;
  /**
   * Chart height in px: the requested height, or taller in legend mode when
   * the legend would leave less than `MIN_LEGEND_MODE_RADIUS` for the pie.
   */
  height: number;
}

/**
 * The largest radius at which every slice label stays inside a
 * `width` x `plotHeight` box centred on the pie, or -1 when a label cannot fit
 * at any radius.
 */
export function maxLabelledRadius(
  width: number,
  plotHeight: number,
  slices: PieSlice[],
  measureText: (text: string) => number,
  fontSize = 14,
): number {
  const total = pieTotal(slices);
  const halfW = width / 2 - EDGE_GAP;
  // Vertically the plot already sits inside the chart margin.
  const halfH = plotHeight / 2 - fontSize * 0.7;
  let radius = Number.POSITIVE_INFINITY;
  let start = 0;
  for (const slice of slices) {
    const sweep = total !== 0 ? (sliceValue(slice.value) / total) * 360 : 0;
    const mid = ((start + sweep / 2) * Math.PI) / 180;
    start += sweep;
    const text = measureText(pieSliceLabel(slice, total));
    // The label runs away from the centre from x = cx + (r + offset) cos(mid).
    // A label straight above or below the centre still runs its full width to one side.
    if (text > halfW) return -1;
    const cos = Math.abs(Math.cos(mid));
    const sin = Math.abs(Math.sin(mid));
    if (cos > 1e-6) radius = Math.min(radius, (halfW - text) / cos - PIE_LABEL_OFFSET);
    if (sin > 1e-6) radius = Math.min(radius, halfH / sin - PIE_LABEL_OFFSET);
  }
  return Number.isFinite(radius) ? radius : -1;
}

export function computePieLayout({
  width,
  height,
  slices,
  showLegend,
  measureText,
  fontSize = 14,
  lineHeight = fontSize * 1.5,
}: PieLayoutInput): PieLayout {
  const defaultRadius = Math.min(height, 300) / 3;
  // Until the chart is measured nothing is known to fit, so start without
  // outside labels rather than risk a clipped first frame.
  if (width === null || width <= 0 || slices.length === 0) {
    return { outerRadius: LEGEND_MODE_RADIUS, showSliceLabels: false, height };
  }
  const legendHeight = showLegend
    ? estimateLegendHeight(
        width - 2 * CHART_MARGIN,
        slices.map((s) => s.name),
        measureText,
        lineHeight,
      )
    : 0;
  const plotHeight = height - 2 * CHART_MARGIN - legendHeight;
  const fit = maxLabelledRadius(width, plotHeight, slices, measureText, fontSize);
  if (fit >= defaultRadius) {
    return { outerRadius: defaultRadius, showSliceLabels: true, height };
  }
  if (fit >= defaultRadius * MIN_RADIUS_SHARE) {
    return { outerRadius: Math.floor(fit), showSliceLabels: true, height };
  }
  // Legend mode: the legend always shows, with "name: pct%" items.
  const total = pieTotal(slices);
  const shareLegendHeight = estimateLegendHeight(
    width - 2 * CHART_MARGIN,
    slices.map((s) => pieSliceLabel(s, total)),
    measureText,
    lineHeight,
  );
  const minPlot = Math.ceil((2 * MIN_LEGEND_MODE_RADIUS) / LEGEND_MODE_SHARE);
  const chartHeight = Math.max(height, Math.ceil(shareLegendHeight) + 2 * CHART_MARGIN + minPlot);
  return { outerRadius: LEGEND_MODE_RADIUS, showSliceLabels: false, height: chartHeight };
}

/**
 * The share text for one legend entry in legend mode. Recharts (2.x and 3.x)
 * sorts or reorders legend items, so the share is read from the entry's own
 * slice (`entry.payload`, whose `value` is the slice value), not by position.
 */
export function pieLegendShare(name: string, payload: unknown, total: number): string {
  const value = (payload as { value?: unknown } | null | undefined)?.value;
  return typeof value === "number" ? `${name}: ${piePercentLabel(value, total)}` : name;
}

/** Wide glyphs (CJK, emoji and the like) take about twice a Latin letter's width. */
const WIDE_GLYPH = /[\u{1100}-\u{10FFFF}]/u;

/**
 * A label width measurer: canvas text metrics with a 10% margin when a canvas
 * is available, otherwise a deliberately wide per-character estimate, so a
 * guess errs toward the legend.
 */
export function createTextMeasurer(fontSize: number, fontFamily: string) {
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = typeof document !== "undefined" ? document.createElement("canvas").getContext("2d") : null;
  } catch {
    ctx = null;
  }
  if (ctx) ctx.font = `${fontSize}px ${fontFamily || "sans-serif"}`;
  return (text: string): number => {
    if (ctx) {
      const w = ctx.measureText(text).width;
      if (Number.isFinite(w) && w > 0) return w * 1.1;
    }
    let units = 0;
    for (const ch of text) units += WIDE_GLYPH.test(ch) ? 2 : 1;
    return units * fontSize * 0.7;
  };
}
