// Start a session for a person: sets the signed, http-only cookie.
import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, cookieOptions, createSessionToken } from "./auth";

export async function startSession(user: { id: string; version: number }) {
  const { token, expires } = await createSessionToken({
    userId: user.id,
    version: user.version,
  });
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(expires));
}
