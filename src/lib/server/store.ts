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
import type {
  ApiChat,
  ApiImage,
  ApiMessage,
  ApiProfile,
  ApiProject,
  ApiSource,
  ApiUserSummary,
} from "@/lib/api";
import { HttpError } from "./errors";
import type { ChatMode, UploadedImage } from "./validate";

let client: NeonQueryFunction<false, false> | null = null;

function db() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new HttpError(
        500,
        "Database is not configured (DATABASE_URL missing in .env.local)",
      );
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
      throw new HttpError(
        500,
        "Database tables are missing. Run: npm run db:setup",
      );
    }
    if (code === "23503")
      throw new HttpError(400, "That project or chat does not exist");
    if (code === "23505")
      throw new HttpError(409, "That email already has an account");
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

export function listProjects(userId: string): Promise<ApiProject[]> {
  return run(async () => {
    const rows = await db()`
      SELECT id, name FROM projects WHERE user_id = ${userId} ORDER BY created_at`;
    return rows as ApiProject[];
  });
}

export function createProject(
  userId: string,
  name: string,
): Promise<ApiProject> {
  return run(async () => {
    const [row] = await db()`
      INSERT INTO projects (name, user_id) VALUES (${name}, ${userId}) RETURNING id, name`;
    return row as ApiProject;
  });
}

export function renameProject(
  userId: string,
  id: string,
  name: string,
): Promise<ApiProject | null> {
  return run(async () => {
    const [row] = await db()`
      UPDATE projects SET name = ${name} WHERE id = ${id} AND user_id = ${userId}
      RETURNING id, name`;
    return (row as ApiProject) ?? null;
  });
}

/** Deletes the project; its chats and their messages go with it. */
export function deleteProject(userId: string, id: string): Promise<void> {
  return run(async () => {
    await db()`DELETE FROM projects WHERE id = ${id} AND user_id = ${userId}`;
  });
}

// ---- chats ------------------------------------------------------------------

export function listChats(userId: string): Promise<ApiChat[]> {
  return run(async () => {
    const rows = await db()`
      SELECT id, title, project_id, pinned, updated_at
      FROM chats WHERE user_id = ${userId} ORDER BY updated_at DESC`;
    return (rows as ChatRow[]).map(toChat);
  });
}

