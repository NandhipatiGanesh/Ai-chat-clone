// Single-user login: one password (APP_PASSWORD), and a signed session cookie.
//
// The cookie holds only an expiry time and a signature (HMAC-SHA256), so it
// can't be forged or extended without the secret. The signing key is made
// from APP_PASSWORD (+ AUTH_SECRET if set): changing either signs everyone out.
//
// Rules:
//   - APP_PASSWORD set     -> every page and API route needs a valid session.
//   - not set, development -> no login (local use, as before).
//   - not set, production  -> the app refuses to run (never public by accident).
//
// Uses only Web Crypto so it works in proxy.ts as well as in route handlers.

export const SESSION_COOKIE = "fallen_session";
export const SESSION_DAYS = 30;

const encoder = new TextEncoder();

export type AuthMode = "on" | "off" | "misconfigured";

export function authMode(): AuthMode {
  if (process.env.APP_PASSWORD) return "on";
  return process.env.NODE_ENV === "production" ? "misconfigured" : "off";
}

function base64url(bytes: ArrayBuffer): string {
  let text = "";
  for (const b of new Uint8Array(bytes)) text += String.fromCharCode(b);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Compare two strings without leaking where they differ (timing). */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function signingKey(): Promise<CryptoKey> {
  const secret = `${process.env.APP_PASSWORD ?? ""}\u0000${process.env.AUTH_SECRET ?? ""}`;
  const raw = await crypto.subtle.digest("SHA-256", encoder.encode(`fallen-session:${secret}`));
  return crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}

async function sign(payload: string): Promise<string> {
  const sig = await crypto.subtle.sign("HMAC", await signingKey(), encoder.encode(payload));
  return base64url(sig);
}

/** A new session token: "<expiry ms>.<signature>". */
export async function createSessionToken(): Promise<{ token: string; expires: Date }> {
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const payload = `v1.${expires.getTime()}`;
  return { token: `${expires.getTime()}.${await sign(payload)}`, expires };
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token || token.length > 200) return false;
  const [exp, sig, extra] = token.split(".");
  if (!exp || !sig || extra !== undefined || !/^\d{1,15}$/.test(exp)) return false;
  if (Number(exp) < Date.now()) return false;
  return safeEqual(sig, await sign(`v1.${exp}`));
}

/** Is this the right password? Compares hashes, in constant time. */
export async function checkPassword(input: string): Promise<boolean> {
  const expected = process.env.APP_PASSWORD;
  if (!expected) return false;
  const [a, b] = await Promise.all(
    [input, expected].map(async (s) =>
      base64url(await crypto.subtle.digest("SHA-256", encoder.encode(s)))
    )
  );
  return safeEqual(a, b);
}

/** Is the session in this request's cookies valid (or is login off)? */
export async function isSignedIn(cookieValue: string | undefined): Promise<boolean> {
  const mode = authMode();
  if (mode === "off") return true;
  if (mode === "misconfigured") return false;
  return verifySessionToken(cookieValue);
}
