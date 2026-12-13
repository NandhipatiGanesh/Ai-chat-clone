import type { ApiImage, ApiSource, ChatMode } from "@/lib/api";

export type MessageAction =
  | "copy"
  | "edit"
  | "regenerate"
  | "thumbs_up"
  | "thumbs_down"
  | "more";

export interface ChatMessageItem {
  id: number;
  type: "user" | "ai" | "thinking";
  content: string;
  actions: MessageAction[];
  /** Model that wrote an AI message. */
  model?: string;
  /** True while the reply is still being written. */
  streaming?: boolean;
  /** Reveal the text with a typing effect (new replies only). */
  animate?: boolean;
  /** Images attached to a user message. */
  images?: ApiImage[];
  /** How a user message was sent (web search, code...). */
  mode?: ChatMode;
  /** Web pages an AI reply used. */
  sources?: ApiSource[];
  /** What the AI is doing before it writes (e.g. "Searching the web…"). */
  status?: string;
}

export interface ChatConversation {
  id: string;
  title: string;
  messages: ChatMessageItem[];
  /** True once the full message list has been fetched from the API. */
  messagesLoaded?: boolean;
  pinned?: boolean;
  projectId?: string | null;
  updatedAt?: string;
}

export interface ProjectSubmenuItem {
  id: string;
  title: string;
}

export interface ProjectWorkspace {
  id: string;
  name: string;
  count: string;
  hasSubmenu: boolean;
  submenuItems?: ProjectSubmenuItem[];
}

/** A project the user can move a chat into. */
export interface ProjectTarget {
  id: string;
  name: string;
}