/** A chat with all its messages, or null. */
export function getChat(
  userId: string,
  id: string,
): Promise<(ApiChat & { messages: ApiMessage[] }) | null> {
  return run(async () => {
    // Messages and images are read only if the chat is this person's
    // (the first query returns no chat otherwise, and nothing is returned).
    const [chats, messages, files] = await db().transaction([
      db()`SELECT id, title, project_id, pinned, updated_at FROM chats
           WHERE id = ${id} AND user_id = ${userId}`,
      db()`SELECT m.id, m.role, m.content, m.model, m.sources, m.mode
           FROM messages m JOIN chats c ON c.id = m.chat_id
           WHERE m.chat_id = ${id} AND c.user_id = ${userId} ORDER BY m.id`,
      // Only ids here; the image bytes are loaded separately when needed.
      db()`SELECT a.id, a.message_id FROM attachments a
           JOIN messages m ON m.id = a.message_id
           JOIN chats c ON c.id = m.chat_id
           WHERE m.chat_id = ${id} AND c.user_id = ${userId} ORDER BY a.message_id, a.position`,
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

export function createChat(
  userId: string,
  title: string,
  projectId: string | null,
): Promise<ApiChat> {
  return run(async () => {
    // A chat can only go into one of this person's own projects.
    const [row] = await db()`
      INSERT INTO chats (title, project_id, user_id)
      SELECT ${title}, ${projectId}::uuid, ${userId}
      WHERE ${projectId}::uuid IS NULL
         OR EXISTS (SELECT 1 FROM projects WHERE id = ${projectId}::uuid AND user_id = ${userId})
      RETURNING id, title, project_id, pinned, updated_at`;
    if (!row) throw new HttpError(400, "That project does not exist");
    return toChat(row as ChatRow);
  });
}

export function updateChat(
  userId: string,
  id: string,
  patch: { title?: string; projectId?: string | null },
): Promise<ApiChat | null> {
  return run(async () => {
    const setTitle = patch.title !== undefined;
    const setProject = patch.projectId !== undefined;
    const [row] = await db()`
      UPDATE chats SET
        title      = CASE WHEN ${setTitle} THEN ${patch.title ?? ""} ELSE title END,
        project_id = CASE WHEN ${setProject} THEN ${patch.projectId ?? null}::uuid ELSE project_id END
      WHERE id = ${id} AND user_id = ${userId}
        AND (NOT ${setProject} OR ${patch.projectId ?? null}::uuid IS NULL OR EXISTS (
          SELECT 1 FROM projects WHERE id = ${patch.projectId ?? null}::uuid AND user_id = ${userId}))
      RETURNING id, title, project_id, pinned, updated_at`;
    return row ? toChat(row as ChatRow) : null;
  });
}

export function deleteChat(userId: string, id: string): Promise<void> {
  return run(async () => {
    await db()`DELETE FROM chats WHERE id = ${id} AND user_id = ${userId}`;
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
export function planAttachments(
  images: UploadedImage[],
): (UploadedImage & ApiImage)[] {
  return images.map((img) => {
    const id = randomUUID();
    return { ...img, id, url: attachmentUrl(id) };
  });
}

/**
 * Save the user's message (with its images) and the reply together.
 * The route must have loaded the chat with getChat(userId, chatId) first,
 * which proves it belongs to this person.
 */
export function saveExchange(
  chatId: string,
  user: ApiMessage,
  reply: ApiMessage,
  images: (UploadedImage & ApiImage)[] = [],
): Promise<void> {
  return run(async () => {
    await db().transaction([
      db()`INSERT INTO messages (id, chat_id, role, content, mode)
           VALUES (${user.id}, ${chatId}, 'user', ${user.content}, ${user.mode ?? "chat"})`,
      ...images.map(
        (img, position) =>
          db()`INSERT INTO attachments (id, message_id, mime, data, position)
               VALUES (${img.id}, ${user.id}, ${img.mime},
                       decode(${img.data.toString("base64")}, 'base64'), ${position})`,
      ),
      db()`INSERT INTO messages (id, chat_id, role, content, model, sources)
           VALUES (${reply.id}, ${chatId}, 'assistant', ${reply.content}, ${reply.model ?? null},
                   ${reply.sources?.length ? JSON.stringify(reply.sources) : null}::jsonb)`,
      db()`UPDATE chats SET updated_at = now() WHERE id = ${chatId}`,
    ]);
  });
}

/** Base64 image data for some messages, for sending to a vision model. */
export function loadImages(
  userId: string,
  messageIds: number[],
): Promise<Map<number, string[]>> {
  return run(async () => {
    const out = new Map<number, string[]>();
    if (!messageIds.length) return out;
    const rows = await db()`
      SELECT a.message_id, encode(a.data, 'base64') AS b64 FROM attachments a
      JOIN messages m ON m.id = a.message_id JOIN chats c ON c.id = m.chat_id
      WHERE a.message_id = ANY(${messageIds}::int[]) AND c.user_id = ${userId}
      ORDER BY a.message_id, a.position`;
    for (const r of rows as { message_id: number; b64: string }[]) {
      const list = out.get(r.message_id) ?? [];
      list.push(r.b64.replace(/\s+/g, ""));
      out.set(r.message_id, list);
    }
    return out;
  });
}

/** One attachment's type and bytes, or null if there is none with that id. */
export function getAttachment(
  userId: string,
  id: string,
): Promise<{ mime: string; data: Buffer } | null> {
  return run(async () => {
    const [row] = await db()`
      SELECT a.mime, encode(a.data, 'base64') AS b64 FROM attachments a
      JOIN messages m ON m.id = a.message_id JOIN chats c ON c.id = m.chat_id
      WHERE a.id = ${id} AND c.user_id = ${userId}`;
    if (!row) return null;
    const r = row as { mime: string; b64: string };
    return {
      mime: r.mime,
      data: Buffer.from(r.b64.replace(/\s+/g, ""), "base64"),
    };
  });
}

/** Replace the chat's last assistant message (route checks the chat with getChat first). */
export function replaceLastReply(
  chatId: string,
  reply: ApiMessage,
): Promise<void> {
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
  userId: string,
  chatId: string,
  messageId: number,
  content: string,
): Promise<ApiMessage | null> {
  return run(async () => {
    const [row] = await db()`
      UPDATE messages SET content = ${content}
      WHERE id = ${messageId} AND chat_id = ${chatId}
        AND chat_id IN (SELECT id FROM chats WHERE user_id = ${userId})
      RETURNING id, role, content, model`;
    return row ? toMessage(row as MessageRow) : null;
  });
}

export function deleteMessage(
  userId: string,
  chatId: string,
  messageId: number,
): Promise<void> {
  return run(async () => {
    await db()`
      DELETE FROM messages WHERE id = ${messageId} AND chat_id = ${chatId}
        AND chat_id IN (SELECT id FROM chats WHERE user_id = ${userId})`;
  });
}

// ---- chat memory (running summary) --------------------------------------------

export interface ChatSummary {
  summary: string | null;
  /** Id of the last message the summary covers (0 = none). */
  upto: number;
}

export function getChatSummary(
  userId: string,
  chatId: string,
): Promise<ChatSummary> {
  return run(async () => {
    const [row] = await db()`
      SELECT summary, summary_upto FROM chats WHERE id = ${chatId} AND user_id = ${userId}`;
    const r = row as
      { summary: string | null; summary_upto: number } | undefined;
    return { summary: r?.summary ?? null, upto: r?.summary_upto ?? 0 };
  });
}

export function setChatSummary(
  userId: string,
  chatId: string,
  summary: string,
  upto: number,
): Promise<void> {
  return run(async () => {
    await db()`
      UPDATE chats SET summary = ${summary}, summary_upto = ${upto}
      WHERE id = ${chatId} AND user_id = ${userId}`;
  });
}

// ---- memory across chats --------------------------------------------------------

export interface Memory {
  id: string;
  content: string;
  created_at: string;
}

export const MAX_MEMORIES = 100;

export function listMemories(userId: string): Promise<Memory[]> {
  return run(async () => {
    const rows = await db()`
      SELECT id, content, created_at FROM memories WHERE user_id = ${userId} ORDER BY created_at
      LIMIT ${MAX_MEMORIES}`;
    return (rows as Memory[]).map((m) => ({
      ...m,
      created_at: iso(m.created_at),
    }));
  });
}

export function addMemory(
  userId: string,
  content: string,
  sourceChatId: string | null,
): Promise<Memory> {
  return run(async () => {
    const [row] = await db()`
      INSERT INTO memories (content, source_chat_id, user_id)
      VALUES (${content}, ${sourceChatId}, ${userId})
      RETURNING id, content, created_at`;
    const m = row as Memory;
    return { ...m, created_at: iso(m.created_at) };
  });
}

export function deleteMemory(userId: string, id: string): Promise<void> {
  return run(async () => {
    await db()`DELETE FROM memories WHERE id = ${id} AND user_id = ${userId}`;
  });
}

export function clearMemories(userId: string): Promise<void> {
  return run(async () => {
    await db()`DELETE FROM memories WHERE user_id = ${userId}`;
  });
}

// ---- people (accounts, profile, admin) ---------------------------------------

export interface SessionUser {
  id: string;
  isAdmin: boolean;
  version: number;
}

type UserRow = {
  id: string;
  name: string;
  email: string;
  is_admin: boolean;
  has_avatar: boolean;
  updated_at: unknown;
};

const toProfile = (r: UserRow): ApiProfile => ({
  name: r.name,
  email: r.email,
  is_admin: r.is_admin,
  // The timestamp makes the browser load a new photo after it changes.
  avatar_url: r.has_avatar
    ? `/api/profile/avatar?v=${new Date(r.updated_at as string).getTime()}`
    : null,
});

/** The person a session belongs to, if they still exist and it isn't outdated. */
export function getSessionUser(claims: {
  userId: string;
  version: number;
}): Promise<SessionUser | null> {
  return run(async () => {
    const [row] = await db()`
      SELECT id, is_admin, session_version FROM users
      WHERE id = ${claims.userId} AND session_version = ${claims.version}`;
    if (!row) return null;
    const r = row as { id: string; is_admin: boolean; session_version: number };
    return { id: r.id, isAdmin: r.is_admin, version: r.session_version };
  });
}

/**
 * Create an account. The very first person becomes the admin and gets any
 * chats, projects and memories made before accounts existed.
 */
export function createUser(u: {
  email: string;
  name: string;
  passwordHash: string;
}): Promise<SessionUser> {
  return run(async () => {
    const id = randomUUID();
    const [inserted] = await db().transaction([
      db()`
        INSERT INTO users (id, email, name, password_hash, is_admin)
        VALUES (${id}, ${u.email}, ${u.name}, ${u.passwordHash},
                NOT EXISTS (SELECT 1 FROM users))
        RETURNING is_admin, session_version`,
      db()`UPDATE projects SET user_id = ${id}
           WHERE user_id IS NULL AND (SELECT is_admin FROM users WHERE id = ${id})`,
      db()`UPDATE chats SET user_id = ${id}
           WHERE user_id IS NULL AND (SELECT is_admin FROM users WHERE id = ${id})`,
      db()`UPDATE memories SET user_id = ${id}
           WHERE user_id IS NULL AND (SELECT is_admin FROM users WHERE id = ${id})`,
    ]);
    const r = (inserted as { is_admin: boolean; session_version: number }[])[0];
    return { id, isAdmin: r.is_admin, version: r.session_version };
  });
}

/** Look up an account by email, for signing in. */
export function findUserByEmail(
  email: string,
): Promise<{ id: string; passwordHash: string; version: number } | null> {
  return run(async () => {
    const [row] = await db()`
      SELECT id, password_hash, session_version FROM users WHERE email = ${email}`;
    if (!row) return null;
    const r = row as {
      id: string;
      password_hash: string;
      session_version: number;
    };
    return {
      id: r.id,
      passwordHash: r.password_hash,
      version: r.session_version,
    };
  });
}

export function getPasswordHash(userId: string): Promise<string | null> {
  return run(async () => {
    const [row] =
      await db()`SELECT password_hash FROM users WHERE id = ${userId}`;
    return (
      (row as { password_hash: string } | undefined)?.password_hash ?? null
    );
  });
}

/** Set a new password and sign out every other session. Returns the new session version. */
export function setPassword(
  userId: string,
  passwordHash: string,
): Promise<number> {
  return run(async () => {
    const [row] = await db()`
      UPDATE users SET password_hash = ${passwordHash},
        session_version = session_version + 1, updated_at = now()
      WHERE id = ${userId} RETURNING session_version`;
    if (!row) throw new HttpError(401, "Please sign in");
    return (row as { session_version: number }).session_version;
  });
}

export function getProfile(userId: string): Promise<ApiProfile> {
  return run(async () => {
    const [row] = await db()`
      SELECT id, name, email, is_admin, avatar IS NOT NULL AS has_avatar, updated_at
      FROM users WHERE id = ${userId}`;
    if (!row) throw new HttpError(401, "Please sign in");
    return toProfile(row as UserRow);
  });
}

export function updateProfile(
  userId: string,
  patch: { name?: string; email?: string },
): Promise<ApiProfile> {
  return run(async () => {
    const [row] = await db()`
      UPDATE users SET
        name = COALESCE(${patch.name ?? null}, name),
        email = COALESCE(${patch.email ?? null}, email),
        updated_at = now()
      WHERE id = ${userId}
      RETURNING id, name, email, is_admin, avatar IS NOT NULL AS has_avatar, updated_at`;
    if (!row) throw new HttpError(401, "Please sign in");
    return toProfile(row as UserRow);
  });
}

/** Save a new profile photo, or remove it (null). */
export function setAvatar(
  userId: string,
  image: { mime: string; data: Buffer } | null,
): Promise<ApiProfile> {
  return run(async () => {
    const [row] = await db()`
      UPDATE users SET
        avatar_mime = ${image?.mime ?? null},
        avatar = CASE WHEN ${!!image}
                      THEN decode(${image?.data.toString("base64") ?? ""}, 'base64') ELSE NULL END,
        updated_at = now()
      WHERE id = ${userId}
      RETURNING id, name, email, is_admin, avatar IS NOT NULL AS has_avatar, updated_at`;
    if (!row) throw new HttpError(401, "Please sign in");
    return toProfile(row as UserRow);
  });
}

export function getAvatar(
  userId: string,
): Promise<{ mime: string; data: Buffer } | null> {
  return run(async () => {
    const [row] = await db()`
      SELECT avatar_mime AS mime, encode(avatar, 'base64') AS b64 FROM users
      WHERE id = ${userId} AND avatar IS NOT NULL`;
    if (!row) return null;
    const r = row as { mime: string; b64: string };
    return {
      mime: r.mime,
      data: Buffer.from(r.b64.replace(/\s+/g, ""), "base64"),
    };
  });
}

/** Everyone with an account, for the admin's Users page. */
export function listUsers(): Promise<ApiUserSummary[]> {
  return run(async () => {
    const rows = await db()`
      SELECT u.id, u.name, u.email, u.is_admin, u.created_at,
             (SELECT count(*) FROM chats c WHERE c.user_id = u.id)::int AS chats,
             (SELECT max(c.updated_at) FROM chats c WHERE c.user_id = u.id) AS last_active
      FROM users u ORDER BY u.created_at`;
    return (
      rows as (Omit<ApiUserSummary, "created_at" | "last_active"> & {
        created_at: unknown;
        last_active: unknown;
      })[]
    ).map((r) => ({
      ...r,
      created_at: iso(r.created_at),
      last_active: r.last_active ? iso(r.last_active) : null,
    }));
  });
}

/** Delete a person and everything of theirs. The admin can't be deleted. */
export function deleteUser(id: string): Promise<boolean> {
  return run(async () => {
    const rows =
      await db()`DELETE FROM users WHERE id = ${id} AND NOT is_admin RETURNING id`;
    return rows.length > 0;
  });
}
