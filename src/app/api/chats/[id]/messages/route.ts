// POST /api/chats/:id/messages {content, model?, mode?, images?}
//   Answers the new message and streams the reply back as NDJSON events,
//   one per line:
//     {"type":"start","user_message":{...},"reply_id":7,"model":"...","notice"?:"..."}
//     {"type":"status","text":"Searching the web…"}       (web search only)
//     {"type":"sources","sources":[{title,url}],"query":"…"} (web search only)
//     {"type":"delta","content":"Hel"}   (repeated as the model writes)
//     {"type":"done","reply":{...}}
//     {"type":"error","detail":"..."}    (instead of done, if it fails)
//   The message, its images and the reply are saved only when the reply is complete.
//
//   mode: "chat" (default), "web" or "news" (search the web first), "code" (coding helper).
//   images: up to 4 base64 images (JPEG, PNG, WebP or GIF), checked on the server.
//   The model reads Fallen's instructions + memories + this chat's summary,
//   then the most recent messages of this chat (see context.ts and reply.ts).
import { after } from "next/server";
import type { ApiMessage } from "@/lib/api";
import { splitHistory } from "@/lib/server/context";
import { handle, ndjsonStream, notFound, readJson } from "@/lib/server/http";
import { afterReply } from "@/lib/server/memory";
import { chooseModel, historyFor, streamAnswer } from "@/lib/server/reply";
import {
  getChat,
  getChatSummary,
  listMemories,
  planAttachments,
  reserveMessageIds,
  saveExchange,
} from "@/lib/server/store";
import {
  MESSAGE_BODY_BYTES,
  messageText,
  optionalImages,
  optionalMode,
  optionalModel,
  uuidParam,
} from "@/lib/server/validate";

// Long replies (and web search first) can take a while; allow up to 5 minutes.
export const maxDuration = 300;

export function POST(
  req: Request,
  ctx: RouteContext<"/api/chats/[id]/messages">,
) {
  return handle(async (me) => {
    const chatId = uuidParam((await ctx.params).id, "chat");
    const body = await readJson(req, MESSAGE_BODY_BYTES);
    const images = planAttachments(optionalImages(body.images));
    const content = messageText(body.content, images.length > 0);
    const mode = optionalMode(body.mode);
    const requested = optionalModel(body.model);

    const [chat, memories, chatSummary] = await Promise.all([
      getChat(me.id, chatId),
      listMemories(me.id),
      getChatSummary(me.id, chatId),
    ]);
    if (!chat) throw notFound("chat");

    const { model, canSee, notice } = await chooseModel(
      requested,
      images.length > 0,
    );
    const [userId, replyId] = await reserveMessageIds(2);
    const user_message: ApiMessage = {
      id: userId,
      role: "user",
      content,
      ...(mode !== "chat" ? { mode } : {}),
      ...(images.length
        ? { images: images.map(({ id, url }) => ({ id, url })) }
        : {}),
    };

    const { recent } = splitHistory([...chat.messages, user_message]);
    const fresh = new Map([
      [userId, images.map((img) => img.data.toString("base64"))],
    ]);
    const history = await historyFor(me.id, recent, canSee, fresh);

    // Runs once the response has finished; only if the reply was saved.
    let saved = false;
    after(async () => {
      if (saved && content) await afterReply(me.id, chatId, model, content);
    });

    return ndjsonStream(async (send) => {
      send({
        type: "start",
        user_message,
        reply_id: replyId,
        model,
        ...(notice ? { notice } : {}),
      });
      const answer = await streamAnswer({
        send,
        model,
        mode,
        memories,
        summary: chatSummary.summary,
        history,
        signal: req.signal,
      });
      const reply: ApiMessage = {
        id: replyId,
        role: "assistant",
        content: answer.content,
        model,
        ...(answer.sources.length ? { sources: answer.sources } : {}),
      };
      await saveExchange(chatId, user_message, reply, images);
      saved = true;
      send({ type: "done", reply });
    });
  });
}
