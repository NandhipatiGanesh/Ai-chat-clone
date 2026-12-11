"use client";

import React, { useEffect, useRef } from "react";
import { type ChatMessageItem, type ProjectTarget } from "@/data/chats";
import {
  ChevronRightIcon,
  EditPencilIcon,
  FolderIcon,
  MoreHorizontalIcon,
  PinIcon,
  ShareUploadIcon,
  TrashIcon,
} from "@/components/icons/Icons";
import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownSubmenu,
  DropdownTrigger,
  dropdownStyles,
} from "@/components/ui/Dropdown";
import { cn } from "@/lib/utils";
import { ChatInputBox } from "./ChatInputBox";
import { ChatMessage } from "./ChatMessage";
import type { ApiModel } from "@/lib/api";

interface ChatThreadProps {
  messages: ChatMessageItem[];
  isLoading?: boolean;
  projectTargets: ProjectTarget[];
  onMoveChat: (projectId: string) => void;
  inputValue: string;
  setInputValue: (value: string) => void;
  onSend: (overrideText?: string) => void;
  isThinking?: boolean;
  onDeleteChat: () => void;
  onRenameChat: () => void;
  onEditMessage: (id: number, content: string) => void;
  onDeleteMessage: (id: number) => void;
  onRegenerate?: () => void;
  onNotify?: (message: string) => void;
  models: ApiModel[];
  selectedModel: string;
  onSelectModel: (model: string) => void;
}

export function ChatThread({
  messages,
  isLoading = false,
  projectTargets,
  onMoveChat,
  inputValue,
  setInputValue,
  onSend,
  isThinking = false,
  onDeleteChat,
  onRenameChat,
  onEditMessage,
  onDeleteMessage,
  onRegenerate,
  onNotify,
  models,
  selectedModel,
  onSelectModel,
}: ChatThreadProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  // Follow new text as it types, unless the user scrolled up to read.
  const stickToBottom = useRef(true);

  useEffect(() => {
    const scroller = scrollRef.current;
    const content = contentRef.current;
    if (!scroller || !content) return;
    scroller.scrollTop = scroller.scrollHeight;

    const onScroll = () => {
      const gap = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
      stickToBottom.current = gap < 120;
    };
    const observer = new ResizeObserver(() => {
      if (stickToBottom.current) scroller.scrollTop = scroller.scrollHeight;
    });
    scroller.addEventListener("scroll", onScroll, { passive: true });
    observer.observe(content);
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="bg-background-50 flex h-[calc(100%-1.5rem)] flex-col relative m-3 rounded-xl overflow-hidden text-title-50">
      <div className="justify-end py-4 pb-6 px-6 z-10 flex items-center gap-2">
        <div className="flex items-center gap-2">
          <Dropdown>
            <DropdownTrigger
              aria-label="Chat options"
              className="border-base-100 flex h-9 w-9 py-1.5 cursor-pointer items-center justify-center rounded-lg border bg-background-50 text-text-50 hover:bg-background-soft-50 transition-colors"
            >
              <MoreHorizontalIcon className="size-5" />
            </DropdownTrigger>
            <DropdownContent
              placement="bottom end"
              className={cn(
                dropdownStyles.dropdown,
                "w-52 overflow-visible shadow-md"
              )}
            >
              <DropdownItem
                onAction={() => onNotify?.("Conversation pinned.")}
                className={dropdownStyles.dropdownItem}
              >
                <PinIcon className="size-4.5" />
                <span>Pin</span>
              </DropdownItem>
              <DropdownItem
                onAction={onRenameChat}
                className={dropdownStyles.dropdownItem}
              >
                <EditPencilIcon className="size-4.5" />
                <span>Rename</span>
              </DropdownItem>
              {projectTargets.length > 0 && (
              <DropdownSubmenu>
                <DropdownItem className={dropdownStyles.dropdownItem}>
                  <FolderIcon className="size-4.5" />
                  <span>Move to project</span>
                  <ChevronRightIcon className="ml-auto size-4" />
                </DropdownItem>
                <DropdownContent
                  placement="right top"
                  className={cn(dropdownStyles.dropdown, "w-45 shadow-md")}
                >
                  {projectTargets.map((target) => (
                    <DropdownItem
                      key={target.id}
                      onAction={() => onMoveChat(target.id)}
                      className={dropdownStyles.dropdownItem}
                    >
                      <FolderIcon className="size-4.5" />
                      <span>{target.name}</span>
                    </DropdownItem>
                  ))}
                </DropdownContent>
              </DropdownSubmenu>
              )}
              <DropdownItem
                onAction={onDeleteChat}
                className={dropdownStyles.dropdownItem}
              >
                <TrashIcon className="size-4.5" />
                <span>Delete chat</span>
              </DropdownItem>
            </DropdownContent>
          </Dropdown>

          <button
            type="button"
            onClick={() => onNotify?.("Share link copied to clipboard.")}
            className="flex h-9 gap-1.5 py-1.5 cursor-pointer items-center justify-center rounded-lg bg-gray-800 px-3 text-sm font-medium text-white transition-colors hover:bg-gray-900"
          >
            <ShareUploadIcon className="size-5" />
            <span className="hidden sm:inline">Share</span>
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="mx-auto w-full max-w-207.5 flex-1 overflow-y-auto custom-scrollbar pb-16 sm:pb-20"
      >
        <div ref={contentRef} className="space-y-6 p-4 pb-48">
          {isLoading && messages.length === 0 && (
            <p className="text-text-200 py-8 text-center text-sm">
              Loading messages…
            </p>
          )}
          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              onEdit={onEditMessage}
              onDelete={onDeleteMessage}
              onRegenerate={onRegenerate}
            />
          ))}
          {isThinking && (
            <ChatMessage
              message={{
                id: -1,
                type: "thinking",
                content: "",
                actions: [],
                model: selectedModel,
              }}
            />
          )}
        </div>
      </div>

      <div className="absolute right-0 bottom-0 left-0 bg-linear-to-t from-background-50 from-80% to-transparent p-4 pt-6 pb-5">
        <ChatInputBox
          variant="bottom"
          inputValue={inputValue}
          setInputValue={setInputValue}
          onSend={onSend}
          models={models}
          selectedModel={selectedModel}
          onSelectModel={onSelectModel}
        />
      </div>
    </div>
  );
}
