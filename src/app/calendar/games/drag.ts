"use client";

import { useRef, type PointerEvent as ReactPointerEvent, type MouseEvent as ReactMouseEvent } from "react";

const THRESHOLD = 6;

/**
 * Pointer dragging for mouse, pen, and touch, alongside ordinary clicks.
 * A press that does not move is left to the element's own onClick (which is
 * also what the keyboard uses); a press that moves drags the element and
 * calls `onDrop` with the element found under the release point.
 */
export function useDrag<Id>(onDrop: (id: Id, target: Element | null, x: number, y: number) => void) {
  const dragged = useRef(false);

  function bind(id: Id) {
    return {
      onPointerDown(e: ReactPointerEvent<HTMLElement>) {
        if (e.button !== 0) return;
        const el = e.currentTarget;
        const startX = e.clientX;
        const startY = e.clientY;
        const pointerId = e.pointerId;
        let moving = false;
        dragged.current = false;

        const move = (ev: PointerEvent) => {
          if (ev.pointerId !== pointerId) return;
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          if (!moving && Math.hypot(dx, dy) < THRESHOLD) return;
          if (!moving) {
            moving = true;
            el.setPointerCapture?.(pointerId);
            el.dataset.dragging = "";
          }
          el.style.translate = `${dx}px ${dy}px`;
        };
        const end = (ev: PointerEvent) => {
          if (ev.pointerId !== pointerId) return;
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", end);
          window.removeEventListener("pointercancel", end);
          if (!moving) return;
          dragged.current = true;
          // Look underneath the dragged element itself.
          el.style.visibility = "hidden";
          const target = ev.type === "pointerup" ? document.elementFromPoint(ev.clientX, ev.clientY) : null;
          el.style.visibility = "";
          el.style.translate = "";
          delete el.dataset.dragging;
          if (target) onDrop(id, target, ev.clientX, ev.clientY);
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", end);
        window.addEventListener("pointercancel", end);
      },
      /** Swallow the click that follows a drag. */
      onClickCapture(e: ReactMouseEvent) {
        if (!dragged.current) return;
        dragged.current = false;
        e.preventDefault();
        e.stopPropagation();
      },
    };
  }

  return bind;
}
