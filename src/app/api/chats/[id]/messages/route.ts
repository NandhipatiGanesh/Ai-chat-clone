// POST /api/chats/:id/messages {content, model?}
//   Sends the chat history plus the new message to Ollama and streams the
//   reply back as NDJSON events, one per line:
//     {"type":"start","user_message":{...},"reply_id":7,"model":"..."}
//     {"type":"delta","content":"Hel"}   (repeated as the model writes)
//     {"type":"done","reply":{...}}
//     {"type":"error","detail":"..."}    (instead of done, if it fails)
//   Both messages are saved only when the reply is complete.
//
//   The model reads: Fallen's instructions + saved memories + this chat's
//   summary, then the most recent messages of this chat (see context.ts).
//   After the reply, the summary and memories are updated in the background.
import { after } from "next/server";
import type { ApiMessage } from "@/lib/api";
import { buildSystemPrompt, splitHistory } from "@/lib/server/context";
import { handle, ndjsonStream, notFound, readJson } from "@/lib/server/http";
import { ollamaReplyStream, pickModel } from "@/lib/server/ollama";
import { afterReply } from "@/lib/server/memory";
import {
  getChat,
  getChatSummary,
  listMemories,
  reserveMessageIds,
  saveExchange,
} from "@/lib/server/store";
import { LIMITS, optionalModel, requiredText, uuidParam } from "@/lib/server/validate";

export function POST(req: Request, ctx: RouteContext<"/api/chats/[id]/messages">) {
  return handle(async () => {
    const chatId = uuidParam((await ctx.params).id, "chat");
    const body = await readJson(req);
    const content = requiredText(body.content, "content", LIMITS.message);
    const requested = optionalModel(body.model);

    const [chat, memories, chatSummary] = await Promise.all([
      getChat(chatId),
      listMemories(),
      getChatSummary(chatId),
    ]);
    if (!chat) throw notFound("chat");

    const model = await pickModel(requested);
    const [userId, replyId] = await reserveMessageIds(2);
    const user_message: ApiMessage = { id: userId, role: "user", content };

    // Connection problems with Ollama are thrown here, as a normal JSON error.
    const { recent } = splitHistory([...chat.messages, user_message]);
    const pieces = await ollamaReplyStream(
      model,
      buildSystemPrompt(memories, chatSummary.summary),
      recent,
      req.signal
    );

    // Runs once the response has finished; only if the reply was saved.
    let saved = false;
    after(async () => {
      if (saved) await afterReply(chatId, model, content);
    });

    return ndjsonStream(async (send) => {
      send({ type: "start", user_message, reply_id: replyId, model });
      let answer = "";
      for await (const piece of pieces) {
        answer += piece;
        send({ type: "delta", content: piece });
      }
      const reply: ApiMessage = { id: replyId, role: "assistant", content: answer, model };
      await saveExchange(chatId, user_message, reply);
      saved = true;
      send({ type: "done", reply });
    });
  });
}
