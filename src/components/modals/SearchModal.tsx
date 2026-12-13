"use client";

import React, { useState } from "react";
import { type ChatConversation } from "@/data/chats";
import { ClockIcon, CloseIcon, SearchIcon } from "@/components/icons/Icons";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlayBackdrop,
} from "@/components/ui/Modal";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  chats: ChatConversation[];
  onSelectChat: (id: string) => void;
}

function SearchModalBody({
  onClose,
  chats,
  onSelectChat,
}: Omit<SearchModalProps, "isOpen">) {
  const [query, setQuery] = useState("");

  const trimmed = query.trim().toLowerCase();
  const filteredChats = trimmed
    ? chats.filter(
        (c) =>
          c.title.toLowerCase().includes(trimmed) ||
          c.messages.some((m) => m.content.toLowerCase().includes(trimmed))
      )
    : null;

  const recentItems = chats
    .slice(0, 8)
    .map((c) => ({ id: c.id, title: c.title }));

  const handlePick = (id: string) => {
    if (chats.some((c) => c.id === id)) {
      onSelectChat(id);
    }
    onClose();
  };

  return (
    <>
      <ModalHeader className="border-b border-base-50 px-5 py-4">
        <div className="flex items-center">
          <div className="relative flex grow items-center">
            <span className="text-text-200 mr-2.5">
              <SearchIcon className="size-5" />
            </span>
            <Input
              autoFocus
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="placeholder:text-text-200 w-full rounded-md border-0 bg-transparent p-0 text-base focus:ring-0"
              placeholder="Search anything"
            />
          </div>
          <Button
            variant="ghost"
            iconOnly
            size="xs"
            onClick={() => (query ? setQuery("") : onClose())}
            aria-label="Clear search"
          >
            <CloseIcon className="size-5.5" />
          </Button>
        </div>
      </ModalHeader>

      <ModalBody className="no-scrollbar max-h-[60vh] overflow-y-auto p-5 outline-none">
        {filteredChats ? (
          <div className="space-y-2">
            {filteredChats.length > 0 ? (
              <ul className="space-y-1">
                {filteredChats.map((chat) => (
                  <li key={chat.id}>
                    <button
                      type="button"
                      onClick={() => handlePick(chat.id)}
                      className="hover:bg-background-soft-200 text-title-50 cursor-pointer rounded-2xl bg-transparent px-4 py-3 text-sm font-medium transition-all w-full text-left"
                    >
                      {chat.title}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-center text-sm text-text-100 py-8">
                No matching conversations found.
              </p>
            )}
          </div>
        ) : (
          <div>
            <h3 className="text-text-200 mb-4 flex items-center gap-2.5 px-3 text-sm font-normal">
              <ClockIcon className="size-4.5" />
              <span>Recent</span>
            </h3>
            {recentItems.length > 0 ? (
              <ul className="space-y-1 pl-3">
                {recentItems.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handlePick(item.id)}
                      className="hover:bg-background-soft-200 text-title-50 cursor-pointer rounded-2xl bg-transparent px-4 py-3 text-sm font-medium transition-all w-full text-left"
                    >
                      {item.title}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-center text-sm text-text-100 py-8">
                No conversations yet.
              </p>
            )}
          </div>
        )}
      </ModalBody>

      <ModalFooter className="border-t border-base-50 bg-background-soft-50 px-5 py-2.5 justify-center sm:justify-center">
        <p className="text-text-100 text-xs">
          Press
          <kbd className="bg-background-soft-200 text-text-50 mx-1.5 inline-flex h-6 w-10 items-center justify-center rounded-md border border-base-50 px-2.5 py-1 font-medium text-[10px] uppercase">
            esc
          </kbd>
          to close
        </p>
      </ModalFooter>
    </>
  );
}

export function SearchModal({
  isOpen,
  onClose,
  chats,
  onSelectChat,
}: SearchModalProps) {
  return (
    <ModalOverlayBackdrop
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      isDismissable
    >
      <ModalContent
        showCloseButton={false}
        modalClassName="max-w-[550px]"
        className="p-0 border-none w-full rounded-2xl max-w-[550px] mx-auto overflow-hidden transition-all duration-300"
      >
        {isOpen && (
          <SearchModalBody
            onClose={onClose}
            chats={chats}
            onSelectChat={onSelectChat}
          />
        )}
      </ModalContent>
    </ModalOverlayBackdrop>
  );
}
