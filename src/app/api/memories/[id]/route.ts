// DELETE /api/memories/:id -> forget one memory
import { handle, noContent } from "@/lib/server/http";
import { deleteMemory } from "@/lib/server/store";
import { uuidParam } from "@/lib/server/validate";

export function DELETE(_req: Request, ctx: RouteContext<"/api/memories/[id]">) {
  return handle(async (me) => {
    await deleteMemory(me.id, uuidParam((await ctx.params).id, "memory"));
    return noContent();
  });
}
