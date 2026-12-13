/**
 * Client for the chat API.
 *
 * The browser calls relative `/api/...` URLs. They are served by the route
 * handlers in src/app/api, which store data in data/db.json and get replies
 * from a local Ollama (src/lib/server/ollama.ts).
 *
 * Endpoints (all JSON):
 *   GET    /api/projects                        -> ApiProject[]
 *   POST   /api/projects            {name}      -> ApiProject
 *   PATCH  /api/projects/:id        {name}      -> ApiProject
 *   DELETE /api/projects/:id                    -> 204 (also deletes its chats)
 *
 *   GET    /api/chats                           -> ApiChat[]   (messages optional)
 *   GET    /api/chats/:id                       -> ApiChat     (with messages)
 *   POST   /api/chats    {title, project_id?}   -> ApiChat
 *   PATCH  /api/chats/:id {title?, project_id?} -> ApiChat
 *   DELETE /api/chats/:id                       -> 204
 *
 *   GET    /api/models                          -> ApiModel[]
 *
 *   GET    /api/memories                        -> ApiMemory[]
 *   POST   /api/memories {content}              -> ApiMemory
 *   DELETE /api/memories                        -> 204 (forget everything)
 *   DELETE /api/memories/:id                    -> 204
 *
 *   POST   /api/chats/:id/messages {content, model?} -> NDJSON stream (StreamEvent)
 *   POST   /api/chats/:id/regenerate {model?}        -> NDJSON stream (StreamEvent)
 *   PATCH  /api/chats/:id/messages/:mid {content} -> ApiMessage
 *   DELETE /api/chats/:id/messages/:mid         -> 204
 */

import type {
  ChatConversation,
  ChatMessageItem,
} from "@/data/chats";

export interface ApiProject {
  id: string;
  name: string;
}

export interface ApiMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  /** Model that wrote an assistant message. */
  model?: string;
  /** Images attached to a user message. */
  images?: ApiImage[];
  /** Web pages a reply was based on (web search). */
  sources?: ApiSource[];
  /** How a user message was sent, when not plain chat. */
  mode?: ChatMode;
}

export interface ApiUserSummary {
  id: string;
  name: string;
  email: string;
  is_admin: boolean;
  created_at: string;
  chats: number;
  last_active: string | null;
}

export interface ApiProfile {
  name: string;
  email: string;
  is_admin: boolean;
  /** Where to load the profile photo from, or null for initials. */
  avatar_url: string | null;
}

export interface ApiImage {
  id: string;
  /** Address to load the image from (or a data: URL while it's uploading). */
  url: string;
}

export interface ApiSource {
  title: string;
  url: string;
}

/** How a message is answered. */
export type ChatMode = "chat" | "web" | "news" | "code";

export interface ApiModel {
  id: string;
  name: string;
  parameter_size?: string;
  /** From Ollama, e.g. ["completion", "vision", "tools", "thinking"]. */
  capabilities: string[];
}

export interface ApiMemory {
  id: string;
  content: string;
  created_at: string;
}

export interface ApiChat {
  id: string;
  title: string;
  project_id?: string | null;
  pinned?: boolean;
  updated_at?: string;
  messages?: ApiMessage[];
}

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

async function send(path: string, init?: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError("Can't reach the API server.");
  }
  if (res.status === 401 && typeof window !== "undefined" && !path.startsWith("/auth/")) {
    // Session ended (or never started): go to the login page, then come back.
    // A full page load (not client navigation) so no chat data stays in memory.
    // The cookie is cleared first: it may be signed but no longer valid (account
    // deleted, password changed), and /login would send it straight back here.
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
    throw new ApiError("Please sign in", 401);
  }
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || body.error || body.message || detail;
    } catch {
      // body was not JSON
    }
    throw new ApiError(
      (res.status === 502 || res.status === 503) && detail
        ? detail
        : res.status >= 500
          ? "Can't reach the API server."
          : `API error ${res.status}: ${detail}`,
      res.status
    );
  }
  return res;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await send(path, init);
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

const json = (body: unknown) => JSON.stringify(body);

/** Events streamed by the send-message and regenerate endpoints. */
export type StreamEvent =
  | {
      type: "start";
      user_message?: ApiMessage;
      reply_id: number;
      model: string;
      /** Set when the server switched models, e.g. to read an image. */
      notice?: string;
    }
  | { type: "status"; text: string }
  | { type: "sources"; sources: ApiSource[]; query: string }
  | { type: "delta"; content: string }
  | { type: "done"; reply: ApiMessage }
  | { type: "error"; detail: string };

/**
 * POST to a streaming endpoint and call `onEvent` for each event as it
 * arrives. Resolves with the finished reply; rejects on errors.
 */
async function requestStream(
  path: string,
  body: unknown,
  onEvent: (event: StreamEvent) => void,
  signal?: AbortSignal
): Promise<ApiMessage> {
  const res = await send(path, { method: "POST", body: json(body), signal });
  if (!res.body) throw new ApiError("Empty response from the API server.");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let reply: ApiMessage | null = null;

  const handleLine = (line: string) => {
    if (!line.trim()) return;
    const event = JSON.parse(line) as StreamEvent;
    if (event.type === "error") throw new ApiError(event.detail, 502);
    if (event.type === "done") reply = event.reply;
    onEvent(event);
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    lines.forEach(handleLine);
  }
  handleLine(buffer);

  if (!reply) throw new ApiError("The reply stopped before it finished.");
  return reply;
}

