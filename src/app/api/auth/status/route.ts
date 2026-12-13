// GET /api/auth/status -> {login: true|false}: whether this app has a login
// (so the UI only shows "Log out" when there is one).
import { handle } from "@/lib/server/http";
import { authMode } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export function GET() {
  return handle(async () => Response.json({ login: authMode() === "on" }), { public: true });
}
