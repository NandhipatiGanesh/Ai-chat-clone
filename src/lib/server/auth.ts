// Sessions for signed-in people: a signed cookie, checked on every request.
//
// The cookie holds "<user id>.<session version>.<expiry ms>.<signature>".
// The signature (HMAC-SHA256 with AUTH_SECRET) means it can't be forged or
// extended. Route handlers also check the person still exists and that their
// session version matches, so deleting someone or changing a password signs
// them out everywhere.
//
// Rules:
//   - AUTH_SECRET set            -> it signs the cookies.
//   - not set, development       -> a fixed development-only secret is used.
//   - not set, production        -> the app refuses to run (503).
//
// Uses only Web Crypto so it works in proxy.ts as well as in route handlers.

export const SESSION_COOKIE = "fallen_session";
export const SESSION_DAYS = 30;

const encoder = new TextEncoder();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export type AuthMode = "on" | "misconfigured";

function secret(): string | null {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  return process.env.NODE_ENV === "production"
    ? null
    : "fallen-development-only-secret";
}

export function authMode(): AuthMode {
  return secret() ? "on" : "misconfigured";
}

/** May new people create accounts? (Set SIGNUP=closed to stop new sign-ups.) */
export const signupOpen = () => process.env.SIGNUP !== "closed";

function base64url(bytes: ArrayBuffer): string {
  let text = "";
  for (const b of new Uint8Array(bytes)) text += String.fromCharCode(b);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Compare two strings without leaking where they differ (timing). */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sign(payload: string): Promise<string> {
  const raw = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(`fallen-session:${secret()}`),
  );
  const key = await crypto.subtle.importKey(
    "raw",
    raw,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return base64url(
    await crypto.subtle.sign("HMAC", key, encoder.encode(payload)),
  );
}

export interface SessionClaims {
  userId: string;
  version: number;
}

/** A new session token for this person. */
export async function createSessionToken(
  claims: SessionClaims,
): Promise<{ token: string; expires: Date }> {
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const payload = `${claims.userId}.${claims.version}.${expires.getTime()}`;
  return { token: `${payload}.${await sign(`v2.${payload}`)}`, expires };
}

/** The person a token belongs to, if it is genuine and not expired. */
export async function readSessionToken(
  token: string | undefined,
): Promise<SessionClaims | null> {
  if (!token || token.length > 300 || !secret()) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [userId, version, exp, sig] = parts;
  if (
    !UUID.test(userId) ||
    !/^\d{1,9}$/.test(version) ||
    !/^\d{1,15}$/.test(exp)
  )
    return null;
  if (Number(exp) < Date.now()) return null;
  if (!safeEqual(sig, await sign(`v2.${userId}.${version}.${exp}`)))
    return null;
  return { userId, version: Number(version) };
}

export const cookieOptions = (expires: Date) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  expires,
});
