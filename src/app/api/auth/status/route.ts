// GET /api/auth/status -> {signup: true|false}: whether new people may create accounts.
import { handlePublic } from "@/lib/server/http";
import { authMode, signupOpen } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export function GET() {
  return handlePublic(async () =>
    Response.json({ signup: authMode() === "on" && signupOpen() }),
  );
}
