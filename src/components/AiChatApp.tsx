"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  type ChatConversation,
  type ChatMessageItem,
  type ProjectTarget,
  type ProjectWorkspace,
} from "@/data/chats";
import { type SettingsTabId } from "@/data/settings";
import {
  api,
  errorMessage,
  toChat,
  toMessage,
  type ApiMessage,
  type ApiModel,
  type ApiProject,
  type ApiSource,
  type ChatMode,
  type StreamEvent,
} from "@/lib/api";
import { describeModel } from "@/data/modelInfo";
import { MAX_ATTACHMENTS, prepareImage, type Attachment } from "@/lib/images";
import type { ComposerProps } from "@/components/chat/ChatInputBox";
import type { ThinkingInfo } from "@/components/chat/ChatThread";

const MODEL_STORAGE_KEY = "aichat_selected_model";
import { ChatThread } from "@/components/chat/ChatThread";
import { ChatWelcome } from "@/components/chat/ChatWelcome";
import { ConfirmModal } from "@/components/modals/ConfirmModal";
import { RenameModal } from "@/components/modals/RenameModal";
import { SearchModal } from "@/components/modals/SearchModal";
import { SettingsModal } from "@/components/modals/SettingsModal";
import { MobileHeader } from "@/components/sidebar/MobileHeader";
import { Sidebar } from "@/components/sidebar/Sidebar";
import { ProfileProvider } from "@/components/providers/ProfileProvider";

export type ApiStatus = "loading" | "ready" | "error";

function sortByRecent(list: ChatConversation[]) {
  return [...list].sort((a, b) =>
    (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""),
  );
}

