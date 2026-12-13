// POST /api/chats/:id/regenerate {model?}
//   Asks again for the last reply and streams it like
//   POST /api/chats/:id/messages (without user_message in the start event).
//   Reuses how the last message was sent (web search, code mode) and its images.
//   The old reply is replaced only when the new one is complete.
import { after } from "next/server";
import type { ApiMessage } from "@/lib/api";
import { splitHistory } from "@/lib/server/context";
import {
  HttpError,
  handle,
  ndjsonStream,
  notFound,
  readJson,
} from "@/lib/server/http";
import { afterReply } from "@/lib/server/memory";
import { chooseModel, historyFor, streamAnswer } from "@/lib/server/reply";
import {
  getChat,
  getChatSummary,
  listMemories,
  replaceLastReply,
  reserveMessageIds,
} from "@/lib/server/store";
import { optionalMode, optionalModel, uuidParam } from "@/lib/server/validate";

// Long replies (and web search first) can take a while; allow up to 5 minutes.
export const maxDuration = 300;

export function POST(
  req: Request,
  ctx: RouteContext<"/api/chats/[id]/regenerate">,
) {
  return handle(async (me) => {
    const chatId = uuidParam((await ctx.params).id, "chat");
    const body = await readJson(req);
    const requested = optionalModel(body.model);

    const [chat, memories, chatSummary] = await Promise.all([
      getChat(me.id, chatId),
      listMemories(me.id),
      getChatSummary(me.id, chatId),
    ]);
    if (!chat) throw notFound("chat");
    const lastReply = chat.messages.findLastIndex(
      (m) => m.role === "assistant",
    );
    const messages =
      lastReply === -1 ? chat.messages : chat.messages.slice(0, lastReply);
    const question = messages[messages.length - 1];
    if (!question || question.role !== "user")
      throw new HttpError(400, "nothing to regenerate");

    const mode = optionalMode(question.mode);
    const { model, canSee, notice } = await chooseModel(
      requested,
      !!question.images?.length,
    );
    const [replyId] = await reserveMessageIds(1);
    const { recent } = splitHistory(messages);
    const history = await historyFor(me.id, recent, canSee);

    let saved = false;
    after(async () => {
      if (saved) await afterReply(me.id, chatId, model);
    });

    return ndjsonStream(async (send) => {
      send({
        type: "start",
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
      await replaceLastReply(chatId, reply);
      saved = true;
      send({ type: "done", reply });
    });
  });
}
