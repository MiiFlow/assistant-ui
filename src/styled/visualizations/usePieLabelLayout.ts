import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  computePieLayout,
  createTextMeasurer,
  pieLegendShare,
  pieSliceLabel,
  pieTotal,
  type PieLayout,
  type PieSlice,
} from "./pie-label-layout";

/** A 0.875rem label at the default 16 px root, used until the chart is measured. */
const DEFAULT_LABEL_FONT_SIZE = 14;

export interface PieLabelLayoutOptions {
  /** False for non-pie charts: nothing is measured and `layout` is null. */
  enabled: boolean;
  /** The chart height the config asked for. */
  height: number;
  slices: PieSlice[];
  /** Whether the config shows the legend. */
  showLegend: boolean;
  /**
   * Label font size in rem when the renderer sets one on the chart (the web
   * app sets 0.875rem on `.recharts-wrapper`). Omitted: the chart box's own
   * computed font size, which recharts' text inherits.
   */
  labelFontSizeRem?: number;
}

export interface PieLabelLayoutResult {
  /** Attach to the element that wraps `ResponsiveContainer`. */
  boxRef: React.RefObject<HTMLDivElement | null>;
  /** Pass to `ResponsiveContainer`'s `onResize`. */
  onResize: ((width: number) => void) | undefined;
  /** Null for non-pie charts. */
  layout: PieLayout | null;
  /** Whether outside slice labels are drawn. */
  showSliceLabels: boolean;
  /** Whether the legend renders: on in legend mode even when the config turned it off. */
  showPieLegend: boolean;
  /** Label text for the slice at `index` (recharts passes `index` to the label callback). */
  sliceLabel: (index: number | undefined) => string;
  /**
   * Legend text for an entry in legend mode, from recharts' legend `value`
   * (the slice name) and `entry.payload` (the slice).
   */
  legendShare: (name: string, payload: unknown) => string;
}

interface PieBox {
  width: number;
  font: string;
  fontSize: number;
  lineHeight: number;
}

/** CSS `line-height: normal` is about 1.2; the legend estimate never goes below 1.5. */
const MIN_LINE_HEIGHT_RATIO = 1.5;

/**
 * Measures a pie chart's box and returns the label layout for it
 * (V4-BUG-011). Shared by the web app's chart and this package's chart so the
 * Chrome extension side panel and every package embed get the same fit.
 */
export function usePieLabelLayout({
  enabled,
  height,
  slices,
  showLegend,
  labelFontSizeRem,
}: PieLabelLayoutOptions): PieLabelLayoutResult {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [pieBox, setPieBox] = useState<PieBox | null>(null);
  const measureText = useMemo(
    () => createTextMeasurer(pieBox?.fontSize ?? DEFAULT_LABEL_FONT_SIZE, pieBox?.font ?? ""),
    [pieBox?.fontSize, pieBox?.font],
  );
  const measure = useCallback(
    (width?: number) => {
      const box = boxRef.current;
      if (!box || typeof window === "undefined") return;
      const w = width ?? box.getBoundingClientRect().width;
      if (!(w > 0)) return;
      const style = window.getComputedStyle(box);
      let fontSize: number;
      if (labelFontSizeRem !== undefined) {
        // Follows the user's root font size.
        const root = parseFloat(window.getComputedStyle(document.documentElement).fontSize);
        fontSize = root > 0 ? root * labelFontSizeRem : DEFAULT_LABEL_FONT_SIZE;
      } else {
        const own = parseFloat(style.fontSize);
        fontSize = own > 0 ? own : DEFAULT_LABEL_FONT_SIZE;
      }
      // The legend inherits the box's line height. A unitless line height
      // inherits as a ratio, so carry the ratio over to the label font size.
      const ownSize = parseFloat(style.fontSize);
      const ownLine = parseFloat(style.lineHeight);
      const ratio = ownSize > 0 && ownLine > 0 ? ownLine / ownSize : 0;
      const lineHeight = Math.max(ratio, MIN_LINE_HEIGHT_RATIO) * fontSize;
      const next: PieBox = { width: w, font: style.fontFamily, fontSize, lineHeight };
      setPieBox((prev) =>
        prev &&
        prev.width === next.width &&
        prev.font === next.font &&
        prev.fontSize === next.fontSize &&
        prev.lineHeight === next.lineHeight
          ? prev
          : next,
      );
    },
    [labelFontSizeRem],
  );
  // Measure before the first paint so a pie that has room never flashes the
  // legend layout; ResponsiveContainer's onResize keeps it current afterwards.
  useLayoutEffect(() => {
    if (enabled) measure();
  }, [enabled, measure]);

  const layout = enabled
    ? computePieLayout({
        width: pieBox?.width ?? null,
        height,
        slices,
        showLegend,
        measureText,
        fontSize: pieBox?.fontSize,
        lineHeight: pieBox?.lineHeight,
      })
    : null;
  const total = pieTotal(slices);
  const showSliceLabels = layout?.showSliceLabels ?? false;
  return {
    boxRef,
    onResize: enabled ? (w: number) => measure(w) : undefined,
    layout,
    showSliceLabels,
    // Without outside labels the legend carries each slice's share.
    showPieLegend: showLegend || !showSliceLabels,
    sliceLabel: (index) => {
      const slice = slices[index ?? -1];
      return slice ? pieSliceLabel(slice, total) : "";
    },
    legendShare: (name, payload) => pieLegendShare(name, payload, total),
  };
}
