"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Reveal `text` a few characters per frame, like a chatbot typing.
 *
 * The model sends text in uneven bursts; this smooths them into a steady
 * flow. When a lot of text is waiting, it types faster so it never falls far
 * behind. With `animate` off (old messages) the whole text shows at once.
 */
export function useSmoothReveal(text: string, animate: boolean) {
  const reducedMotion = usePrefersReducedMotion();
  const enabled = animate && !reducedMotion;

  const [count, setCount] = useState(() => (enabled ? 0 : text.length));
  const countRef = useRef(count);
  const textRef = useRef(text);

  useEffect(() => {
    textRef.current = text;
  }, [text]);

  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const tick = () => {
      const target = textRef.current.length;
      const current = countRef.current;
      if (current < target) {
        // At least 1 char per frame (~60/s); catch up faster on a backlog.
        const step = Math.max(1, Math.ceil((target - current) / 12));
        countRef.current = Math.min(target, current + step);
        setCount(countRef.current);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [enabled]);

  if (!enabled) return { shown: text, isRevealing: false };
  const shown = text.slice(0, count);
  return { shown, isRevealing: count < text.length };
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}
