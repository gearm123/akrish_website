"use client";
import { useRef } from "react";

/** Dragging by a handle, with a mouse or a finger. Rows carry data-sort={index}. */
export function useDrag(move: (from: number, to: number) => void) {
  const at = useRef<number | null>(null);
  return (index: number) => ({
    style: { touchAction: "none" as const },
    onPointerDown(event: React.PointerEvent<HTMLElement>) {
      event.preventDefault();
      at.current = index;
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: React.PointerEvent) {
      if (at.current === null) return;
      const over = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-sort]");
      const to = Number(over?.dataset.sort);
      if (!over || to === at.current) return;
      move(at.current, to);
      at.current = to;
    },
    onPointerUp: () => void (at.current = null),
    onPointerCancel: () => void (at.current = null),
  });
}

export const moved = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  if (to >= 0 && to < next.length) next.splice(to, 0, ...next.splice(from, 1));
  return next;
};
