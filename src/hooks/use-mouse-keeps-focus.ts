import { useMemo, useRef, type MouseEvent, type PointerEvent } from "react";

/**
 * For a button that goes away when pressed: a mouse press does not move focus
 * to it, so the caret stays where the reader left it instead of falling to the
 * page. Touch is left alone, where holding on to focus would keep the phone's
 * keyboard open.
 */
export function useMouseKeepsFocus() {
  const pointer = useRef("");
  return useMemo(
    () => ({
      onPointerDown: (event: PointerEvent) => {
        pointer.current = event.pointerType;
      },
      onMouseDown: (event: MouseEvent) => {
        if (pointer.current === "mouse") event.preventDefault();
      },
    }),
    [],
  );
}