// ---- mapping -------------------------------------------------------------

export function toMessage(m: ApiMessage): ChatMessageItem {
  return m.role === "user"
    ? {
        id: m.id,
        type: "user",
        content: m.content,
        actions: ["copy", "edit"],
        images: m.images,
        mode: m.mode,
      }
    : {
        id: m.id,
        type: "ai",
        content: m.content,
        model: m.model,
        sources: m.sources,
        actions: ["copy", "regenerate", "thumbs_up", "thumbs_down", "more"],
      };
}

export function toChat(c: ApiChat): ChatConversation {
  return {
    id: String(c.id),
    title: c.title,
    projectId: c.project_id != null ? String(c.project_id) : null,
    pinned: c.pinned,
    updatedAt: c.updated_at,
    messages: (c.messages ?? []).map(toMessage),
    messagesLoaded: Array.isArray(c.messages),
  };
}

// ---- endpoints -----------------------------------------------------------

export const api = {
  /** Sign in with the app password (sets a session cookie). */
  login: (email: string, password: string) =>
    request<void>("/auth/login", { method: "POST", body: json({ email, password }) }),
  signup: (name: string, email: string, password: string) =>
    request<void>("/auth/signup", { method: "POST", body: json({ name, email, password }) }),
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  /** Whether new people may create accounts. */
  authStatus: () => request<{ signup: boolean }>("/auth/status"),
  changePassword: (current: string, next: string) =>
    request<void>("/auth/password", { method: "POST", body: json({ current, next }) }),

  listUsers: () => request<ApiUserSummary[]>("/admin/users"),
  deleteUser: (id: string) => request<void>(`/admin/users/${id}`, { method: "DELETE" }),

  listModels: () => request<ApiModel[]>("/models"),

  getProfile: () => request<ApiProfile>("/profile"),
  updateProfile: (patch: { name?: string; email?: string }) =>
    request<ApiProfile>("/profile", { method: "PATCH", body: json(patch) }),
  /** `image` is a data: URL (resized in the browser), or null to remove the photo. */
  setAvatar: (image: string | null) =>
    request<ApiProfile>("/profile/avatar", {
      method: image ? "PUT" : "DELETE",
      ...(image ? { body: json({ image }) } : {}),
    }),

  listMemories: () => request<ApiMemory[]>("/memories"),
  addMemory: (content: string) =>
    request<ApiMemory>("/memories", { method: "POST", body: json({ content }) }),
  deleteMemory: (id: string) =>
    request<void>(`/memories/${encodeURIComponent(id)}`, { method: "DELETE" }),
  clearMemories: () => request<void>("/memories", { method: "DELETE" }),

  listProjects: () => request<ApiProject[]>("/projects"),
  createProject: (name: string) =>
    request<ApiProject>("/projects", { method: "POST", body: json({ name }) }),
  renameProject: (id: string, name: string) =>
    request<ApiProject>(`/projects/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: json({ name }),
    }),
  deleteProject: (id: string) =>
    request<void>(`/projects/${encodeURIComponent(id)}`, { method: "DELETE" }),

  listChats: () => request<ApiChat[]>("/chats"),
  getChat: (id: string) => request<ApiChat>(`/chats/${encodeURIComponent(id)}`),
  createChat: (title: string, projectId?: string | null) =>
    request<ApiChat>("/chats", {
      method: "POST",
      body: json({ title, project_id: projectId ?? null }),
    }),
  updateChat: (
    id: string,
    patch: { title?: string; project_id?: string | null }
  ) =>
    request<ApiChat>(`/chats/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: json(patch),
    }),
  deleteChat: (id: string) =>
    request<void>(`/chats/${encodeURIComponent(id)}`, { method: "DELETE" }),

  /** Send a message; the reply streams in through `onEvent`. */
  /**
   * Send a message; the reply streams in through `onEvent`.
   * `images` are data: URLs (already resized in the browser).
   */
  sendMessage: (
    chatId: string,
    message: { content: string; model?: string; mode?: ChatMode; images?: string[] },
    onEvent: (event: StreamEvent) => void,
    signal?: AbortSignal
  ) =>
    requestStream(
      `/chats/${encodeURIComponent(chatId)}/messages`,
      message,
      onEvent,
      signal
    ),
  /** Regenerate the last reply; it streams in through `onEvent`. */
  regenerate: (
    chatId: string,
    model: string | undefined,
    onEvent: (event: StreamEvent) => void,
    signal?: AbortSignal
  ) =>
    requestStream(
      `/chats/${encodeURIComponent(chatId)}/regenerate`,
      { model },
      onEvent,
      signal
    ),
  editMessage: (chatId: string, messageId: number, content: string) =>
    request<ApiMessage>(
      `/chats/${encodeURIComponent(chatId)}/messages/${messageId}`,
      { method: "PATCH", body: json({ content }) }
    ),
  deleteMessage: (chatId: string, messageId: number) =>
    request<void>(
      `/chats/${encodeURIComponent(chatId)}/messages/${messageId}`,
      { method: "DELETE" }
    ),
};

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong.";
}
