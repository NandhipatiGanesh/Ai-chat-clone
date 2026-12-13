// Server-only storage for projects, chats and messages, in Postgres (Neon).
//
// Every query uses the driver's tagged template (sql`... ${value}`), which
// sends values as separate parameters, never as part of the SQL text, so
// user input cannot change a query (no SQL injection). Never use sql.unsafe.
//
// Tables are created by `npm run db:setup` (scripts/db-setup.mjs).
import "server-only";
import dns from "node:dns";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { randomUUID } from "node:crypto";
import type { ApiChat, ApiImage, ApiMessage, ApiProject, ApiSource } from "@/lib/api";
import { HttpError } from "./http";
import type { ChatMode, UploadedImage } from "./validate";

let client: NeonQueryFunction<false, false> | null = null;

function db() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new HttpError(500, "Database is not configured (DATABASE_URL missing in .env.local)");
    }
    // Some networks can't reach Neon over IPv6; each request would wait for
    // that to time out before trying IPv4. Prefer IPv4 to keep queries fast.
    dns.setDefaultResultOrder("ipv4first");
    client = neon(url);
  }
  return client;
}

/** Run a query; turn database errors into short, safe messages. */
async function run<T>(query: () => Promise<T>): Promise<T> {
  try {
    return await query();
  } catch (err) {
    if (err instanceof HttpError) throw err;
    const code = (err as { code?: string }).code;
    // Log the details on the server only; the browser gets a short message.
    console.error("[db]", code ?? "", err instanceof Error ? err.message : err);
    if (code === "42P01") {
      throw new HttpError(500, "Database tables are missing. Run: npm run db:setup");
    }
    if (code === "23503") throw new HttpError(400, "That project or chat does not exist");
    if (code === "23514") throw new HttpError(400, "Value is not allowed");
    throw new HttpError(500, "Database error");
  }
}

const iso = (value: unknown) => new Date(value as string).toISOString();

type ChatRow = {
  id: string;
  title: string;
  project_id: string | null;
  pinned: boolean;
  updated_at: string;
};
type MessageRow = {
  id: number;
  role: "user" | "assistant";
  content: string;
  model: string | null;
  sources?: ApiSource[] | null;
  mode?: string | null;
};

/** Where the browser loads an attachment from (GET /api/attachments/:id). */
export const attachmentUrl = (id: string) => `/api/attachments/${id}`;

const toChat = (r: ChatRow): ApiChat => ({
  id: r.id,
  title: r.title,
  project_id: r.project_id,
  pinned: r.pinned,
  updated_at: iso(r.updated_at),
});
const toMessage = (r: MessageRow): ApiMessage => ({
  id: r.id,
  role: r.role,
  content: r.content,
  ...(r.model ? { model: r.model } : {}),
  ...(r.sources?.length ? { sources: r.sources } : {}),
  ...(r.mode && r.mode !== "chat" ? { mode: r.mode as ChatMode } : {}),
});

// ---- projects ---------------------------------------------------------------

export function listProjects(): Promise<ApiProject[]> {
  return run(async () => {
    const rows = await db()`SELECT id, name FROM projects ORDER BY created_at`;
    return rows as ApiProject[];
  });
}

export function createProject(name: string): Promise<ApiProject> {
  return run(async () => {
    const [row] = await db()`INSERT INTO projects (name) VALUES (${name}) RETURNING id, name`;
    return row as ApiProject;
  });
}

export function renameProject(id: string, name: string): Promise<ApiProject | null> {
  return run(async () => {
    const [row] = await db()`
      UPDATE projects SET name = ${name} WHERE id = ${id} RETURNING id, name`;
    return (row as ApiProject) ?? null;
  });
}

/** Deletes the project; its chats and their messages go with it. */
export function deleteProject(id: string): Promise<void> {
  return run(async () => {
    await db()`DELETE FROM projects WHERE id = ${id}`;
  });
}

// ---- chats ------------------------------------------------------------------

export function listChats(): Promise<ApiChat[]> {
  return run(async () => {
    const rows = await db()`
      SELECT id, title, project_id, pinned, updated_at
      FROM chats ORDER BY updated_at DESC`;
    return (rows as ChatRow[]).map(toChat);
  });
}

