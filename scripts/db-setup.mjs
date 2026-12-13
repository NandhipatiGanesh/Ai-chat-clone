// Creates the database tables, then copies chats from the old data/db.json
// file (if it exists). Safe to run more than once.
//
//   npm run db:setup
//
// Reads DATABASE_URL from .env.local.
import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url || !url.startsWith("postgres")) {
  console.error("DATABASE_URL is missing. Put your Neon connection string in .env.local.");
  process.exit(1);
}
const sql = neon(url);

// ---- schema ----------------------------------------------------------------
// Deleting a project deletes its chats; deleting a chat deletes its messages.
await sql`
  CREATE TABLE IF NOT EXISTS projects (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name        text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
    created_at  timestamptz NOT NULL DEFAULT now()
  )`;
await sql`
  CREATE TABLE IF NOT EXISTS chats (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title       text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
    project_id  uuid REFERENCES projects(id) ON DELETE CASCADE,
    pinned      boolean NOT NULL DEFAULT false,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
  )`;
await sql`
  CREATE TABLE IF NOT EXISTS messages (
    id          serial PRIMARY KEY,
    chat_id     uuid NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    role        text NOT NULL CHECK (role IN ('user', 'assistant')),
    content     text NOT NULL,
    model       text,
    created_at  timestamptz NOT NULL DEFAULT now()
  )`;
await sql`CREATE INDEX IF NOT EXISTS messages_chat_id_idx ON messages (chat_id, id)`;
await sql`CREATE INDEX IF NOT EXISTS chats_updated_at_idx ON chats (updated_at DESC)`;

// Chat memory: a running summary of the older part of a long chat.
// summary_upto is the id of the last message the summary covers.
await sql`ALTER TABLE chats ADD COLUMN IF NOT EXISTS summary text`;
await sql`ALTER TABLE chats ADD COLUMN IF NOT EXISTS summary_upto integer NOT NULL DEFAULT 0`;

// Memory across chats: short facts about the user, used in every chat.
await sql`
  CREATE TABLE IF NOT EXISTS memories (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    content         text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 300),
    source_chat_id  uuid REFERENCES chats(id) ON DELETE SET NULL,
    created_at      timestamptz NOT NULL DEFAULT now()
  )`;
// Web search: the sources a reply used, as [{title, url}].
// mode: how the user's message was sent ("chat", "web", "news" or "code").
await sql`ALTER TABLE messages ADD COLUMN IF NOT EXISTS sources jsonb`;
await sql`ALTER TABLE messages ADD COLUMN IF NOT EXISTS mode text`;

// Images attached to a user message. Checked on upload (type and size).
await sql`
  CREATE TABLE IF NOT EXISTS attachments (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id  integer NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    mime        text NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp', 'image/gif')),
    data        bytea NOT NULL CHECK (octet_length(data) <= 3000000),
    position    smallint NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now()
  )`;
await sql`CREATE INDEX IF NOT EXISTS attachments_message_id_idx ON attachments (message_id, position)`;
// ---- people ------------------------------------------------------------------
// Each person has an account; their projects, chats and memories are theirs only.
// Passwords are stored as scrypt hashes, never as text.
// session_version goes up to sign a person out everywhere (password change).
await sql`
  CREATE TABLE IF NOT EXISTS users (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email            text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 200 AND email = lower(email)),
    name             text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
    password_hash    text NOT NULL,
    is_admin         boolean NOT NULL DEFAULT false,
    session_version  integer NOT NULL DEFAULT 1,
    avatar_mime      text CHECK (avatar_mime IN ('image/jpeg', 'image/png', 'image/webp')),
    avatar           bytea CHECK (avatar IS NULL OR octet_length(avatar) <= 500000),
    created_at       timestamptz NOT NULL DEFAULT now(),
    updated_at       timestamptz NOT NULL DEFAULT now()
  )`;
await sql`CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users (email)`;
// Only one admin: the first person to sign up.
await sql`CREATE UNIQUE INDEX IF NOT EXISTS users_one_admin_idx ON users (is_admin) WHERE is_admin`;

// Owner of each project, chat and memory. Deleting a person deletes their data.
// Rows from before accounts existed have no owner; the first person to sign up gets them.
for (const table of ["projects", "chats", "memories"]) {
  await sql.query(
    `ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES users(id) ON DELETE CASCADE`
  );
  await sql.query(`CREATE INDEX IF NOT EXISTS ${table}_user_id_idx ON ${table} (user_id)`);
}
// The single-person profile table from before accounts is no longer used.
await sql`DROP TABLE IF EXISTS profile`;
console.log("Tables ready: users, projects, chats, messages, memories, attachments.");

// ---- import the old JSON file ---------------------------------------------
const file = path.join(process.cwd(), "data", "db.json");
if (!fs.existsSync(file)) {
  console.log("No data/db.json to import.");
  process.exit(0);
}
const db = JSON.parse(fs.readFileSync(file, "utf8"));
let projects = 0;
let chats = 0;
let messages = 0;

for (const p of db.projects ?? []) {
  const rows = await sql`
    INSERT INTO projects (id, name, created_at)
    VALUES (${p.id}, ${p.name}, ${p.created_at ?? new Date().toISOString()})
    ON CONFLICT (id) DO NOTHING
    RETURNING id`;
  projects += rows.length;
}

for (const c of db.chats ?? []) {
  const rows = await sql`
    INSERT INTO chats (id, title, project_id, updated_at)
    VALUES (${c.id}, ${String(c.title).slice(0, 200) || "Chat"}, ${c.project_id ?? null},
            ${c.updated_at ?? new Date().toISOString()})
    ON CONFLICT (id) DO NOTHING
    RETURNING id`;
  if (!rows.length) continue; // already imported
  chats++;
  for (const m of c.messages ?? []) {
    await sql`
      INSERT INTO messages (chat_id, role, content, model)
      VALUES (${c.id}, ${m.role}, ${m.content}, ${m.model ?? null})`;
    messages++;
  }
}
console.log(`Imported ${projects} projects, ${chats} chats, ${messages} messages from data/db.json.`);
