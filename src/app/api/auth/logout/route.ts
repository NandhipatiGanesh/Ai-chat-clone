// POST /api/auth/logout -> 204, removes the session cookie.
import { cookies } from "next/headers";
import { handlePublic, noContent } from "@/lib/server/http";
import { SESSION_COOKIE } from "@/lib/server/auth";

export function POST() {
  return handlePublic(async () => {
    (await cookies()).delete(SESSION_COOKIE);
    return noContent();
  });
}
