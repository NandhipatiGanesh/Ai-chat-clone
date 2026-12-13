"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Height (px) a long message is cut to: about 8 lines of text. */
const COLLAPSED_HEIGHT = 208;

/**
 * Shows long content cut short with a fade and a "Show more" button;
 * "Show less" folds it back. Short content is shown as it is.
 */
export function CollapsibleText({ children }: { children: React.ReactNode }) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [isLong, setIsLong] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // Measure the full height, and again whenever the width changes (rewrapping).
  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const measure = () => setIsLong(el.scrollHeight > COLLAPSED_HEIGHT + 40);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const collapsed = isLong && !expanded;

  return (
    <div>
      <div
        ref={innerRef}
        style={collapsed ? { maxHeight: COLLAPSED_HEIGHT } : undefined}
        className={cn(
          collapsed &&
            "overflow-hidden [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
        )}
      >
        {children}
      </div>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="text-text-100 hover:text-title-50 mt-2 inline-flex cursor-pointer items-center gap-1 rounded-full text-sm font-medium transition-colors"
        >
          {expanded ? "Show less" : "Show more"}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={cn("size-4 transition-transform", expanded && "rotate-180")}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      )}
    </div>
  );
}
