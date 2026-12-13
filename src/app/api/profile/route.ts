// GET   /api/profile                -> your name, email, admin flag and photo address
// PATCH /api/profile {name?, email?} -> updated profile (email is what you sign in with)
import { handle, readJson } from "@/lib/server/http";
import { getProfile, updateProfile } from "@/lib/server/store";
import { requiredEmail, requiredText } from "@/lib/server/validate";

export const dynamic = "force-dynamic";

export function GET() {
  return handle(async (me) => Response.json(await getProfile(me.id)));
}

export function PATCH(req: Request) {
  return handle(async (me) => {
    const body = await readJson(req);
    return Response.json(
      await updateProfile(me.id, {
        name:
          body.name === undefined
            ? undefined
            : requiredText(body.name, "name", 80),
        email: body.email === undefined ? undefined : requiredEmail(body.email),
      }),
    );
  });
}
