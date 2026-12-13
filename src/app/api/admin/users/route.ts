// GET /api/admin/users -> everyone with an account (admin only).
import { handle } from "@/lib/server/http";
import { listUsers } from "@/lib/server/store";

export const dynamic = "force-dynamic";

export function GET() {
  return handle(async () => Response.json(await listUsers()), { admin: true });
}