export function AiChatApp() {
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const [chats, setChatsRaw] = useState<ChatConversation[]>([]);
  const [apiProjects, setApiProjects] = useState<ApiProject[]>([]);
  const [apiStatus, setApiStatus] = useState<ApiStatus>("loading");
  const [models, setModels] = useState<ApiModel[]>([]);
  const [selectedModel, setSelectedModelRaw] = useState("");

  const setSelectedModel = useCallback((model: string) => {
    setSelectedModelRaw(model);
    try {
      window.localStorage.setItem(MODEL_STORAGE_KEY, model);
    } catch {
      // storage unavailable
    }
  }, []);

  const setChats = useCallback(
    (
      updater:
        ChatConversation[] | ((prev: ChatConversation[]) => ChatConversation[]),
    ) => {
      setChatsRaw((prev) =>
        sortByRecent(typeof updater === "function" ? updater(prev) : updater),
      );
    },
    [],
  );

  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [thinking, setThinking] = useState<ThinkingInfo>({});
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [mode, setMode] = useState<ChatMode>("chat");
  const [isGenerating, setIsGenerating] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [renameChatTarget, setRenameChatTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [renameProjectTarget, setRenameProjectTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [deleteChatTarget, setDeleteChatTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [deleteProjectTarget, setDeleteProjectTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [deleteMessageId, setDeleteMessageId] = useState<number | null>(null);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>("account");

  const notifyError = useCallback(
    (err: unknown) => setToastMessage(errorMessage(err)),
    [],
  );

  // ---- load everything from the API --------------------------------------

  const loadAll = useCallback(async () => {
    setApiStatus("loading");
    try {
      const [projectList, chatList] = await Promise.all([
        api.listProjects(),
        api.listChats(),
      ]);
      setApiProjects(
        projectList.map((p) => ({ id: String(p.id), name: p.name })),
      );
      setChats(chatList.map(toChat));
      setApiStatus("ready");
    } catch {
      setApiStatus("error");
      return;
    }
    // Models come from Ollama via the API; a failure here shouldn't hide chats.
    try {
      const modelList = await api.listModels();
      setModels(modelList);
      const saved = window.localStorage.getItem(MODEL_STORAGE_KEY);
      setSelectedModelRaw((current) => {
        const wanted = current || saved || "";
        return modelList.some((m) => m.id === wanted)
          ? wanted
          : (modelList[0]?.id ?? "");
      });
    } catch (err) {
      setToastMessage(errorMessage(err));
    }
  }, [setChats]);

  useEffect(() => {
    // Initial fetch; loadAll only sets state after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsMobileOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // ---- derived data -------------------------------------------------------

  const projectTargets: ProjectTarget[] = apiProjects;

  const projects: ProjectWorkspace[] = useMemo(
    () =>
      apiProjects.map((p) => {
        const items = chats.filter((c) => c.projectId === p.id);
        return {
          id: p.id,
          name: p.name,
          count: String(items.length).padStart(2, "0"),
          hasSubmenu: true,
          submenuItems: items.map((c) => ({ id: c.id, title: c.title })),
        };
      }),
    [apiProjects, chats],
  );

  // Chats that are not inside a project appear in the history list.
  const historyChats = useMemo(
    () => chats.filter((c) => !c.projectId),
    [chats],
  );

  const activeChat: ChatConversation | null =
    chats.find((c) => c.id === activeChatId) ?? null;

  const updateChat = (
    id: string,
    fn: (c: ChatConversation) => ChatConversation,
  ) => setChats((prev) => prev.map((c) => (c.id === id ? fn(c) : c)));

  const touch = (c: ChatConversation): ChatConversation => ({
    ...c,
    updatedAt: new Date().toISOString(),
  });

  // ---- chat actions -------------------------------------------------------

  /**
   * Run a streaming request and show the reply as it arrives. The loader
   * (isThinking) stays until the first piece of text comes in; then the
   * message appears and grows. Throws if the request fails, after removing
   * any half-written reply.
   */
  const streamReply = async (
    chatId: string,
    run: (onEvent: (event: StreamEvent) => void) => Promise<ApiMessage>,
    onStart?: (event: Extract<StreamEvent, { type: "start" }>) => void,
  ) => {
    let replyId: number | null = null;
    let model: string | undefined;
    let sources: ApiSource[] | undefined;
    setThinking({});

    const upsertReply = (
      fn: (existing: ChatMessageItem | undefined) => ChatMessageItem,
    ) =>
      updateChat(chatId, (c) => {
        const idx = c.messages.findIndex((m) => m.id === replyId);
        if (idx === -1)
          return { ...c, messages: [...c.messages, fn(undefined)] };
        const messages = [...c.messages];
        messages[idx] = fn(messages[idx]);
        return { ...c, messages };
      });

    try {
      await run((event) => {
        if (event.type === "start") {
          replyId = event.reply_id;
          model = event.model;
          setThinking({ model: event.model });
          if (event.notice) setToastMessage(event.notice);
          onStart?.(event);
        } else if (event.type === "status") {
          setThinking((t) => ({ ...t, status: event.text }));
        } else if (event.type === "sources") {
          sources = event.sources;
          setThinking((t) => ({ ...t, sources: event.sources }));
        } else if (event.type === "delta" && replyId !== null) {
          setIsThinking(false);
          const id = replyId;
          upsertReply((m) =>
            m
              ? { ...m, content: m.content + event.content }
              : {
                  ...toMessage({
                    id,
                    role: "assistant",
                    content: event.content,
                    model,
                    sources,
                  }),
                  streaming: true,
                  animate: true,
                },
          );
        } else if (event.type === "done") {
          upsertReply(() => ({
            ...toMessage(event.reply),
            streaming: false,
            animate: true,
          }));
        }
      });
    } catch (err) {
      if (replyId !== null) {
        const id = replyId;
        updateChat(chatId, (c) => ({
          ...c,
          messages: c.messages.filter((m) => m.id !== id),
        }));
      }
      throw err;
    } finally {
      setThinking({});
    }
  };

  // ---- composer: images and modes -----------------------------------------

  const handleAddFiles = async (files: File[]) => {
    const room = MAX_ATTACHMENTS - attachments.length;
    if (room <= 0) {
      setToastMessage(`You can attach up to ${MAX_ATTACHMENTS} images.`);
      return;
    }
    if (files.length > room) {
      setToastMessage(
        `Only ${room} more image${room === 1 ? "" : "s"} can be attached.`,
      );
    }
    for (const file of files.slice(0, room)) {
      try {
        const prepared = await prepareImage(file);
        setAttachments((prev) =>
          prev.length < MAX_ATTACHMENTS ? [...prev, prepared] : prev,
        );
      } catch (err) {
        notifyError(err);
      }
    }
  };

  /** Code mode switches to an installed coding model, if there is one. */
  const handleModeChange = (next: ChatMode) => {
    setMode(next);
    if (next !== "code") return;
    const current = models.find((m) => m.id === selectedModel);
    if (
      current &&
      describeModel(current.id, current.capabilities).skills.includes("code")
    )
      return;
    const coder = models.find((m) =>
      describeModel(m.id, m.capabilities).skills.includes("code"),
    );
    if (coder) {
      setSelectedModel(coder.id);
      setToastMessage(`Switched to ${describeModel(coder.id).label} for code.`);
    }
  };

  const handleSend = async () => {
    const text = inputValue.trim();
    const images = attachments;
    const sendMode = mode;
    if (!text && !images.length) {
      setToastMessage("Please enter a meaningful message.");
      return;
    }
    if (isGenerating) return;

    setInputValue("");
    setAttachments([]);
    setIsGenerating(true);
    setIsThinking(true);

    let chatId: string | null = null;
    const tempId = -Date.now();
    try {
      chatId = activeChatId;
      if (!chatId) {
        const base = text || (images.length > 1 ? "Images" : "Image");
        const title = base.slice(0, 40) + (base.length > 40 ? "..." : "");
        const created = toChat(await api.createChat(title));
        created.messagesLoaded = true;
        setChats((prev) => [created, ...prev]);
        chatId = created.id;
        setActiveChatId(created.id);
      }
      const id = chatId;

      const pending: ChatMessageItem = {
        id: tempId,
        type: "user",
        content: text,
        actions: ["copy", "edit"],
        images: images.map((a) => ({ id: a.id, url: a.dataUrl })),
        mode: sendMode === "chat" ? undefined : sendMode,
      };
      updateChat(id, (c) =>
        touch({ ...c, messages: [...c.messages, pending] }),
      );

      await streamReply(
        id,
        (onEvent) =>
          api.sendMessage(
            id,
            {
              content: text,
              model: selectedModel || undefined,
              mode: sendMode,
              images: images.map((a) => a.dataUrl),
            },
            onEvent,
          ),
        (start) => {
          const saved = start.user_message;
          if (saved) {
            // Keep showing the local previews; the server copies load after a reload.
            updateChat(id, (c) => ({
              ...c,
              messages: c.messages.map((m) =>
                m.id === tempId ? { ...toMessage(saved), images: m.images } : m,
              ),
            }));
          }
        },
      );
    } catch (err) {
      if (chatId) {
        const id = chatId;
        updateChat(id, (c) => ({
          ...c,
          messages: c.messages.filter((m) => m.id !== tempId),
        }));
      }
      setInputValue(text);
      setAttachments(images);
      notifyError(err);
    } finally {
      setIsThinking(false);
      setIsGenerating(false);
    }
  };

  const handleRegenerate = async () => {
    if (!activeChatId || isGenerating) return;
    const chatId = activeChatId;
    const chat = chats.find((c) => c.id === chatId);
    const lastAiIdx =
      chat?.messages.findLastIndex((m) => m.type === "ai") ?? -1;
    const oldReply = lastAiIdx === -1 ? undefined : chat?.messages[lastAiIdx];

    // Hide the old reply and show the loader in its place.
    if (oldReply) {
      updateChat(chatId, (c) => ({
        ...c,
        messages: c.messages.filter((m) => m.id !== oldReply.id),
      }));
    }
    setIsGenerating(true);
    setIsThinking(true);
    try {
      await streamReply(chatId, (onEvent) =>
        api.regenerate(chatId, selectedModel || undefined, onEvent),
      );
    } catch (err) {
      // Put the old reply back where it was.
      if (oldReply) {
        updateChat(chatId, (c) => {
          const messages = [...c.messages];
          messages.splice(lastAiIdx, 0, oldReply);
          return { ...c, messages };
        });
      }
      notifyError(err);
    } finally {
      setIsThinking(false);
      setIsGenerating(false);
    }
  };

  const handleDeleteChat = async (id: string) => {
    try {
      await api.deleteChat(id);
      setChats((prev) => prev.filter((c) => c.id !== id));
      if (activeChatId === id) setActiveChatId(null);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleRenameChat = async (chatId: string, nextTitle: string) => {
    try {
      const saved = await api.updateChat(chatId, { title: nextTitle });
      updateChat(chatId, (c) => ({ ...c, title: saved?.title ?? nextTitle }));
    } catch (err) {
      notifyError(err);
    }
  };

  const handleMoveChat = async (chatId: string, projectId: string) => {
    try {
      await api.updateChat(chatId, { project_id: projectId });
      updateChat(chatId, (c) => ({ ...c, projectId }));
      const name =
        apiProjects.find((p) => p.id === projectId)?.name ?? "project";
      setToastMessage(`Moved to ${name}.`);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleSelectChat = async (id: string) => {
    setActiveChatId(id);
    if (window.innerWidth < 1024) {
      setIsMobileOpen(false);
    }
    const chat = chats.find((c) => c.id === id);
    if (chat && !chat.messagesLoaded) {
      try {
        const full = toChat(await api.getChat(id));
        updateChat(id, (c) => ({
          ...c,
          messages: full.messages,
          messagesLoaded: true,
        }));
      } catch (err) {
        notifyError(err);
      }
    }
  };

  const handleNewChat = () => {
    setActiveChatId(null);
    setInputValue("");
  };

  const handleDeleteMessage = async (messageId: number) => {
    if (!activeChatId) return;
    const chatId = activeChatId;
    try {
      await api.deleteMessage(chatId, messageId);
      updateChat(chatId, (c) => ({
        ...c,
        messages: c.messages.filter((m) => m.id !== messageId),
      }));
    } catch (err) {
      notifyError(err);
    }
  };

  const handleEditMessage = async (messageId: number, nextContent: string) => {
    if (!activeChatId) return;
    const chatId = activeChatId;
    try {
      await api.editMessage(chatId, messageId, nextContent);
      updateChat(chatId, (c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.id === messageId ? { ...m, content: nextContent } : m,
        ),
      }));
    } catch (err) {
      notifyError(err);
    }
  };

  // ---- project actions ----------------------------------------------------

  const handleCreateProject = async (name: string) => {
    try {
      const p = await api.createProject(name);
      setApiProjects((prev) => [...prev, { id: String(p.id), name: p.name }]);
      setToastMessage(`Project "${p.name}" created.`);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleRenameProject = async (id: string, nextName: string) => {
    try {
      const p = await api.renameProject(id, nextName);
      setApiProjects((prev) =>
        prev.map((x) =>
          x.id === id ? { ...x, name: p?.name ?? nextName } : x,
        ),
      );
    } catch (err) {
      notifyError(err);
    }
  };

  const handleDeleteProject = async (id: string) => {
    try {
      await api.deleteProject(id);
      setApiProjects((prev) => prev.filter((p) => p.id !== id));
      // The backend deletes the project's chats too; mirror that here.
      if (activeChat?.projectId === id) setActiveChatId(null);
      setChats((prev) => prev.filter((c) => c.projectId !== id));
    } catch (err) {
      notifyError(err);
    }
  };

  const findProject = (id: string) => apiProjects.find((p) => p.id === id);

  const composer: ComposerProps = {
    inputValue,
    setInputValue,
    onSend: handleSend,
    models,
    selectedModel,
    onSelectModel: setSelectedModel,
    attachments,
    onAddFiles: (files) => void handleAddFiles(files),
    onRemoveAttachment: (id) =>
      setAttachments((prev) => prev.filter((a) => a.id !== id)),
    mode,
    onModeChange: handleModeChange,
    isBusy: isGenerating,
  };

  return (
    <ProfileProvider>
      <div className="flex h-screen overflow-hidden">
        <Sidebar
          isExpanded={isSidebarExpanded}
          setIsExpanded={setIsSidebarExpanded}
          isMobileOpen={isMobileOpen}
          setIsMobileOpen={setIsMobileOpen}
          projects={projects}
          projectTargets={projectTargets}
          chats={historyChats}
          apiStatus={apiStatus}
          onRetry={loadAll}
          onMoveChat={handleMoveChat}
          activeChatId={activeChatId}
          onSelectChat={handleSelectChat}
          onNewChat={handleNewChat}
          onOpenSearch={() => setIsSearchOpen(true)}
          onCreateProject={handleCreateProject}
          onRenameChat={(id, title) => setRenameChatTarget({ id, title })}
          onRenameProject={(id) => {
            const p = findProject(id);
            if (p) setRenameProjectTarget(p);
          }}
          onConfirmDeleteChat={(id, title) =>
            setDeleteChatTarget({ id, title })
          }
          onConfirmDeleteProject={(id) => {
            const p = findProject(id);
            if (p) setDeleteProjectTarget(p);
          }}
          onLogout={() => setIsLogoutOpen(true)}
          onOpenSettings={(tab) => {
            setSettingsTab(tab || "account");
            setTimeout(() => setIsSettingsOpen(true), 0);
          }}
          onNotify={(msg) => setToastMessage(msg)}
        />

        <div className="flex flex-1 flex-col overflow-hidden">
          <MobileHeader onMenuClick={() => setIsMobileOpen(true)} />

          <main className="flex-1 overflow-hidden relative">
            {activeChat ? (
              <ChatThread
                key={activeChatId}
                messages={activeChat.messages}
                isLoading={!activeChat.messagesLoaded}
                projectTargets={projectTargets.filter(
                  (p) => p.id !== activeChat.projectId,
                )}
                onMoveChat={(projectId) =>
                  handleMoveChat(activeChat.id, projectId)
                }
                composer={composer}
                isThinking={isThinking}
                thinking={thinking}
                onDeleteChat={() =>
                  setDeleteChatTarget({
                    id: activeChat.id,
                    title: activeChat.title,
                  })
                }
                onRenameChat={() =>
                  setRenameChatTarget({
                    id: activeChat.id,
                    title: activeChat.title,
                  })
                }
                onEditMessage={handleEditMessage}
                onDeleteMessage={(id) => setDeleteMessageId(id)}
                onRegenerate={handleRegenerate}
                onNotify={(msg) => setToastMessage(msg)}
              />
            ) : (
              <ChatWelcome key="prompt-box" composer={composer} />
            )}

            {toastMessage && (
              <div className="absolute bottom-32 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-gray-900 px-4 py-2 text-sm text-white shadow-xl">
                {toastMessage}
              </div>
            )}
          </main>
        </div>

        <SearchModal
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          chats={chats}
          onSelectChat={handleSelectChat}
        />

        <RenameModal
          isOpen={!!renameChatTarget}
          onClose={() => setRenameChatTarget(null)}
          title="Rename chat"
          placeholder="Enter chat title"
          currentValue={renameChatTarget?.title || ""}
          onRename={(nextTitle) => {
            if (renameChatTarget) {
              handleRenameChat(renameChatTarget.id, nextTitle);
            }
          }}
        />

        <RenameModal
          isOpen={!!renameProjectTarget}
          onClose={() => setRenameProjectTarget(null)}
          title="Rename project"
          placeholder="Enter project name"
          currentValue={renameProjectTarget?.name || ""}
          onRename={(nextName) => {
            if (renameProjectTarget) {
              handleRenameProject(renameProjectTarget.id, nextName);
            }
          }}
        />

        <ConfirmModal
          isOpen={!!deleteChatTarget}
          onClose={() => setDeleteChatTarget(null)}
          title="Delete Chat?"
          description={`Are you sure you want to delete "${
            deleteChatTarget?.title || ""
          }"? This action cannot be undone.`}
          confirmLabel="Delete"
          tone="danger"
          onConfirm={() => {
            if (deleteChatTarget) {
              handleDeleteChat(deleteChatTarget.id);
            }
          }}
        />

        <ConfirmModal
          isOpen={!!deleteProjectTarget}
          onClose={() => setDeleteProjectTarget(null)}
          title="Delete project?"
          description={`This action will result in the removal of "${
            deleteProjectTarget?.name || ""
          }" and all its contents. This action cannot be undone.`}
          confirmLabel="Delete"
          tone="danger"
          onConfirm={() => {
            if (deleteProjectTarget) {
              handleDeleteProject(deleteProjectTarget.id);
            }
          }}
        />

        <ConfirmModal
          isOpen={deleteMessageId !== null}
          onClose={() => setDeleteMessageId(null)}
          title="Delete Message?"
          description="Are you sure you want to delete this message? This action cannot be undone."
          confirmLabel="Delete"
          tone="danger"
          onConfirm={() => {
            if (deleteMessageId !== null) {
              handleDeleteMessage(deleteMessageId);
            }
          }}
        />

        <ConfirmModal
          isOpen={isLogoutOpen}
          onClose={() => setIsLogoutOpen(false)}
          title="Sign out?"
          description="Are you sure you want to sign out of your account on this device?"
          confirmLabel="Sign out"
          tone="primary"
          onConfirm={async () => {
            try {
              await api.logout();
            } finally {
              // Full page load so no chat data stays in memory after signing out.
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination
              window.location.assign("/login");
            }
          }}
        />

        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          initialTab={settingsTab}
          onLogout={() => setIsLogoutOpen(true)}
          onNotify={(msg) => setToastMessage(msg)}
        />
      </div>
    </ProfileProvider>
  );
}
