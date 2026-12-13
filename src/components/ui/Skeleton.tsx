import React from "react";
import { cn } from "@/lib/utils";

/** A grey placeholder block that gently pulses while content loads. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-2xl bg-gray-200/80 motion-reduce:animate-none dark:bg-gray-800",
        className
      )}
    />
  );
}

// Fixed widths so the placeholders look like real titles and don't jump around.
const CHAT_WIDTHS = ["w-4/5", "w-3/5", "w-11/12", "w-2/3", "w-3/4", "w-1/2", "w-5/6"];

/** Sidebar placeholder: a section label and a list of chat titles. */
export function ChatListSkeleton() {
  return (
    <div role="status" aria-label="Loading chats" className="space-y-8 px-1">
      {[4, 3].map((rows, section) => (
        <div key={section} className="space-y-2">
          <Skeleton className="ml-2 h-3 w-16 rounded-full" />
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="flex h-9 items-center px-2">
              <Skeleton
                className={cn("h-3.5 rounded-full", CHAT_WIDTHS[(section * 4 + i) % CHAT_WIDTHS.length])}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Chat placeholder: alternating question bubbles and answer paragraphs. */
export function MessagesSkeleton() {
  return (
    <div role="status" aria-label="Loading messages" className="space-y-8 py-2">
      {[0, 1].map((turn) => (
        <div key={turn} className="space-y-6">
          <div className="flex justify-end">
            <Skeleton className={cn("h-11 rounded-3xl rounded-tr-md", turn ? "w-1/3" : "w-1/2")} />
          </div>
          <div className="flex gap-3">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2.5 pt-1">
              <Skeleton className="h-3.5 w-11/12 rounded-full" />
              <Skeleton className="h-3.5 w-full rounded-full" />
              <Skeleton className="h-3.5 w-4/5 rounded-full" />
              {turn === 0 && <Skeleton className="h-3.5 w-2/3 rounded-full" />}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
