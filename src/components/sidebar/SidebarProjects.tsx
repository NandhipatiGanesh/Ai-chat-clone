"use client";

import React from "react";
import { type ProjectTarget, type ProjectWorkspace } from "@/data/chats";
import {
  ChevronRightIcon,
  EditPencilIcon,
  FolderIcon,
  MoreVerticalIcon,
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

interface SidebarProjectsProps {
  workspaces: ProjectWorkspace[];
  projectTargets: ProjectTarget[];
  onMoveChat: (chatId: string, projectId: string) => void;
  expandedWorkspace: string | null;
  activeChatId: string | null;
  onToggleWorkspace: (name: string) => void;
  onSelectChat: (id: string) => void;
  onRenameChat?: (id: string, title: string) => void;
  onRenameProject?: (projectId: string) => void;
  onConfirmDeleteChat?: (id: string, title: string) => void;
  onConfirmDeleteProject?: (projectId: string) => void;
  onNotify?: (message: string) => void;
}

export function SidebarProjects({
  workspaces,
  projectTargets,
  onMoveChat,
  expandedWorkspace,
  activeChatId,
  onToggleWorkspace,
  onSelectChat,
  onRenameChat,
  onRenameProject,
  onConfirmDeleteChat,
  onConfirmDeleteProject,
  onNotify,
}: SidebarProjectsProps) {
  return (
    <div>
      <ul className="space-y-1">
        {workspaces.map((workspace) => (
          <li key={workspace.id} className="relative">
            {workspace.hasSubmenu ? (
              <>
                <div className="group relative">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onToggleWorkspace(workspace.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onToggleWorkspace(workspace.id);
                      }
                    }}
                    className="hover:bg-background-soft-200 text-text-100 group/item relative flex h-9 w-full cursor-pointer items-center gap-2 overflow-hidden rounded-2xl p-3 pr-2 text-left text-sm"
                  >
                    <FolderIcon className="size-5 shrink-0" />
                    <span className="line-clamp-1">{workspace.name}</span>

                    <div className="relative ml-auto flex items-center justify-center min-w-[24px]">
                      <span className="bg-background-soft-100 text-text-50 rounded-2xl px-2 py-0.5 text-xs font-medium transition-opacity group-hover/item:opacity-0">
                        {workspace.count}
                      </span>

                      <div
                        className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Dropdown>
                          <DropdownTrigger
                            aria-label={`${workspace.name} options`}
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
                              onAction={() =>
                                onNotify?.(`Pinned project "${workspace.name}".`)
                              }
                              className={dropdownStyles.dropdownItem}
                            >
                              <PinIcon className="size-4.5" />
                              <span>Pin</span>
                            </DropdownItem>
                            <DropdownItem
                              onAction={() => onRenameProject?.(workspace.id)}
                              className={dropdownStyles.dropdownItem}
                            >
                              <EditPencilIcon className="size-4.5" />
                              <span>Rename</span>
                            </DropdownItem>
                            <DropdownItem
                              onAction={() =>
                                onNotify?.(
                                  `Share link copied for "${workspace.name}".`
                                )
                              }
                              className={dropdownStyles.dropdownItem}
                            >
                              <ShareUploadIcon className="size-4.5" />
                              <span>Share</span>
                            </DropdownItem>
                            <DropdownItem
                              onAction={() =>
                                onConfirmDeleteProject?.(workspace.id)
                              }
                              className={dropdownStyles.dropdownItem}
                            >
                              <TrashIcon className="size-4.5" />
                              <span>Delete Project</span>
                            </DropdownItem>
                          </DropdownContent>
                        </Dropdown>
                      </div>
                    </div>
                  </div>
                </div>

                {expandedWorkspace === workspace.id && (
                  <div className="mt-1 w-full pl-7">
                    {workspace.submenuItems?.length === 0 && (
                      <p className="text-text-200 px-3 py-2 text-sm">
                        No chats in this project yet.
                      </p>
                    )}
                    <ul className="text-text-50 text-sm space-y-1">
                      {workspace.submenuItems?.map((item) => (
                        <li key={item.id} className="group relative">
                          <button
                            type="button"
                            onClick={() => onSelectChat(item.id)}
                            className={cn(
                              "hover:bg-background-soft-100 text-text-100 relative flex h-9 w-full items-center rounded-2xl p-3 pr-10 text-sm transition-colors text-left cursor-pointer",
                              activeChatId === item.id && "bg-background-soft-100"
                            )}
                          >
                            <span className="line-clamp-1 overflow-hidden wrap-break-word">
                              {item.title}
                            </span>
                          </button>

                          <div
                            className="absolute top-1/2 right-2 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Dropdown>
                              <DropdownTrigger
                                aria-label={`${item.title} options`}
                                className="text-text-100 hover:text-text-50 hover:bg-background-soft-300 data-pressed:bg-background-soft-300 data-pressed:text-text-50 flex items-center justify-center rounded-full p-1 outline-hidden transition-colors cursor-pointer"
                              >
                                <MoreVerticalIcon className="size-5" />
                              </DropdownTrigger>
                              <DropdownContent
                                placement="bottom start"
                                className={cn(
                                  dropdownStyles.dropdown,
                                  "w-52 overflow-visible shadow-md"
                                )}
                              >
                                <DropdownItem
                                  onAction={() =>
                                    onNotify?.(`Pinned "${item.title}".`)
                                  }
                                  className={dropdownStyles.dropdownItem}
                                >
                                  <PinIcon className="size-4.5" />
                                  <span>Pin</span>
                                </DropdownItem>
                                <DropdownItem
                                  onAction={() =>
                                    onRenameChat?.(item.id, item.title)
                                  }
                                  className={dropdownStyles.dropdownItem}
                                >
                                  <EditPencilIcon className="size-4.5" />
                                  <span>Rename</span>
                                </DropdownItem>
                                {projectTargets.some((t) => t.id !== workspace.id) && (
                                <DropdownSubmenu>
                                  <DropdownItem
                                    className={dropdownStyles.dropdownItem}
                                  >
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
                                    {projectTargets
                                      .filter((t) => t.id !== workspace.id)
                                      .map((target) => (
                                      <DropdownItem
                                        key={target.id}
                                        onAction={() =>
                                          onMoveChat(item.id, target.id)
                                        }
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
                                    onNotify?.(
                                      `Share link copied for "${item.title}".`
                                    )
                                  }
                                  className={dropdownStyles.dropdownItem}
                                >
                                  <ShareUploadIcon className="size-4.5" />
                                  <span>Share</span>
                                </DropdownItem>
                                <DropdownItem
                                  onAction={() =>
                                    onConfirmDeleteChat?.(item.id, item.title)
                                  }
                                  className={dropdownStyles.dropdownItem}
                                >
                                  <TrashIcon className="size-4.5" />
                                  <span>Delete chat</span>
                                </DropdownItem>
                              </DropdownContent>
                            </Dropdown>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <div className="group relative">
                <button
                  type="button"
                  onClick={() => onToggleWorkspace(workspace.id)}
                  className="hover:bg-background-soft-200 text-text-100 relative flex h-9 w-full items-center gap-2 overflow-hidden rounded-2xl p-3 pr-3 text-sm cursor-pointer text-left"
                >
                  <FolderIcon className="size-5 shrink-0" />
                  <span className="line-clamp-1">{workspace.name}</span>
                  <div className="relative ml-auto flex items-center justify-center min-w-[24px]">
                    <span className="bg-background-soft-100 text-text-50 rounded-2xl px-2 py-0.5 text-xs font-medium">
                      {workspace.count}
                    </span>
                  </div>
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
