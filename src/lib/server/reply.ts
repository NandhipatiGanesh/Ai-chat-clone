// Shared by "send message" and "regenerate": picks the model, prepares the
// history (with images when the model can see them), runs a web search when
// asked, and streams the model's answer.
import "server-only";
import type { ApiMessage, ApiSource, StreamEvent } from "@/lib/api";
import { describeModel } from "@/data/modelInfo";
import { CODE_PROMPT, IMAGE_PROMPT, buildSystemPrompt } from "./context";
import { HttpError } from "./errors";
import { listModels, ollamaReplyStream, type History } from "./ollama";
import { loadImages, type Memory } from "./store";
import type { ChatMode } from "./validate";
import { resultsPrompt, searchQueryFor, webSearch } from "./websearch";

/** Images are expensive for small models: only the latest few are sent as pictures. */
const MAX_IMAGE_MESSAGES = 2;

const friendly = (id: string) => describeModel(id).label;

/**
 * The model to answer with. If the message has images and the chosen model
 * can't see, switch to an installed model that can, and say so.
 */
export async function chooseModel(
  requested: string | undefined,
  needsVision: boolean,
): Promise<{ model: string; canSee: boolean; notice?: string }> {
  const models = await listModels();
  if (!models.length) {
    throw new HttpError(
      502,
      "No models available. Install an Ollama model, or set AI_MODELS.",
    );
  }
  const chosen =
    models.find((m) => m.id === requested) ??
    (requested ? undefined : models[0]);
  const model = chosen?.id ?? requested ?? models[0].id;
  const canSee = !!chosen?.capabilities.includes("vision");
  if (!needsVision || canSee) return { model, canSee };

  const vision = models.find((m) => m.capabilities.includes("vision"));
  if (!vision) {
    throw new HttpError(
      400,
      "None of the available models can read images. Add one that can (e.g. gemma3:4b or a Gemini model).",
    );
  }
  return {
    model: vision.id,
    canSee: true,
    notice: `${friendly(model)} can't read images, so ${friendly(vision.id)} answered this one.`,
  };
}

/**
 * Turn chat messages into what the model reads. Images go along as pictures
 * only for a model that can see, and only for the latest few messages that
 * have them; elsewhere a short note says an image was there.
 */
export async function historyFor(
  userId: string,
  messages: ApiMessage[],
  canSee: boolean,
  fresh: Map<number, string[]> = new Map(),
): Promise<History> {
  const withImages = messages.filter(
    (m) => m.images?.length || fresh.get(m.id)?.length,
  );
  const showIds = canSee
    ? withImages.slice(-MAX_IMAGE_MESSAGES).map((m) => m.id)
    : [];
  const stored = await loadImages(
    userId,
    showIds.filter((id) => !fresh.has(id)),
  );

  return messages.map((m) => {
    const count = fresh.get(m.id)?.length ?? m.images?.length ?? 0;
    if (!count) return { role: m.role, content: m.content };
    const images = fresh.get(m.id) ?? stored.get(m.id);
    if (showIds.includes(m.id) && images?.length) {
      return {
        role: m.role,
        content: m.content || "What is in this image?",
        images,
      };
    }
    const note = `[The user shared ${count === 1 ? "an image" : `${count} images`} here.]`;
    return {
      role: m.role,
      content: m.content ? `${m.content}\n\n${note}` : note,
    };
  });
}

/**
 * Stream an answer to the last message of `history`. Sends status, sources
 * and delta events; returns the full text and the sources used.
 */
export async function streamAnswer(opts: {
  send: (event: StreamEvent) => void;
  model: string;
  mode: ChatMode;
  memories: Memory[];
  summary: string | null;
  history: History;
  signal: AbortSignal;
}): Promise<{ content: string; sources: ApiSource[] }> {
  const { send, model, mode, history } = opts;
  const last = history[history.length - 1];
  const extra: string[] = [];
  let sources: ApiSource[] = [];

  if (mode === "code") extra.push(CODE_PROMPT);
  if (last?.images?.length) extra.push(IMAGE_PROMPT);

  if (mode === "web" || mode === "news") {
    const news = mode === "news";
    send({ type: "status", text: "Working out what to search for…" });
    const query = await searchQueryFor(
      model,
      last?.content ?? "",
      history.slice(0, -1),
      news,
    );
    send({ type: "status", text: `Searching the web for “${query}”` });
    const results = await webSearch(query);
    sources = results.map(({ title, url }) => ({ title, url }));
    send({ type: "sources", sources, query });
    send({
      type: "status",
      text: results.length
        ? `Reading ${results.length} sources…`
        : "No results found",
    });
    extra.push(resultsPrompt(results, news));
  }

  const pieces = await ollamaReplyStream(
    model,
    buildSystemPrompt(opts.memories, opts.summary, extra),
    history,
    opts.signal,
  );
  let content = "";
  for await (const piece of pieces) {
    content += piece;
    send({ type: "delta", content: piece });
  }
  return { content, sources };
}
