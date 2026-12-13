"use client";

import React, { useEffect, useRef, useState } from "react";
import { CHAT_MODES, QUICK_ACTIONS, type ChatModeOption, type QuickAction } from "@/data/models";
import { SKILL_LABELS, describeModel, type ModelSkill } from "@/data/modelInfo";
import type { ApiModel, ChatMode } from "@/lib/api";
import { MAX_ATTACHMENTS, imageFiles, type Attachment } from "@/lib/images";
import {
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  CodeIcon,
  GlobeIcon,
  ImageIcon,
  NewsDocIcon,
  PaperclipIcon,
  ToolsSlidersSmallIcon,
} from "@/components/icons/Icons";
import { ModelProviderIcon } from "@/components/icons/ModelIcons";
import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
  dropdownStyles,
} from "@/components/ui/Dropdown";
import { cn } from "@/lib/utils";
import { ImageLightbox } from "./ImageLightbox";

function ModeIcon({ iconKey, className = "size-4" }: { iconKey: QuickAction["iconKey"]; className?: string }) {
  switch (iconKey) {
    case "web":
      return <GlobeIcon className={className} />;
    case "news":
      return <NewsDocIcon className={className} />;
    case "code":
      return <CodeIcon className={className} />;
    case "image":
      return <ImageIcon className={className} />;
  }
}

const SKILL_STYLES: Record<ModelSkill, string> = {
  vision: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  reasoning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  code: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  fast: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  tools: "bg-background-soft-100 text-text-100",
};

/** Badges shown in the model picker ("tools" is internal, so it's hidden). */
const SHOWN_SKILLS: ModelSkill[] = ["vision", "reasoning", "code", "fast"];

function SkillBadges({ skills }: { skills: ModelSkill[] }) {
  const shown = SHOWN_SKILLS.filter((s) => skills.includes(s));
  if (!shown.length) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {shown.map((s) => (
        <span key={s} className={cn("rounded-full px-1.5 py-px text-[11px] leading-4", SKILL_STYLES[s])}>
          {SKILL_LABELS[s]}
        </span>
      ))}
    </span>
  );
}

/** Everything the message box needs; owned by AiChatApp. */
export interface ComposerProps {
  inputValue: string;
  setInputValue: (value: string) => void;
  onSend: () => void;
  models: ApiModel[];
  selectedModel: string;
  onSelectModel: (model: string) => void;
  attachments: Attachment[];
  onAddFiles: (files: File[]) => void;
  onRemoveAttachment: (id: string) => void;
  mode: ChatMode;
  onModeChange: (mode: ChatMode) => void;
  /** A reply is being written: sending is paused. */
  isBusy?: boolean;
}

