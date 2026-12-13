// POST /api/auth/login {password} -> 204 and a session cookie, or 401.
// Wrong passwords are slowed down and limited per IP address.
import { cookies } from "next/headers";
import { HttpError, handle, noContent, readJson } from "@/lib/server/http";
import { SESSION_COOKIE, authMode, checkPassword, createSessionToken } from "@/lib/server/auth";

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
// Per server instance; on Vercel each instance keeps its own count.
const failures = new Map<string, { count: number; since: number }>();

function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local").trim().slice(0, 64);
}

export function POST(req: Request) {
  return handle(
    async () => {
      if (authMode() !== "on") {
        throw new HttpError(503, "Login is not set up. Set APP_PASSWORD on the server.");
      }
      const ip = clientIp(req);
      const now = Date.now();
      const record = failures.get(ip);
      if (record && now - record.since > WINDOW_MS) failures.delete(ip);
      if ((failures.get(ip)?.count ?? 0) >= MAX_FAILURES) {
        throw new HttpError(429, "Too many wrong passwords. Try again in 15 minutes.");
      }

      const body = await readJson(req, 2_000);
      const password = typeof body.password === "string" ? body.password : "";
      if (!password || !(await checkPassword(password))) {
        const current = failures.get(ip) ?? { count: 0, since: now };
        failures.set(ip, { count: current.count + 1, since: current.since });
        await new Promise((r) => setTimeout(r, 600));
        throw new HttpError(401, "Wrong password");
      }

      failures.delete(ip);
      const { token, expires } = await createSessionToken();
      (await cookies()).set(SESSION_COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        expires,
      });
      return noContent();
    },
    { public: true }
  );
}
