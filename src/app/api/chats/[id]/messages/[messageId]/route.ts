// PATCH  /api/chats/:id/messages/:messageId {content} -> edit a message
// DELETE /api/chats/:id/messages/:messageId           -> delete a message
import { handle, noContent, notFound, readJson } from "@/lib/server/http";
import { deleteMessage, editMessage } from "@/lib/server/store";
import {
  LIMITS,
  messageIdParam,
  requiredText,
  uuidParam,
} from "@/lib/server/validate";

type Ctx = RouteContext<"/api/chats/[id]/messages/[messageId]">;

export function PATCH(req: Request, ctx: Ctx) {
  return handle(async (me) => {
    const params = await ctx.params;
    const chatId = uuidParam(params.id, "chat");
    const messageId = messageIdParam(params.messageId);
    const body = await readJson(req);
    const content = requiredText(body.content, "content", LIMITS.message);
    const message = await editMessage(me.id, chatId, messageId, content);
    if (!message) throw notFound("message");
    return Response.json(message);
  });
}

export function DELETE(_req: Request, ctx: Ctx) {
  return handle(async (me) => {
    const params = await ctx.params;
    await deleteMessage(
      me.id,
      uuidParam(params.id, "chat"),
      messageIdParam(params.messageId),
    );
    return noContent();
  });
}
