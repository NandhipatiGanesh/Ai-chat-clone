// POST /api/auth/signup {name, email, password} -> 201 and a session cookie.
// Anyone can sign up unless SIGNUP=closed. The first person becomes the admin.
// Limited to a few new accounts per IP address per hour.
import { HttpError, handlePublic, readJson } from "@/lib/server/http";
import { authMode, signupOpen } from "@/lib/server/auth";
import { hashPassword } from "@/lib/server/passwords";
import { clientIp, countTry, isLimited } from "@/lib/server/ratelimit";
import { startSession } from "@/lib/server/session";
import { createUser } from "@/lib/server/store";
import {
  newPassword,
  requiredEmail,
  requiredText,
} from "@/lib/server/validate";

export function POST(req: Request) {
  return handlePublic(async () => {
    if (authMode() !== "on") {
      throw new HttpError(
        503,
        "Login is not set up. Set AUTH_SECRET on the server.",
      );
    }
    if (!signupOpen()) throw new HttpError(403, "Sign-up is closed");
    const key = `signup:${clientIp(req)}`;
    if (isLimited(key, 5, 60 * 60 * 1000)) {
      throw new HttpError(
        429,
        "Too many new accounts from here. Try again later.",
      );
    }

    const body = await readJson(req, 2_000);
    const name = requiredText(body.name, "name", 80);
    const email = requiredEmail(body.email);
    const password = newPassword(body.password);

    countTry(key);
    const user = await createUser({
      email,
      name,
      passwordHash: await hashPassword(password),
    });
    await startSession(user);
    return new Response(null, { status: 201 });
  });
}
