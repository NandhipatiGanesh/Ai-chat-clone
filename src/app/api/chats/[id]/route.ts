// GET    /api/chats/:id                       -> chat with its messages
// PATCH  /api/chats/:id {title?, project_id?} -> rename or move to a project
// DELETE /api/chats/:id                       -> delete
import { handle, noContent, notFound, readJson } from "@/lib/server/http";
import { deleteChat, getChat, updateChat } from "@/lib/server/store";
import {
  LIMITS,
  optionalProjectId,
  requiredText,
  uuidParam,
} from "@/lib/server/validate";

export function GET(_req: Request, ctx: RouteContext<"/api/chats/[id]">) {
  return handle(async (me) => {
    const id = uuidParam((await ctx.params).id, "chat");
    const chat = await getChat(me.id, id);
    if (!chat) throw notFound("chat");
    return Response.json(chat);
  });
}

export function PATCH(req: Request, ctx: RouteContext<"/api/chats/[id]">) {
  return handle(async (me) => {
    const id = uuidParam((await ctx.params).id, "chat");
    const body = await readJson(req);
    const title =
      body.title === undefined
        ? undefined
        : requiredText(body.title, "title", LIMITS.chatTitle);
    const projectId = optionalProjectId(body.project_id);
    const chat = await updateChat(me.id, id, { title, projectId });
    if (!chat) throw notFound("chat");
    return Response.json(chat);
  });
}

export function DELETE(_req: Request, ctx: RouteContext<"/api/chats/[id]">) {
  return handle(async (me) => {
    const id = uuidParam((await ctx.params).id, "chat");
    await deleteChat(me.id, id);
    return noContent();
  });
}
