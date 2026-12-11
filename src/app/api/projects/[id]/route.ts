// PATCH  /api/projects/:id {name} -> rename
// DELETE /api/projects/:id        -> delete the project and its chats
import { handle, noContent, notFound, readJson } from "@/lib/server/http";
import { deleteProject, renameProject } from "@/lib/server/store";
import { LIMITS, requiredText, uuidParam } from "@/lib/server/validate";

export function PATCH(req: Request, ctx: RouteContext<"/api/projects/[id]">) {
  return handle(async () => {
    const id = uuidParam((await ctx.params).id, "project");
    const body = await readJson(req);
    const name = requiredText(body.name, "name", LIMITS.projectName);
    const project = await renameProject(id, name);
    if (!project) throw notFound("project");
    return Response.json(project);
  });
}

export function DELETE(_req: Request, ctx: RouteContext<"/api/projects/[id]">) {
  return handle(async () => {
    const id = uuidParam((await ctx.params).id, "project");
    await deleteProject(id);
    return noContent();
  });
}
