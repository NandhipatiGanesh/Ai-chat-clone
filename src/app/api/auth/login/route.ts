// POST /api/auth/login {email, password} -> 204 and a session cookie, or 401.
// Wrong passwords are slowed down and limited per IP address. The answer is
// the same whether the email is unknown or the password is wrong.
import {
  HttpError,
  handlePublic,
  noContent,
  readJson,
} from "@/lib/server/http";
import { authMode } from "@/lib/server/auth";
import { burnTime, verifyPassword } from "@/lib/server/passwords";
import {
  clearTries,
  clientIp,
  countTry,
  isLimited,
} from "@/lib/server/ratelimit";
import { startSession } from "@/lib/server/session";
import { findUserByEmail } from "@/lib/server/store";

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

export function POST(req: Request) {
  return handlePublic(async () => {
    if (authMode() !== "on") {
      throw new HttpError(
        503,
        "Login is not set up. Set AUTH_SECRET on the server.",
      );
    }
    const key = `login:${clientIp(req)}`;
    if (isLimited(key, MAX_FAILURES, WINDOW_MS)) {
      throw new HttpError(
        429,
        "Too many wrong tries. Try again in 15 minutes.",
      );
    }

    const body = await readJson(req, 2_000);
    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase().slice(0, 200)
        : "";
    const password =
      typeof body.password === "string" ? body.password.slice(0, 200) : "";

    const user = email ? await findUserByEmail(email) : null;
    const ok =
      user && password
        ? await verifyPassword(password, user.passwordHash)
        : false;
    if (!user) await burnTime(password || "x");
    if (!user || !ok) {
      countTry(key);
      await new Promise((r) => setTimeout(r, 400));
      throw new HttpError(401, "Wrong email or password");
    }

    clearTries(key);
    await startSession(user);
    return noContent();
  });
}
