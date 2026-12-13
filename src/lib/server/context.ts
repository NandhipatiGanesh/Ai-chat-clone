// Decides what the model reads for each reply in one chat:
//
//   system prompt  = Fallen's instructions
//                  + memories about the user (shared by all chats)
//                  + summary of this chat's older messages (if any)
//   history        = the most recent messages of THIS chat that fit the budget
//
// Older messages that no longer fit are folded into the chat's summary by
// updateChatSummary() in memory.ts, after each reply.
import "server-only";
import type { ApiMessage } from "@/lib/api";
import { SYSTEM_PROMPT } from "./ollama";
import type { Memory } from "./store";

/** Budget for recent messages, in (estimated) tokens. */
export const HISTORY_TOKENS = 4000;
/** Never send more than this many recent messages. */
export const HISTORY_MAX_MESSAGES = 40;

/** Rough token count: about 4 characters per token for English text. */
export const estimateTokens = (text: string) => Math.ceil(text.length / 4) + 4;

/**
 * Split a chat's messages into the recent part that is sent to the model
 * and the older part that only reaches it through the summary. The newest
 * message is always included, even if it alone is over budget.
 */
export function splitHistory<T extends Pick<ApiMessage, "role" | "content">>(
  messages: T[],
): { recent: T[]; older: T[] } {
  let used = 0;
  let start = messages.length;
  while (start > 0) {
    const cost = estimateTokens(messages[start - 1].content);
    const count = messages.length - start;
    if (
      count > 0 &&
      (used + cost > HISTORY_TOKENS || count >= HISTORY_MAX_MESSAGES)
    )
      break;
    used += cost;
    start--;
  }
  // Start on a user message so the model never sees a reply without its question.
  while (start < messages.length - 1 && messages[start].role === "assistant") {
    start++;
  }
  return { recent: messages.slice(start), older: messages.slice(0, start) };
}

/** Extra instructions for code mode. */
export const CODE_PROMPT = [
  "You are now helping with code, as a senior software engineer.",
  "- Read the user's code carefully before answering; refer to it by line or function name.",
  "- Explain the cause of a bug before giving the fix.",
  "- Give complete, runnable code in fenced blocks with the language name.",
  "- When changing existing code, show only the changed parts unless asked for the whole file, and say where they go.",
  "- Mention edge cases, security problems or performance issues you notice.",
  "- If something is unclear (language, version, framework), make a sensible assumption and say it.",
].join("\n");

/** Extra instructions when the user attached images. */
export const IMAGE_PROMPT =
  "The user attached one or more images. Look at them carefully and answer about what they actually show. " +
  "If you can't make something out, say so instead of guessing.";

/** Fallen's instructions plus what it should remember. */
export function buildSystemPrompt(
  memories: Memory[],
  summary: string | null,
  extra: string[] = [],
): string {
  const parts = [SYSTEM_PROMPT, ...extra.filter(Boolean)];
  if (memories.length) {
    parts.push(
      [
        "What you remember about the user from earlier chats (use it when it helps;",
        "don't list it unless asked):",
        ...memories.map((m) => `- ${m.content}`),
      ].join("\n"),
    );
  }
  if (summary) {
    parts.push(`Summary of the earlier part of this conversation:\n${summary}`);
  }
  return parts.join("\n\n");
}
