"use client";

import { useEffect } from "react";

export function StepGestures({ index, rtl, stepId = "funnel-step" }: { index: number; rtl: boolean; stepId?: string }) {
  useEffect(() => {
    const step = document.getElementById(stepId);
    const content = step?.querySelector("[data-step-content]");
    if (!step || !content) return;
    let start: { x: number; y: number; id: number } | undefined;
    const navigate = (next: boolean) => step.querySelector<HTMLElement>(next ? "[data-step-next]" : "[data-step-back]")?.click();
    function interactive(target: EventTarget | null) {
      return target instanceof Element && !!target.closest("audio, video, a, button, input, textarea, select, [contenteditable]");
    }
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.shiftKey || event.metaKey || event.ctrlKey || interactive(event.target)) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const next = (event.key === "ArrowRight") !== rtl;
        if (step?.querySelector(next ? "[data-step-next]" : "[data-step-back]")) { event.preventDefault(); navigate(next); }
      }
    }
    function down(event: Event) {
      const pointer = event as PointerEvent;
      if (!pointer.isPrimary || pointer.button !== 0 || interactive(pointer.target)) return;
      start = { x: pointer.clientX, y: pointer.clientY, id: pointer.pointerId };
    }
    function up(event: PointerEvent) {
      if (!start || start.id !== event.pointerId) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      start = undefined;
      if (window.getSelection()?.toString()) return;
      if (Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy) * 1.6) navigate((dx < 0) !== rtl);
    }
    function cancel() { start = undefined; }
    document.addEventListener("keydown", key);
    content.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => {
      document.removeEventListener("keydown", key);
      content.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [index, rtl, stepId]);
  return null;
}
