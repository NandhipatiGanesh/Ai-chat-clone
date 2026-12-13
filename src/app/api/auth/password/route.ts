// POST /api/auth/password {current, next} -> 204. Changes your password and
// signs you out on every other device (this one gets a fresh session).
import { HttpError, handle, noContent, readJson } from "@/lib/server/http";
import { hashPassword, verifyPassword } from "@/lib/server/passwords";
import { clientIp, countTry, isLimited } from "@/lib/server/ratelimit";
import { startSession } from "@/lib/server/session";
import { getPasswordHash, setPassword } from "@/lib/server/store";
import { newPassword } from "@/lib/server/validate";

export function POST(req: Request) {
  return handle(async (me) => {
    const key = `password:${me.id}:${clientIp(req)}`;
    if (isLimited(key, 5, 15 * 60 * 1000)) {
      throw new HttpError(
        429,
        "Too many wrong tries. Try again in 15 minutes.",
      );
    }
    const body = await readJson(req, 2_000);
    const current =
      typeof body.current === "string" ? body.current.slice(0, 200) : "";
    const next = newPassword(body.next);
    const stored = await getPasswordHash(me.id);
    if (!stored || !(await verifyPassword(current, stored))) {
      countTry(key);
      throw new HttpError(400, "Current password is wrong");
    }
    const version = await setPassword(me.id, await hashPassword(next));
    await startSession({ id: me.id, version });
    return noContent();
  });
}
