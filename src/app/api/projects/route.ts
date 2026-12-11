// GET  /api/projects         -> all projects
// POST /api/projects {name}  -> create a project
import { handle, readJson } from "@/lib/server/http";
import { createProject, listProjects } from "@/lib/server/store";
import { LIMITS, requiredText } from "@/lib/server/validate";

export const dynamic = "force-dynamic";

export function GET() {
  return handle(async () => Response.json(await listProjects()));
}

export function POST(req: Request) {
  return handle(async () => {
    const body = await readJson(req);
    const name = requiredText(body.name, "name", LIMITS.projectName);
    return Response.json(await createProject(name), { status: 201 });
  });
}
