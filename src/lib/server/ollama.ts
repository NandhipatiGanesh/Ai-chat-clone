// Server-only helpers for talking to a local Ollama.
// Ollama's address defaults to http://localhost:11434; override with OLLAMA_URL.
import "server-only";
import type { ApiMessage, ApiModel } from "@/lib/api";
import { HttpError } from "./http";

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";

async function ollamaFetch(pathname: string, init?: RequestInit) {
  try {
    return await fetch(`${OLLAMA_URL}${pathname}`, { ...init, cache: "no-store" });
  } catch {
    throw new HttpError(502, `Can't reach Ollama at ${OLLAMA_URL}. Is it running?`);
  }
}

// Capabilities never change for an installed model, so ask Ollama once.
// Keyed by name + digest so a re-pulled model is looked up again.
const capabilityCache = new Map<string, string[]>();

async function modelCapabilities(name: string, digest: string): Promise<string[]> {
  const key = `${name}@${digest}`;
  const cached = capabilityCache.get(key);
  if (cached) return cached;
  try {
    const res = await ollamaFetch("/api/show", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: name }),
    });
    if (!res.ok) return [];
    const { capabilities = [] } = (await res.json()) as { capabilities?: string[] };
    capabilityCache.set(key, capabilities);
    return capabilities;
  } catch {
    return [];
  }
}

/** Installed models (same list as `ollama list`), with what each can do. */
export async function listModels(): Promise<ApiModel[]> {
  const res = await ollamaFetch("/api/tags");
  if (!res.ok) throw new HttpError(502, `Ollama returned ${res.status}`);
  const { models = [] } = (await res.json()) as {
    models?: { name: string; digest?: string; details?: { parameter_size?: string } }[];
  };
  return Promise.all(
    models.map(async (m) => ({
      id: m.name,
      name: m.name,
      parameter_size: m.details?.parameter_size,
      capabilities: await modelCapabilities(m.name, m.digest ?? ""),
    }))
  );
}

/** Ollama's capability list for one installed model ([] if unknown). */
export async function capabilitiesOf(model: string): Promise<string[]> {
  const models = await listModels();
  return models.find((m) => m.id === model)?.capabilities ?? [];
}

/** The assistant's name and personality, sent to every model. */
export const SYSTEM_PROMPT = [
  "You are Fallen, a friendly and helpful AI assistant.",
  "Your name is Fallen. If someone asks who you are or what your name is, say you are Fallen.",
  "Answer clearly and concisely.",
  "Format answers with Markdown so they are easy to read:",
  "- Use short paragraphs separated by blank lines.",
  "- For steps or several points, use a numbered or bulleted list with each item on its own line.",
  "- Use **bold** for key terms and ## headings only for longer answers.",
  "- Put code in fenced code blocks with the language name, like ```python.",
  "- Use a table when comparing things.",
  "Do not use Markdown for very short replies such as greetings.",
].join("\n");

/** Messages sent to the model; `images` are base64 (vision models only). */
export type History = (Pick<ApiMessage, "role" | "content"> & { images?: string[] })[];
type OllamaMessage = {
  role: "system" | "user" | "assistant";
  content: string;
  images?: string[];
};

const NEWLINE = "\n";

/**
 * How much text the model may read per request, in tokens. Ollama's default
 * is small, so long chats would be cut off silently. Every call uses the
 * same value so Ollama doesn't reload the model between calls.
 */
export const CONTEXT_TOKENS = 8192;

function chatBody(
  model: string,
  messages: OllamaMessage[],
  stream: boolean,
  format?: object
) {
  return JSON.stringify({
    model,
    stream,
    messages,
    options: { num_ctx: CONTEXT_TOKENS },
    ...(format ? { format } : {}),
  });
}

async function checkOk(res: Response) {
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new HttpError(502, `Ollama: ${body.error || res.statusText}`);
  }
}

/**
 * One complete (non-streamed) answer. Used for background jobs such as
 * summarising a chat or picking memories. `format` is an optional JSON
 * schema the answer must follow.
 */
export async function ollamaComplete(
  model: string,
  messages: OllamaMessage[],
  format?: object
): Promise<string> {
  const res = await ollamaFetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: chatBody(model, messages, false, format),
  });
  await checkOk(res);
  const data = (await res.json()) as { message?: { content?: string } };
  return data.message?.content ?? "";
}

/**
 * Start a streamed reply. Resolves once Ollama has accepted the request
 * (so connection errors are thrown here), then yields text pieces as the
 * model writes them. Aborting `signal` stops the model.
 */
export async function ollamaReplyStream(
  model: string,
  systemPrompt: string,
  history: History,
  signal?: AbortSignal
): Promise<AsyncGenerator<string>> {
  const messages: OllamaMessage[] = [
    { role: "system", content: systemPrompt },
    ...history.map((m) => ({
      role: m.role,
      content: m.content,
      ...(m.images?.length ? { images: m.images } : {}),
    })),
  ];
  const res = await ollamaFetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: chatBody(model, messages, true),
    signal,
  });
  await checkOk(res);
  if (!res.body) throw new HttpError(502, "Ollama sent an empty response");
  const reader = res.body.getReader();

  return (async function* () {
    // Ollama streams one JSON object per line.
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline;
      while ((newline = buffer.indexOf(NEWLINE)) !== -1) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (!line) continue;
        const chunk = JSON.parse(line) as {
          message?: { content?: string };
          error?: string;
          done?: boolean;
        };
        if (chunk.error) throw new HttpError(502, `Ollama: ${chunk.error}`);
        if (chunk.message?.content) yield chunk.message.content;
        if (chunk.done) return;
      }
    }
  })();
}
