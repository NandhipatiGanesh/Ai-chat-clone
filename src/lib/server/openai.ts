// Models from any OpenAI-compatible API, e.g. Google Gemini's free tier,
// Groq or OpenRouter. Used instead of Ollama when AI_BASE_URL is set.
//
//   AI_BASE_URL  e.g. https://generativelanguage.googleapis.com/v1beta/openai
//   AI_API_KEY   the provider's key. Only sent to AI_BASE_URL, never to the browser.
//   AI_MODELS    comma-separated model ids to offer, in order (first = default)
import "server-only";
import { HttpError } from "./errors";

export const AI_BASE_URL = (process.env.AI_BASE_URL ?? "").replace(/\/+$/, "");
export const USE_OPENAI = AI_BASE_URL !== "";

/** Short name of the provider for error messages ("Gemini", "Groq", ...). */
function providerName(): string {
  try {
    const host = new URL(AI_BASE_URL).hostname;
    if (host.includes("googleapis")) return "Gemini";
    if (host.includes("groq")) return "Groq";
    if (host.includes("openrouter")) return "OpenRouter";
    if (host === "localhost" || host === "127.0.0.1") return "The AI server";
    return host;
  } catch {
    return "AI provider";
  }
}

export const aiModelIds = () =>
  (process.env.AI_MODELS ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

type Part = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
export type OpenAIMessage = {
  role: "system" | "user" | "assistant";
  content: string | Part[];
};

/** The image type from the first bytes of base64 data (images are checked on upload). */
function mimeOf(b64: string): string {
  if (b64.startsWith("/9j/")) return "image/jpeg";
  if (b64.startsWith("iVBOR")) return "image/png";
  if (b64.startsWith("UklGR")) return "image/webp";
  if (b64.startsWith("R0lGO")) return "image/gif";
  return "image/jpeg";
}

/** A chat message in OpenAI's format; images become data: URLs. */
export function toOpenAI(m: {
  role: "system" | "user" | "assistant";
  content: string;
  images?: string[];
}): OpenAIMessage {
  if (!m.images?.length) return { role: m.role, content: m.content };
  return {
    role: m.role,
    content: [
      { type: "text", text: m.content },
      ...m.images.map(
        (b64): Part => ({ type: "image_url", image_url: { url: `data:${mimeOf(b64)};base64,${b64}` } })
      ),
    ],
  };
}

async function post(body: object, signal?: AbortSignal): Promise<Response> {
  const key = process.env.AI_API_KEY;
  let res: Response;
  try {
    res = await fetch(`${AI_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(key ? { Authorization: `Bearer ${key}` } : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new HttpError(502, `Can't reach ${providerName()} right now.`);
  }
  if (res.ok) return res;

  // Errors come as {error:{message}} or [{error:{message}}] depending on the provider.
  const data = (await res.json().catch(() => null)) as unknown;
  const first = Array.isArray(data) ? data[0] : data;
  const message =
    (first as { error?: { message?: string } } | null)?.error?.message ?? res.statusText;
  console.error(`[ai] ${res.status}: ${message}`);
  if (res.status === 429) {
    throw new HttpError(
      429,
      `${providerName()}'s free limit was reached. Wait a minute and try again, or pick another model.`
    );
  }
  if (res.status === 401 || res.status === 403) {
    throw new HttpError(502, `${providerName()} rejected the API key. Check AI_API_KEY.`);
  }
  if (res.status === 404) {
    throw new HttpError(502, `${providerName()} doesn't have that model. Check AI_MODELS.`);
  }
  throw new HttpError(502, `${providerName()}: ${message.slice(0, 300)}`);
}

/** One complete (non-streamed) answer. */
export async function openaiComplete(model: string, messages: OpenAIMessage[]): Promise<string> {
  const res = await post({ model, messages, stream: false });
  const data = (await res.json()) as { choices?: { message?: { content?: string | null } }[] };
  return data.choices?.[0]?.message?.content ?? "";
}

/**
 * Start a streamed reply (server-sent events). Resolves once the provider
 * has accepted the request, then yields text pieces as the model writes.
 */
export async function openaiStream(
  model: string,
  messages: OpenAIMessage[],
  signal?: AbortSignal
): Promise<AsyncGenerator<string>> {
  const res = await post({ model, messages, stream: true }, signal);
  if (!res.body) throw new HttpError(502, `${providerName()} sent an empty response`);
  const reader = res.body.getReader();

  return (async function* () {
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline;
      while ((newline = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (payload === "[DONE]") return;
        let chunk: {
          choices?: { delta?: { content?: string | null } }[];
          error?: { message?: string };
        };
        try {
          chunk = JSON.parse(payload);
        } catch {
          continue;
        }
        if (chunk.error) {
          throw new HttpError(502, `${providerName()}: ${chunk.error.message ?? "error"}`);
        }
        const text = chunk.choices?.[0]?.delta?.content;
        if (text) yield text;
      }
    }
  })();
}
