"use client";

import { FallenLogo } from "@/components/brand/FallenLogo";
import React from "react";
import {
  CloseIcon,
  FolderPlusIcon,
  NewChatIcon,
  SearchIcon,
  SidebarToggleIcon,
} from "@/components/icons/Icons";
import { cn } from "@/lib/utils";

interface SidebarHeaderProps {
  isExpanded: boolean;
  onToggleSidebar: () => void;
  onNewChat: () => void;
  onOpenSearch: () => void;
  onCreateProject: () => void;
  onCloseMobile?: () => void;
}

export function SidebarHeader({
  isExpanded,
  onToggleSidebar,
  onNewChat,
  onOpenSearch,
  onCreateProject,
  onCloseMobile,
}: SidebarHeaderProps) {

  return (
    <div>
      <div
        className={cn(
          "mb-8 flex items-center relative",
          isExpanded ? "justify-between" : "justify-center"
        )}
      >
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile?.();
          }}
          className={cn(
            "flex items-center transition-opacity duration-300 cursor-pointer",
            !isExpanded && "group-hover/sidebar:opacity-0"
          )}
        >
          {isExpanded ? (
            <FallenLogo className="h-8" />
          ) : (
            <FallenLogo iconOnly className="mx-auto h-8 w-8 justify-center" />
          )}
        </button>

        <div
          className={cn(
            "flex items-center gap-2",
            !isExpanded &&
              "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 transition-all duration-300 group-hover/sidebar:opacity-100 pointer-events-none group-hover/sidebar:pointer-events-auto"
          )}
        >
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close sidebar"
              className="text-text-100 cursor-pointer lg:hidden"
            >
              <CloseIcon className="size-6" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
            className="text-text-100 cursor-pointer hidden lg:block hover:bg-background-soft-100 p-1.5 rounded-lg transition-colors"
          >
            <SidebarToggleIcon className="size-5" />
          </button>
        </div>
      </div>

      {isExpanded ? (
        <>
          <div className="mb-4 space-y-1">
            <button
              type="button"
              onClick={() => {
                onNewChat();
                onCloseMobile?.();
              }}
              className="hover:bg-background-soft-100 font-medium hover:text-title-50 text-text-100 flex w-full cursor-pointer items-center gap-2 rounded-2xl bg-transparent px-3 py-2 text-sm"
            >
              <NewChatIcon className="size-5" />
              New Chat
            </button>
            <button
              type="button"
              onClick={onOpenSearch}
              className="hover:bg-background-soft-100 font-medium hover:text-title-50 text-text-100 flex w-full cursor-pointer items-center gap-2 rounded-2xl bg-transparent px-3 py-2 text-sm"
            >
              <SearchIcon className="size-5" />
              Search
            </button>
          </div>

          <div className="mb-5 flex items-center justify-between gap-2.5 pl-3">
            <p className="text-gray-400 text-sm">Projects</p>
            <button
              type="button"
              onClick={onCreateProject}
              aria-label="Create project"
              className="hover:bg-background-soft-100 w-11.5 h-8 inline-flex items-center justify-center border-base-50 text-text-100 cursor-pointer rounded-lg border"
            >
              <FolderPlusIcon />
            </button>
          </div>
        </>
      ) : (
        <div className="mb-4 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onCloseMobile?.();
            }}
            aria-label="New Chat"
            className="hover:bg-background-soft-100 size-9 text-text-100 flex cursor-pointer items-center justify-center rounded-lg"
          >
            <NewChatIcon className="size-5" />
          </button>
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search"
            className="hover:bg-background-soft-100 size-9 text-text-100 flex cursor-pointer items-center justify-center rounded-lg"
          >
            <SearchIcon className="size-5" />
          </button>
          <button
            type="button"
            onClick={onCreateProject}
            aria-label="Create Project"
            className="hover:bg-background-soft-100 size-9 text-text-100 flex cursor-pointer items-center justify-center rounded-lg"
          >
            <FolderPlusIcon />
          </button>
        </div>
      )}
    </div>
  );
}
