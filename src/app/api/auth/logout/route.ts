// POST /api/auth/logout -> 204, removes the session cookie.
import { cookies } from "next/headers";
import { handle, noContent } from "@/lib/server/http";
import { SESSION_COOKIE } from "@/lib/server/auth";

export function POST() {
  return handle(
    async () => {
      (await cookies()).delete(SESSION_COOKIE);
      return noContent();
    },
    { public: true }
  );
}
