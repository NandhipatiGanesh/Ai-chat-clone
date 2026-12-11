"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  CHAT_TOOLS,
  QUICK_ACTIONS,
  type ChatToolOption,
  type QuickActionOption,
} from "@/data/models";
import type { ApiModel } from "@/lib/api";
import {
  ArrowUpIcon,
  ChevronDownIcon,
  CloseIcon,
  CodeIcon,
  GlobeIcon,
  ImageIcon,
  NewsDocIcon,
  NewspaperIcon,
  PaperclipIcon,
  PlayIcon,
  SearchIcon,
  ToolsSlidersSmallIcon,
} from "@/components/icons/Icons";
import {
  GraduationCapIcon,
  ModelProviderIcon,
} from "@/components/icons/ModelIcons";
import {
  Dropdown,
  DropdownContent,
  DropdownOptionItem,
  DropdownTrigger,
  dropdownStyles,
} from "@/components/ui/Dropdown";
import { cn } from "@/lib/utils";

function renderToolIcon(iconKey: ChatToolOption["iconKey"]) {
  switch (iconKey) {
    case "search":
      return <GlobeIcon className="size-4" />;
    case "academic":
      return <GraduationCapIcon />;
    case "news":
      return <NewsDocIcon className="size-4" />;
    case "dev":
      return <CodeIcon className="size-4" />;
  }
}

function renderQuickActionIcon(iconKey: QuickActionOption["iconKey"]) {
  switch (iconKey) {
    case "deep-search":
      return <SearchIcon className="text-text-100 size-5" />;
    case "create-images":
      return <ImageIcon className="text-text-100 size-5" />;
    case "latest-news":
      return <NewspaperIcon className="text-text-100 size-5" />;
    case "generate-video":
      return <PlayIcon className="text-text-100 size-5" />;
  }
}

interface ChatInputBoxProps {
  inputValue: string;
  setInputValue: (value: string) => void;
  onSend: (overrideText?: string) => void;
  variant?: "centered" | "bottom";
  models: ApiModel[];
  selectedModel: string;
  onSelectModel: (model: string) => void;
}

