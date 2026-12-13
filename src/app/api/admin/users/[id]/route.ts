// DELETE /api/admin/users/:id -> delete a person and all their chats,
// projects, memories and images (admin only; the admin can't be deleted).
import { handle, noContent, notFound } from "@/lib/server/http";
import { deleteUser } from "@/lib/server/store";
import { uuidParam } from "@/lib/server/validate";

export function DELETE(
  _req: Request,
  ctx: RouteContext<"/api/admin/users/[id]">,
) {
  return handle(
    async () => {
      if (!(await deleteUser(uuidParam((await ctx.params).id, "user"))))
        throw notFound("user");
      return noContent();
    },
    { admin: true },
  );
}
