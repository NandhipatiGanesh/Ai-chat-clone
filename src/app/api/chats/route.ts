// GET  /api/chats                      -> all chats (without messages)
// POST /api/chats {title, project_id?} -> create a chat
import { handle, readJson } from "@/lib/server/http";
import { createChat, listChats } from "@/lib/server/store";
import { LIMITS, optionalProjectId, requiredText } from "@/lib/server/validate";

export const dynamic = "force-dynamic";

export function GET() {
  return handle(async (me) => Response.json(await listChats(me.id)));
}

export function POST(req: Request) {
  return handle(async (me) => {
    const body = await readJson(req);
    const title =
      body.title === undefined
        ? "New chat"
        : requiredText(body.title, "title", LIMITS.chatTitle);
    const projectId = optionalProjectId(body.project_id) ?? null;
    return Response.json(await createChat(me.id, title, projectId), {
      status: 201,
    });
  });
}