/** A chat with all its messages, or null. */
export function getChat(id: string): Promise<(ApiChat & { messages: ApiMessage[] }) | null> {
  return run(async () => {
    const [chats, messages, files] = await db().transaction([
      db()`SELECT id, title, project_id, pinned, updated_at FROM chats WHERE id = ${id}`,
      db()`SELECT id, role, content, model, sources, mode
           FROM messages WHERE chat_id = ${id} ORDER BY id`,
      // Only ids here; the image bytes are loaded separately when needed.
      db()`SELECT a.id, a.message_id FROM attachments a
           JOIN messages m ON m.id = a.message_id
           WHERE m.chat_id = ${id} ORDER BY a.message_id, a.position`,
    ]);
    const chat = (chats as ChatRow[])[0];
    if (!chat) return null;
    const images = new Map<number, ApiImage[]>();
    for (const f of files as { id: string; message_id: number }[]) {
      const list = images.get(f.message_id) ?? [];
      list.push({ id: f.id, url: attachmentUrl(f.id) });
      images.set(f.message_id, list);
    }
    return {
      ...toChat(chat),
      messages: (messages as MessageRow[]).map((r) => {
        const m = toMessage(r);
        const own = images.get(r.id);
        return own ? { ...m, images: own } : m;
      }),
    };
  });
}

export function createChat(title: string, projectId: string | null): Promise<ApiChat> {
  return run(async () => {
    const [row] = await db()`
      INSERT INTO chats (title, project_id) VALUES (${title}, ${projectId})
      RETURNING id, title, project_id, pinned, updated_at`;
    return toChat(row as ChatRow);
  });
}

export function updateChat(
  id: string,
  patch: { title?: string; projectId?: string | null }
): Promise<ApiChat | null> {
  return run(async () => {
    const setTitle = patch.title !== undefined;
    const setProject = patch.projectId !== undefined;
    const [row] = await db()`
      UPDATE chats SET
        title      = CASE WHEN ${setTitle} THEN ${patch.title ?? ""} ELSE title END,
        project_id = CASE WHEN ${setProject} THEN ${patch.projectId ?? null}::uuid ELSE project_id END
      WHERE id = ${id}
      RETURNING id, title, project_id, pinned, updated_at`;
    return row ? toChat(row as ChatRow) : null;
  });
}

export function deleteChat(id: string): Promise<void> {
  return run(async () => {
    await db()`DELETE FROM chats WHERE id = ${id}`;
  });
}

// ---- messages ---------------------------------------------------------------

/**
 * Reserve message ids before a reply streams, so the browser can be told
 * the ids up front. Nothing is saved until saveExchange / replaceLastReply.
 */
export function reserveMessageIds(count: number): Promise<number[]> {
  return run(async () => {
    const rows = await db()`
      SELECT nextval(pg_get_serial_sequence('messages', 'id'))::int AS id
      FROM generate_series(1, ${count})`;
    return (rows as { id: number }[]).map((r) => r.id);
  });
}

/** Save a user message and its reply together, and bump the chat's time. */
/**
 * Give uploaded images their ids before saving, so the reply stream can
 * already tell the browser where they will live.
 */
export function planAttachments(images: UploadedImage[]): (UploadedImage & ApiImage)[] {
  return images.map((img) => {
    const id = randomUUID();
    return { ...img, id, url: attachmentUrl(id) };
  });
}

/** Save the user's message (with its images) and the reply together. */
export function saveExchange(
  chatId: string,
  user: ApiMessage,
  reply: ApiMessage,
  images: (UploadedImage & ApiImage)[] = []
): Promise<void> {
  return run(async () => {
    await db().transaction([
      db()`INSERT INTO messages (id, chat_id, role, content, mode)
           VALUES (${user.id}, ${chatId}, 'user', ${user.content}, ${user.mode ?? "chat"})`,
      ...images.map(
        (img, position) =>
          db()`INSERT INTO attachments (id, message_id, mime, data, position)
               VALUES (${img.id}, ${user.id}, ${img.mime},
                       decode(${img.data.toString("base64")}, 'base64'), ${position})`
      ),
      db()`INSERT INTO messages (id, chat_id, role, content, model, sources)
           VALUES (${reply.id}, ${chatId}, 'assistant', ${reply.content}, ${reply.model ?? null},
                   ${reply.sources?.length ? JSON.stringify(reply.sources) : null}::jsonb)`,
      db()`UPDATE chats SET updated_at = now() WHERE id = ${chatId}`,
    ]);
  });
}