export function ChatInputBox({
  inputValue,
  setInputValue,
  onSend,
  models,
  selectedModel,
  onSelectModel,
  attachments,
  onAddFiles,
  onRemoveAttachment,
  mode,
  onModeChange,
  isBusy = false,
  variant = "centered",
}: ComposerProps & { variant?: "centered" | "bottom" }) {
  const [isFocused, setIsFocused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<Attachment | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      const nextHeight = Math.max(70, Math.min(el.scrollHeight, 250));
      el.style.height = `${nextHeight}px`;
      el.style.overflowY = "scroll";
    }
  }, [inputValue]);

  const current = models.find((m) => m.id === selectedModel);
  const currentInfo = selectedModel ? describeModel(selectedModel, current?.capabilities) : null;
  const currentMode: ChatModeOption | undefined = CHAT_MODES.find((m) => m.mode === mode);
  const visionModel = models.find((m) => m.capabilities.includes("vision"));
  const needsVisionSwitch =
    attachments.length > 0 && !!current && !current.capabilities.includes("vision");
  const canSend = (!!inputValue.trim() || attachments.length > 0) && !isBusy;
  const roomForImages = attachments.length < MAX_ATTACHMENTS;

  const send = () => {
    if (canSend) onSend();
  };

  const pickImages = () => fileInputRef.current?.click();

  const runQuickAction = (action: QuickAction["action"]) => {
    if ("pickImage" in action) pickImages();
    else onModeChange(action.mode);
    textareaRef.current?.focus();
  };

  const containerClass =
    variant === "centered" ? "relative z-50 mx-auto w-full max-w-200" : "mx-auto max-w-200";

  return (
    <div className={containerClass}>
      <div className="relative group transition-all duration-300">
        <div
          className={cn(
            "relative flex flex-col bg-background-50 rounded-3xl shadow-[0px_20px_32px_0px_rgba(17,24,39,0.04)] border transition-[border-color] duration-300 min-h-[120px]",
            isDragging
              ? "border-primary-500 border-dashed"
              : isFocused
                ? "border-primary-500/40"
                : "border-base-100"
          )}
          onDragOver={(e) => {
            if (!Array.from(e.dataTransfer.types).includes("Files")) return;
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsDragging(false);
          }}
          onDrop={(e) => {
            const files = imageFiles(e.dataTransfer.files);
            setIsDragging(false);
            if (!files.length) return;
            e.preventDefault();
            onAddFiles(files);
          }}
        >
          {isDragging && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-3xl bg-primary-500/5 text-sm font-medium text-primary-500">
              Drop images to attach
            </div>
          )}

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 px-4 pt-4">
              {attachments.map((a) => (
                <div key={a.id} className="group/thumb relative">
                  <button
                    type="button"
                    onClick={() => setPreview(a)}
                    className="block size-16 cursor-zoom-in overflow-hidden rounded-xl border border-base-100 bg-background-soft-100"
                    aria-label={`Preview ${a.name}`}
                    title={a.name}
                  >
                    <img src={a.dataUrl} alt={a.name} className="size-full object-cover" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveAttachment(a.id)}
                    aria-label={`Remove ${a.name}`}
                    className="absolute -top-1.5 -right-1.5 flex size-5 cursor-pointer items-center justify-center rounded-full bg-gray-800 text-white shadow hover:bg-gray-900"
                  >
                    <CloseIcon className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <textarea
            ref={textareaRef}
            rows={1}
            className="text-title-50 pl-5 pr-2 pt-5 pb-3 text-base! placeholder:text-base placeholder:text-gray-400 font-normal block w-full resize-none border-0 bg-transparent focus:ring-0 outline-none sm:text-lg sm:leading-6 custom-scrollbar"
            placeholder={
              currentMode?.placeholder ??
              (attachments.length ? "Ask about your image…" : "Ask me anything...")
            }
            value={inputValue}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onChange={(e) => setInputValue(e.target.value)}
            onPaste={(e) => {
              const files = imageFiles(e.clipboardData.items);
              if (files.length) {
                e.preventDefault();
                onAddFiles(files);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
          />

          {needsVisionSwitch && (
            <p className="px-5 pb-2 text-xs text-text-100">
              {visionModel
                ? `${currentInfo?.label ?? selectedModel} can't read images, so ${describeModel(visionModel.id).label} will answer this message.`
                : "None of your models can read images. Install one with: ollama pull gemma3:4b"}
            </p>
          )}

          <div className="flex items-center justify-between px-3 pb-3 pt-0">
            <div className="flex items-center">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={(e) => {
                  onAddFiles(imageFiles(e.target.files));
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                aria-label="Attach images"
                title={roomForImages ? "Attach images" : `Up to ${MAX_ATTACHMENTS} images`}
                disabled={!roomForImages}
                className={cn(dropdownStyles.buttonIcon, "shrink-0 disabled:opacity-40")}
                onClick={pickImages}
              >
                <PaperclipIcon />
              </button>

              <div className="flex">
                {currentMode ? (
                  <div className="bg-primary-500/10 shrink-0 text-primary-500 h-9 rounded-full inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-2 text-sm font-medium">
                    <button
                      type="button"
                      onClick={() => onModeChange("chat")}
                      aria-label={`Turn off ${currentMode.label}`}
                      className="bg-primary-500/20 hover:bg-primary-500/10 text-primary-500 size-4 flex items-center justify-center rounded-full transition-colors cursor-pointer"
                    >
                      <CloseIcon className="size-4" />
                    </button>
                    <ModeIcon iconKey={currentMode.iconKey} />
                    <span className="hidden md:inline">{currentMode.label}</span>
                  </div>
                ) : (
                  <Dropdown>
                    <DropdownTrigger className="text-title-50 flex items-center justify-center md:gap-2 font-medium hover:bg-background-soft-100 rounded-full w-9 h-9 p-0 md:w-auto md:h-auto md:px-3 md:py-1.5 transition-colors outline-none cursor-pointer">
                      <ToolsSlidersSmallIcon className="shrink-0" />
                      <span className="hidden md:inline">Tools</span>
                    </DropdownTrigger>
                    <DropdownContent placement="bottom start" className={cn(dropdownStyles.dropdown, "w-72 shadow-md")}>
                      {CHAT_MODES.map((option) => (
                        <DropdownItem
                          key={option.mode}
                          textValue={option.label}
                          onAction={() => {
                            onModeChange(option.mode);
                            // The menu hands focus back to its button as it closes; take it after.
                            setTimeout(() => textareaRef.current?.focus(), 50);
                          }}
                          className="items-start! gap-3 px-2.5! py-2!"
                        >
                          <span className="mt-0.5 text-text-100">
                            <ModeIcon iconKey={option.iconKey} />
                          </span>
                          <span className="flex flex-col">
                            <span className="text-sm font-medium text-title-50">{option.label}</span>
                            <span className="text-xs text-text-100">{option.hint}</span>
                          </span>
                        </DropdownItem>
                      ))}
                    </DropdownContent>
                  </Dropdown>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              <div className="shrink-0">
                <Dropdown>
                  <DropdownTrigger
                    aria-label={`Model: ${currentInfo?.label ?? "none"}`}
                    className="group underline-none hover:bg-background-soft-100 text-title-50 data-pressed:bg-background-soft-100 inline-flex cursor-pointer items-center justify-center md:gap-2 rounded-full w-9 h-9 p-0 md:w-auto md:h-auto md:px-3 md:py-2 text-sm font-medium transition-colors outline-none shrink-0"
                  >
                    <ModelProviderIcon provider="ollama" />
                    <span className="hidden md:inline">{currentInfo?.label ?? "No model"}</span>
                    <ChevronDownIcon className="hidden md:block size-4 sm:size-5 transition-transform duration-200 group-data-open:rotate-180" />
                  </DropdownTrigger>
                  <DropdownContent placement="top end" className={cn(dropdownStyles.dropdown, "w-80 shadow-md max-h-[60vh] overflow-y-auto")}>
                    {models.length === 0 && (
                      <p className="text-text-200 px-3 py-2 text-sm">No Ollama models found.</p>
                    )}
                    {models.map((model) => {
                      const info = describeModel(model.id, model.capabilities);
                      const selected = selectedModel === model.id;
                      return (
                        <DropdownItem
                          key={model.id}
                          textValue={info.label}
                          onAction={() => onSelectModel(model.id)}
                          className={cn("items-start! gap-3 px-2.5! py-2!", selected && "bg-background-soft-100")}
                        >
                          <span className="mt-0.5">
                            <ModelProviderIcon provider="ollama" />
                          </span>
                          <span className="flex min-w-0 flex-1 flex-col gap-1">
                            <span className="flex items-baseline gap-1.5">
                              <span className="text-sm font-medium text-title-50">{info.label}</span>
                              <span className="truncate text-xs text-text-200">
                                {[info.maker, model.parameter_size].filter(Boolean).join(" · ")}
                              </span>
                            </span>
                            <span className="text-xs leading-4 text-text-100">{info.purpose}</span>
                            <SkillBadges skills={info.skills} />
                          </span>
                          {selected && <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary-500" />}
                        </DropdownItem>
                      );
                    })}
                  </DropdownContent>
                </Dropdown>
              </div>

              <button
                type="button"
                aria-label="Send message"
                onClick={send}
                disabled={!canSend}
                className={cn(
                  "text-white-100 shrink-0 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors",
                  canSend
                    ? "bg-gray-800 hover:bg-foreground-soft-500"
                    : "bg-gray-300 cursor-not-allowed opacity-50"
                )}
              >
                <ArrowUpIcon className="size-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {variant === "centered" && (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {QUICK_ACTIONS.map((action) => (
            <button
              type="button"
              key={action.id}
              onClick={() => runQuickAction(action.action)}
              className="border-base-100 hover:bg-background-soft-100 text-text-200 flex items-center gap-2 rounded-full border bg-transparent px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer"
            >
              <ModeIcon iconKey={action.iconKey} className="text-text-100 size-5" />
              {action.label}
            </button>
          ))}
        </div>
      )}

      {preview && (
        <ImageLightbox src={preview.dataUrl} alt={preview.name} onClose={() => setPreview(null)} />
      )}
    </div>
  );
}
