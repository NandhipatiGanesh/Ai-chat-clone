// GET    /api/memories            -> everything Fallen remembers about the user
// POST   /api/memories {content}  -> add a memory by hand
// DELETE /api/memories            -> forget everything
import { HttpError, handle, noContent, readJson } from "@/lib/server/http";
import {
  MAX_MEMORIES,
  addMemory,
  clearMemories,
  listMemories,
} from "@/lib/server/store";
import { requiredText } from "@/lib/server/validate";

export const dynamic = "force-dynamic";

export function GET() {
  return handle(async (me) => Response.json(await listMemories(me.id)));
}

export function POST(req: Request) {
  return handle(async (me) => {
    const body = await readJson(req);
    const content = requiredText(body.content, "content", 200);
    if ((await listMemories(me.id)).length >= MAX_MEMORIES) {
      throw new HttpError(
        400,
        `Memory is full (${MAX_MEMORIES} items). Delete some first.`,
      );
    }
    return Response.json(await addMemory(me.id, content, null), {
      status: 201,
    });
  });
}

export function DELETE() {
  return handle(async (me) => {
    await clearMemories(me.id);
    return noContent();
  });
}