/** Base64 image data for some messages, for sending to a vision model. */
export function loadImages(messageIds: number[]): Promise<Map<number, string[]>> {
  return run(async () => {
    const out = new Map<number, string[]>();
    if (!messageIds.length) return out;
    const rows = await db()`
      SELECT message_id, encode(data, 'base64') AS b64 FROM attachments
      WHERE message_id = ANY(${messageIds}::int[]) ORDER BY message_id, position`;
    for (const r of rows as { message_id: number; b64: string }[]) {
      const list = out.get(r.message_id) ?? [];
      list.push(r.b64.replace(/\s+/g, ""));
      out.set(r.message_id, list);
    }
    return out;
  });
}

/** One attachment's type and bytes, or null if there is none with that id. */
export function getAttachment(id: string): Promise<{ mime: string; data: Buffer } | null> {
  return run(async () => {
    const [row] = await db()`
      SELECT mime, encode(data, 'base64') AS b64 FROM attachments WHERE id = ${id}`;
    if (!row) return null;
    const r = row as { mime: string; b64: string };
    return { mime: r.mime, data: Buffer.from(r.b64.replace(/\s+/g, ""), "base64") };
  });
}

/** Replace the chat's last assistant message with a new one. */
export function replaceLastReply(chatId: string, reply: ApiMessage): Promise<void> {
  return run(async () => {
    await db().transaction([
      db()`DELETE FROM messages WHERE id = (
             SELECT id FROM messages
             WHERE chat_id = ${chatId} AND role = 'assistant'
             ORDER BY id DESC LIMIT 1)`,
      db()`INSERT INTO messages (id, chat_id, role, content, model, sources)
           VALUES (${reply.id}, ${chatId}, 'assistant', ${reply.content}, ${reply.model ?? null},
                   ${reply.sources?.length ? JSON.stringify(reply.sources) : null}::jsonb)`,
      db()`UPDATE chats SET updated_at = now() WHERE id = ${chatId}`,
    ]);
  });
}

export function editMessage(
  chatId: string,
  messageId: number,
  content: string
): Promise<ApiMessage | null> {
  return run(async () => {
    const [row] = await db()`
      UPDATE messages SET content = ${content}
      WHERE id = ${messageId} AND chat_id = ${chatId}
      RETURNING id, role, content, model`;
    return row ? toMessage(row as MessageRow) : null;
  });
}

export function deleteMessage(chatId: string, messageId: number): Promise<void> {
  return run(async () => {
    await db()`DELETE FROM messages WHERE id = ${messageId} AND chat_id = ${chatId}`;
  });
}

// ---- chat memory (running summary) --------------------------------------------

export interface ChatSummary {
  summary: string | null;
  /** Id of the last message the summary covers (0 = none). */
  upto: number;
}

export function getChatSummary(chatId: string): Promise<ChatSummary> {
  return run(async () => {
    const [row] = await db()`SELECT summary, summary_upto FROM chats WHERE id = ${chatId}`;
    const r = row as { summary: string | null; summary_upto: number } | undefined;
    return { summary: r?.summary ?? null, upto: r?.summary_upto ?? 0 };
  });
}

export function setChatSummary(chatId: string, summary: string, upto: number): Promise<void> {
  return run(async () => {
    await db()`
      UPDATE chats SET summary = ${summary}, summary_upto = ${upto}
      WHERE id = ${chatId}`;
  });
}

// ---- memory across chats --------------------------------------------------------

export interface Memory {
  id: string;
  content: string;
  created_at: string;
}

export const MAX_MEMORIES = 100;

export function listMemories(): Promise<Memory[]> {
  return run(async () => {
    const rows = await db()`
      SELECT id, content, created_at FROM memories ORDER BY created_at
      LIMIT ${MAX_MEMORIES}`;
    return (rows as Memory[]).map((m) => ({ ...m, created_at: iso(m.created_at) }));
  });
}

export function addMemory(content: string, sourceChatId: string | null): Promise<Memory> {
  return run(async () => {
    const [row] = await db()`
      INSERT INTO memories (content, source_chat_id) VALUES (${content}, ${sourceChatId})
      RETURNING id, content, created_at`;
    const m = row as Memory;
    return { ...m, created_at: iso(m.created_at) };
  });
}

export function deleteMemory(id: string): Promise<void> {
  return run(async () => {
    await db()`DELETE FROM memories WHERE id = ${id}`;
  });
}

export function clearMemories(): Promise<void> {
  return run(async () => {
    await db()`DELETE FROM memories`;
  });
}
