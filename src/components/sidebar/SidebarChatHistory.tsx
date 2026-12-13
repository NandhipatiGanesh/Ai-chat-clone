"use client";

import React from "react";
import { type ChatConversation, type ProjectTarget } from "@/data/chats";
import {
  ChevronRightIcon,
  EditPencilIcon,
  FolderIcon,
  MoreVerticalIcon,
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

interface SidebarChatHistoryProps {
  chats: ChatConversation[];
  projectTargets: ProjectTarget[];
  onMoveChat: (chatId: string, projectId: string) => void;
  showEmpty?: boolean;
  activeChatId: string | null;
  onSelectChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  onConfirmDeleteChat: (id: string, title: string) => void;
  onNotify?: (message: string) => void;
}

function ChatHistoryGroup({
  title,
  items,
  projectTargets,
  onMoveChat,
  activeChatId,
  onSelectChat,
  onRenameChat,
  onConfirmDeleteChat,
  onNotify,
}: {
  title: string;
  items: ChatConversation[];
  projectTargets: ProjectTarget[];
  onMoveChat: (chatId: string, projectId: string) => void;
  activeChatId: string | null;
  onSelectChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  onConfirmDeleteChat: (id: string, title: string) => void;
  onNotify?: (message: string) => void;
}) {
  return (
    <div>
      <h4 className="text-gray-400 mb-2 pl-3 text-xs font-medium uppercase tracking-wider">
        {title}
      </h4>
      <ul className="space-y-1">
        {items.map((chat) => (
          <li key={chat.id}>
            <div className="group relative">
              <button
                type="button"
                onClick={() => onSelectChat(chat.id)}
                className={cn(
                  "hover:bg-background-soft-200 font-normal text-text-100 relative inline-flex h-9 w-full items-center overflow-hidden rounded-2xl p-3 pr-10 text-sm transition-colors cursor-pointer",
                  activeChatId === chat.id && "bg-background-soft-200"
                )}
              >
                <span className="relative z-10 font-normal line-clamp-1 text-left">
                  {chat.title}
                </span>
              </button>

              <div
                className="absolute top-1/2 right-2 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100"
                onClick={(e) => e.stopPropagation()}
              >
                <Dropdown>
                  <DropdownTrigger
                    aria-label={`${chat.title} options`}
                    className="text-text-100 hover:text-text-50 hover:bg-background-soft-300 data-pressed:bg-background-soft-300 data-pressed:text-text-50 flex items-center justify-center rounded-full p-1 outline-hidden transition-colors cursor-pointer"
                  >
                    <MoreVerticalIcon className="size-5" />
                  </DropdownTrigger>
                  <DropdownContent
                    placement="bottom start"
                    className={cn(
                      dropdownStyles.dropdown,
                      "w-48 overflow-visible shadow-md"
                    )}
                  >
                    <DropdownItem
                      onAction={() => onRenameChat(chat.id, chat.title)}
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
                        className={cn(
                          dropdownStyles.dropdown,
                          "w-45 shadow-md"
                        )}
                      >
                        {projectTargets.map((target) => (
                          <DropdownItem
                            key={target.id}
                            onAction={() => onMoveChat(chat.id, target.id)}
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
                      onAction={() =>
                        onNotify?.(`Share link copied for "${chat.title}".`)
                      }
                      className={dropdownStyles.dropdownItem}
                    >
                      <ShareUploadIcon className="size-4.5" />
                      <span>Share</span>
                    </DropdownItem>
                    <DropdownItem
                      onAction={() => onConfirmDeleteChat(chat.id, chat.title)}
                      className={dropdownStyles.dropdownItem}
                    >
                      <TrashIcon className="size-4.5" />
                      <span>Delete</span>
                    </DropdownItem>
                  </DropdownContent>
                </Dropdown>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function groupLabel(updatedAt: string | undefined, now: Date): string {
  if (!updatedAt) return "Older";
  const d = new Date(updatedAt);
  if (Number.isNaN(d.getTime())) return "Older";
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysAgo = (n: number) =>
    new Date(startOfToday.getTime() - n * 24 * 60 * 60 * 1000);
  if (d >= startOfToday) return "Today";
  if (d >= daysAgo(1)) return "Yesterday";
  if (d >= daysAgo(7)) return "Previous 7 days";
  if (d >= daysAgo(30)) return "Previous 30 days";
  return "Older";
}

const GROUP_ORDER = [
  "Today",
  "Yesterday",
  "Previous 7 days",
  "Previous 30 days",
  "Older",
];

export function SidebarChatHistory({
  chats,
  projectTargets,
  onMoveChat,
  showEmpty,
  activeChatId,
  onSelectChat,
  onRenameChat,
  onConfirmDeleteChat,
  onNotify,
}: SidebarChatHistoryProps) {
  const now = new Date();
  const groups = new Map<string, ChatConversation[]>();
  for (const chat of chats) {
    const label = groupLabel(chat.updatedAt, now);
    groups.set(label, [...(groups.get(label) ?? []), chat]);
  }

  if (chats.length === 0) {
    return showEmpty ? (
      <p className="text-text-200 px-3 text-sm">
        Start a new chat from the box on the right.
      </p>
    ) : null;
  }

  return (
    <div className="space-y-6">
      {GROUP_ORDER.filter((label) => groups.has(label)).map((label) => (
        <ChatHistoryGroup
          key={label}
          title={label}
          items={groups.get(label)!}
          projectTargets={projectTargets}
          onMoveChat={onMoveChat}
          activeChatId={activeChatId}
          onSelectChat={onSelectChat}
          onRenameChat={onRenameChat}
          onConfirmDeleteChat={onConfirmDeleteChat}
          onNotify={onNotify}
        />
      ))}
    </div>
  );
}
