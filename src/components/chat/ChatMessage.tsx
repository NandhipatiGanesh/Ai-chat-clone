"use client";

import React, { useState } from "react";
import { type ChatMessageItem } from "@/data/chats";
import { CHAT_MODES } from "@/data/models";
import { describeModel } from "@/data/modelInfo";
import type { ApiImage, ApiSource } from "@/lib/api";
import {
  CheckIcon,
  CopyIcon,
  EditPencilIcon,
  MoreVerticalIcon,
  RegenerateIcon,
  ShareNodesIcon,
  ThumbsUpIcon,
  TrashIcon,
} from "@/components/icons/Icons";
import { BRAND_NAME, FallenMark } from "@/components/brand/FallenLogo";
import { Button } from "@/components/ui/Button";
import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
  dropdownStyles,
} from "@/components/ui/Dropdown";
import { TooltipButton } from "@/components/ui/TooltipButton";
import { cn } from "@/lib/utils";
import { ImageLightbox } from "./ImageLightbox";
import { CollapsibleText } from "./CollapsibleText";
import { MarkdownMessage } from "./MarkdownMessage";
import { useSmoothReveal } from "./useSmoothReveal";

/** The assistant's display name. */
export const AI_NAME = BRAND_NAME;

function AiLabel({ model, active }: { model?: string; active?: boolean }) {
  return (
    <div className="flex items-center gap-2" title={model ? `Model: ${model}` : undefined}>
      <span className={cn("inline-flex", active && "fallen-orb")}>
        <FallenMark />
      </span>
      <span className="text-title-50 text-sm font-medium">{AI_NAME}</span>
      {model && (
        <span className="text-text-200 text-xs">· {describeModel(model).label}</span>
      )}
    </div>
  );
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** Numbered links to the web pages a reply used. */
function SourceList({ sources, compact = false }: { sources: ApiSource[]; compact?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5" aria-label="Sources">
      {sources.map((s, i) => (
        <a
          key={s.url}
          href={s.url}
          target="_blank"
          rel="noopener noreferrer"
          title={s.title}
          className={cn(
            "border-base-100 hover:bg-background-soft-100 text-text-200 inline-flex max-w-56 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors",
            compact && "fallen-fade-in"
          )}
        >
          <span className="bg-primary-500/10 text-primary-500 flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-medium">
            {i + 1}
          </span>
          <span className="truncate">{compact ? hostOf(s.url) : s.title}</span>
        </a>
      ))}
    </div>
  );
}

/** Images in a user message; click one to see it full size. */
function MessageImages({ images }: { images: ApiImage[] }) {
  const [open, setOpen] = useState<ApiImage | null>(null);
  return (
    <>
      <div className="mb-2 flex flex-wrap justify-end gap-2">
        {images.map((img, i) => (
          <button
            key={img.id}
            type="button"
            onClick={() => setOpen(img)}
            className={cn(
              "border-base-100 bg-background-soft-100 block cursor-zoom-in overflow-hidden rounded-2xl border",
              images.length === 1 ? "max-h-72 max-w-xs" : "size-28 sm:size-32"
            )}
            aria-label={`Open image ${i + 1}`}
          >
            <img
              src={img.url}
              alt={`Attached image ${i + 1}`}
              loading="lazy"
              className={cn(images.length === 1 ? "max-h-72 w-auto object-contain" : "size-full object-cover")}
            />
          </button>
        ))}
      </div>
      {open && <ImageLightbox src={open.url} alt="Attached image" onClose={() => setOpen(null)} />}
    </>
  );
}

/** Shown while Fallen is waiting for the first words of a reply. */
function ThinkingIndicator({
  model,
  status,
  sources,
}: {
  model?: string;
  status?: string;
  sources?: ApiSource[];
}) {
  return (
    <div className="flex flex-col space-y-4" role="status" aria-live="polite">
      <AiLabel model={model} active />
      <div className="max-w-xl space-y-2.5">
        <span className="fallen-shimmer-text block text-sm">{status ?? "Thinking…"}</span>
        {!!sources?.length && <SourceList sources={sources} compact />}
        <div className="fallen-skeleton h-3 w-full" />
        <div className="fallen-skeleton h-3 w-11/12 [animation-delay:150ms]" />
        <div className="fallen-skeleton h-3 w-3/5 [animation-delay:300ms]" />
      </div>
    </div>
  );
}

/** AI reply text; new replies type themselves out. */
function RevealText({
  text,
  animate,
  streaming,
  sources,
  onRevealChange,
}: {
  text: string;
  animate: boolean;
  streaming: boolean;
  sources?: ApiSource[];
  onRevealChange: (busy: boolean) => void;
}) {
  const { shown, isRevealing } = useSmoothReveal(text, animate);
  const busy = streaming || isRevealing;
  React.useEffect(() => {
    onRevealChange(busy);
  }, [busy, onRevealChange]);

  return (
    <div className="mb-3">
      <MarkdownMessage text={shown} isTyping={busy} sources={sources} />
    </div>
  );
}

interface ChatMessageProps {
  message: ChatMessageItem;
  onEdit?: (id: number, content: string) => void;
  onDelete?: (id: number) => void;
  onRegenerate?: () => void;
}

export function ChatMessage({
  message,
  onEdit,
  onDelete,
  onRegenerate,
}: ChatMessageProps) {
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.content);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  // True while a new reply is still typing; hides the action buttons.
  const [isTyping, setIsTyping] = useState(!!message.animate);

  const handleCopy = async (id: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error("Failed to copy text:", error);
    }
  };

  const modeLabel = message.mode ? CHAT_MODES.find((m) => m.mode === message.mode)?.label : undefined;

  if (message.type === "thinking") {
    return (
      <ThinkingIndicator model={message.model} status={message.status} sources={message.sources} />
    );
  }

  if (message.type === "user") {
    return (
      <div className="flex justify-end">
        <div className="w-full max-w-fit">
          {isEditing ? (
            <div className="flex flex-col gap-2">
              <div className="bg-background-soft-100 rounded-3xl rounded-tr-md p-2">
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="bg-transparent w-full text-title-50 ring-0 focus:ring-0 text-base focus:outline-none border-0 focus:border-0 outline-none p-3 resize-none min-h-[100px]"
                />
              </div>
              <div className="flex justify-end gap-2 pr-1">
                <Button
                  appearance="outline"
                  className="h-8 text-sm"
                  onClick={() => {
                    setIsEditing(false);
                    setEditText(message.content);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  className="h-8 bg-gray-800 hover:bg-gray-900 text-sm"
                  onClick={() => {
                    onEdit?.(message.id, editText);
                    setIsEditing(false);
                  }}
                >
                  Save
                </Button>
              </div>
            </div>
          ) : (
            <>
              {modeLabel && (
                <div className="mb-1.5 flex justify-end">
                  <span className="bg-primary-500/10 text-primary-500 rounded-full px-2.5 py-0.5 text-xs font-medium">
                    {modeLabel}
                  </span>
                </div>
              )}
              {!!message.images?.length && <MessageImages images={message.images} />}
              {message.content && (
                <div className="bg-background-soft-100 rounded-3xl rounded-tr-md px-5 py-4">
                  <CollapsibleText>
                    {message.content.includes("```") ? (
                      <div className="text-title-50 min-w-0 text-base">
                        <MarkdownMessage text={message.content} />
                      </div>
                    ) : (
                      <p className="text-title-50 text-base whitespace-pre-wrap wrap-break-word">
                        {message.content}
                      </p>
                    )}
                  </CollapsibleText>
                </div>
              )}
              <div className="mt-2.5 flex justify-end gap-1.5">
                {message.actions.includes("copy") && (
                  <TooltipButton
                    onClick={() => handleCopy(message.id, message.content)}
                    label={copiedId === message.id ? "Copied!" : "Copy"}
                    icon={
                      copiedId === message.id ? (
                        <CheckIcon className="text-success-500 size-4.5" />
                      ) : (
                        <CopyIcon className="text-text-100 size-4.5" />
                      )
                    }
                  />
                )}
                {message.actions.includes("edit") && (
                  <TooltipButton
                    onClick={() => setIsEditing(true)}
                    label="Edit"
                    icon={<EditPencilIcon className="text-text-100 size-4" />}
                  />
                )}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-4">
      <AiLabel model={message.model} active={isTyping} />

      <div>
        <RevealText
          text={message.content}
          animate={!!message.animate}
          streaming={!!message.streaming}
          sources={message.sources}
          onRevealChange={setIsTyping}
        />
        {!!message.sources?.length && (
          <div className="mb-3">
            <SourceList sources={message.sources} />
          </div>
        )}

        <div
          className={cn(
            "flex items-center gap-1.5 transition-opacity duration-300",
            isTyping && "pointer-events-none opacity-0"
          )}
        >
          {message.actions.includes("copy") && (
            <TooltipButton
              onClick={() => handleCopy(message.id, message.content)}
              label={copiedId === message.id ? "Copied!" : "Copy"}
              icon={
                copiedId === message.id ? (
                  <CheckIcon className="text-success-500 size-4.5" />
                ) : (
                  <CopyIcon className="text-text-100 size-4.5" />
                )
              }
            />
          )}

          {message.actions.includes("regenerate") && (
            <TooltipButton
              onClick={onRegenerate}
              label="Regenerate"
              icon={<RegenerateIcon className="text-text-100 size-5" />}
            />
          )}

          {(message.actions.includes("thumbs_up") ||
            message.actions.includes("thumbs_down")) && (
            <div className="flex">
              {message.actions.includes("thumbs_up") && (
                <div className="group relative">
                  <button
                    type="button"
                    aria-label="Good response"
                    onClick={() =>
                      setFeedback((prev) => (prev === "up" ? null : "up"))
                    }
                    className={cn(
                      "hover:bg-background-soft-100 cursor-pointer rounded-full size-8 flex items-center justify-center transition-colors",
                      feedback === "up" ? "text-primary-500" : "text-text-100"
                    )}
                  >
                    <ThumbsUpIcon className="size-4.5" />
                  </button>
                  <div className="absolute bottom-full left-1/2 mb-2 h-9 flex items-center justify-center -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-900 px-3 text-sm font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 ring-1 ring-white/10 pointer-events-none z-50">
                    Good response
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-x-4 border-t-4 border-x-transparent border-t-gray-900" />
                  </div>
                </div>
              )}
              {message.actions.includes("thumbs_down") && (
                <div className="group relative">
                  <button
                    type="button"
                    aria-label="Bad response"
                    onClick={() =>
                      setFeedback((prev) => (prev === "down" ? null : "down"))
                    }
                    className={cn(
                      "hover:bg-background-soft-100 cursor-pointer rounded-full size-8 flex items-center justify-center transition-colors",
                      feedback === "down" ? "text-error-500" : "text-text-100"
                    )}
                  >
                    <ThumbsUpIcon className="size-4.5 rotate-180" />
                  </button>
                  <div className="absolute bottom-full left-1/2 mb-2 h-9 flex items-center justify-center -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-900 px-3 text-sm font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 ring-1 ring-white/10 pointer-events-none z-50">
                    Bad response
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-x-4 border-t-4 border-x-transparent border-t-gray-900" />
                  </div>
                </div>
              )}
            </div>
          )}

          {message.actions.includes("more") && (
            <Dropdown>
              <div className="group relative">
                <DropdownTrigger
                  aria-label="More options"
                  className="hover:bg-background-soft-100 text-text-100 data-pressed:bg-background-soft-100 flex h-8 w-8 cursor-pointer items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium transition-colors outline-none"
                >
                  <MoreVerticalIcon className="size-5" />
                </DropdownTrigger>
                <div className="absolute bottom-full left-1/2 mb-2 h-9 flex items-center justify-center -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-900 px-3 text-sm font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 ring-1 ring-white/10 pointer-events-none z-50">
                  More
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-x-4 border-t-4 border-x-transparent border-t-gray-900" />
                </div>
              </div>
              <DropdownContent
                placement="bottom end"
                className={cn(
                  dropdownStyles.dropdown,
                  "w-40 overflow-visible shadow-md"
                )}
              >
                <DropdownItem
                  onAction={() => handleCopy(message.id, message.content)}
                  className={dropdownStyles.dropdownItem}
                >
                  <ShareNodesIcon className="size-4.5" />
                  <span>Share</span>
                </DropdownItem>
                <DropdownItem
                  onAction={() => onDelete?.(message.id)}
                  className={dropdownStyles.dropdownItem}
                >
                  <TrashIcon className="size-4.5" />
                  <span>Delete</span>
                </DropdownItem>
              </DropdownContent>
            </Dropdown>
          )}
        </div>
      </div>
    </div>
  );
}
