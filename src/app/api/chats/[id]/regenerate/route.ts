// POST /api/chats/:id/regenerate {model?}
//   Asks Ollama again for the last reply and streams it like
//   POST /api/chats/:id/messages (without user_message in the start event).
//   The old reply is replaced only when the new one is complete.
//   Uses the same history window, memories and summary as sending a message.
import { after } from "next/server";
import type { ApiMessage } from "@/lib/api";
import { buildSystemPrompt, splitHistory } from "@/lib/server/context";
import { HttpError, handle, ndjsonStream, notFound, readJson } from "@/lib/server/http";
import { ollamaReplyStream, pickModel } from "@/lib/server/ollama";
import { afterReply } from "@/lib/server/memory";
import {
  getChat,
  getChatSummary,
  listMemories,
  replaceLastReply,
  reserveMessageIds,
} from "@/lib/server/store";
import { optionalModel, uuidParam } from "@/lib/server/validate";

export function POST(req: Request, ctx: RouteContext<"/api/chats/[id]/regenerate">) {
  return handle(async () => {
    const chatId = uuidParam((await ctx.params).id, "chat");
    const body = await readJson(req);
    const requested = optionalModel(body.model);

    const [chat, memories, chatSummary] = await Promise.all([
      getChat(chatId),
      listMemories(),
      getChatSummary(chatId),
    ]);
    if (!chat) throw notFound("chat");
    const lastReply = chat.messages.findLastIndex((m) => m.role === "assistant");
    const history = lastReply === -1 ? chat.messages : chat.messages.slice(0, lastReply);
    if (!history.length) throw new HttpError(400, "nothing to regenerate");

    const model = await pickModel(requested);
    const [replyId] = await reserveMessageIds(1);
    const { recent } = splitHistory(history);
    const pieces = await ollamaReplyStream(
      model,
      buildSystemPrompt(memories, chatSummary.summary),
      recent,
      req.signal
    );

    let saved = false;
    after(async () => {
      if (saved) await afterReply(chatId, model);
    });

    return ndjsonStream(async (send) => {
      send({ type: "start", reply_id: replyId, model });
      let answer = "";
      for await (const piece of pieces) {
        answer += piece;
        send({ type: "delta", content: piece });
      }
      const reply: ApiMessage = { id: replyId, role: "assistant", content: answer, model };
      await replaceLastReply(chatId, reply);
      saved = true;
      send({ type: "done", reply });
    });
  });
}