export function ChatInputBox({
  inputValue,
  setInputValue,
  onSend,
  variant = "centered",
  models,
  selectedModel,
  onSelectModel,
}: ChatInputBoxProps) {
  const [selectedTool, setSelectedTool] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputId = useId();

  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      const nextHeight = Math.max(70, Math.min(el.scrollHeight, 250));
      el.style.height = `${nextHeight}px`;
      el.style.overflowY = "scroll";
    }
  }, [inputValue]);

  const currentModelLabel = selectedModel || "No model";
  const currentTool = CHAT_TOOLS.find((t) => t.value === selectedTool);

  const containerClass =
    variant === "centered"
      ? "relative z-50 mx-auto w-full max-w-200"
      : "mx-auto max-w-200";

  return (
    <div className={containerClass}>
      <div className="relative group transition-all duration-300">
        <div
          className={cn(
            "relative flex flex-col bg-background-50 rounded-3xl shadow-[0px_20px_32px_0px_rgba(17,24,39,0.04)] border transition-[border-color] duration-300 min-h-[120px]",
            isFocused ? "border-primary-500/40" : "border-base-100"
          )}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            className="text-title-50 pl-5 pr-2 pt-5 pb-3 text-base! placeholder:text-base placeholder:text-gray-400 font-normal block w-full resize-none border-0 bg-transparent focus:ring-0 outline-none sm:text-lg sm:leading-6 custom-scrollbar"
            placeholder="Ask me anything..."
            value={inputValue}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSend();
              }
            }}
          />

          <div className="flex items-center justify-between px-3 pb-3 pt-0">
            <div className="flex items-center">
              <input
                type="file"
                id={fileInputId}
                className="hidden"
                onChange={(e) => {
                  const files = e.target.files;
                  if (files && files.length > 0) {
                    setInputValue(
                      inputValue
                        ? `${inputValue} [Attached: ${files[0].name}]`
                        : `Analyze attached file: ${files[0].name}`
                    );
                  }
                }}
              />
              <button
                type="button"
                aria-label="Attach file"
                className={cn(dropdownStyles.buttonIcon, "shrink-0")}
                onClick={() => document.getElementById(fileInputId)?.click()}
              >
                <PaperclipIcon />
              </button>

              <div className="flex">
                {selectedTool && currentTool ? (
                  <div className="bg-primary-500/10 shrink-0 text-primary-500 h-9 rounded-full inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-2 text-sm font-medium">
                    <button
                      type="button"
                      onClick={() => setSelectedTool("")}
                      aria-label="Clear selected tool"
                      className="bg-primary-500/20 hover:bg-primary-500/10 text-primary-500 size-4 flex items-center justify-center rounded-full transition-colors cursor-pointer"
                    >
                      <CloseIcon className="size-4" />
                    </button>
                    <span className="md:hidden flex items-center">
                      {renderToolIcon(currentTool.iconKey)}
                    </span>
                    <span className="hidden md:inline">
                      {currentTool.label}
                    </span>
                  </div>
                ) : (
                  <Dropdown>
                    <DropdownTrigger className="text-title-50 flex items-center justify-center md:gap-2 font-medium hover:bg-background-soft-100 rounded-full w-9 h-9 p-0 md:w-auto md:h-auto md:px-3 md:py-1.5 transition-colors outline-none cursor-pointer">
                      <ToolsSlidersSmallIcon className="shrink-0" />
                      <span className="hidden md:inline">Tools</span>
                    </DropdownTrigger>
                    <DropdownContent
                      placement="bottom start"
                      className={cn(dropdownStyles.dropdown, "w-45 shadow-md")}
                    >
                      {CHAT_TOOLS.map((tool) => (
                        <DropdownOptionItem
                          key={tool.id}
                          item={{
                            id: tool.id,
                            label: tool.label,
                            value: tool.value,
                            icon: renderToolIcon(tool.iconKey),
                          }}
                          isSelected={selectedTool === tool.value}
                          onClick={() => setSelectedTool(tool.value)}
                          className="text-sm"
                          showCheck={false}
                        />
                      ))}
                    </DropdownContent>
                  </Dropdown>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              <div className="shrink-0">
                <Dropdown>
                  <DropdownTrigger className="group underline-none hover:bg-background-soft-100 text-title-50 data-pressed:bg-background-soft-100 inline-flex cursor-pointer items-center justify-center md:gap-2 rounded-full w-9 h-9 p-0 md:w-auto md:h-auto md:px-3 md:py-2 text-sm font-medium transition-colors outline-none shrink-0">
                    <ModelProviderIcon provider="ollama" />
                    <span className="hidden md:inline">
                      {currentModelLabel}
                    </span>
                    <ChevronDownIcon className="hidden md:block size-4 sm:size-5 transition-transform duration-200 group-data-open:rotate-180" />
                  </DropdownTrigger>
                  <DropdownContent
                    placement="bottom start"
                    className={cn(dropdownStyles.dropdown, "w-56 shadow-md")}
                  >
                    {models.length === 0 && (
                      <p className="text-text-200 px-3 py-2 text-sm">
                        No Ollama models found.
                      </p>
                    )}
                    {models.map((model) => (
                      <DropdownOptionItem
                        key={model.id}
                        item={{
                          id: model.id,
                          label: model.parameter_size
                            ? `${model.name} · ${model.parameter_size}`
                            : model.name,
                          value: model.id,
                          icon: <ModelProviderIcon provider="ollama" />,
                        }}
                        isSelected={selectedModel === model.id}
                        onClick={() => onSelectModel(model.id)}
                      />
                    ))}
                  </DropdownContent>
                </Dropdown>
              </div>

              <button
                type="button"
                aria-label="Send message"
                onClick={() => onSend()}
                disabled={!inputValue.trim()}
                className={cn(
                  "text-white-100 shrink-0 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors",
                  inputValue.trim()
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
              onClick={() => {
                setInputValue(action.label);
                textareaRef.current?.focus();
              }}
              className="border-base-100 hover:bg-background-soft-100 text-text-200 flex items-center gap-2 rounded-full border bg-transparent px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer"
            >
              {renderQuickActionIcon(action.iconKey)}
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
