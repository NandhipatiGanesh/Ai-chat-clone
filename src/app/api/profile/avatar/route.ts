// GET    /api/profile/avatar          -> the profile photo (404 if none)
// PUT    /api/profile/avatar {image}  -> save a new photo (base64 JPEG/PNG/WebP, max 500 KB)
// DELETE /api/profile/avatar          -> remove the photo (initials are shown instead)
import { HttpError, handle, notFound, readJson } from "@/lib/server/http";
import { getAvatar, setAvatar } from "@/lib/server/store";
import { optionalImages } from "@/lib/server/validate";

export const dynamic = "force-dynamic";

export function GET() {
  return handle(async (me) => {
    const file = await getAvatar(me.id);
    if (!file) throw notFound("photo");
    return new Response(new Uint8Array(file.data), {
      headers: {
        "Content-Type": file.mime,
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  });
}

export function PUT(req: Request) {
  return handle(async (me) => {
    const body = await readJson(req, 1_000_000);
    const [image] = optionalImages([body.image]);
    if (image.mime === "image/gif")
      throw new HttpError(400, "Use a JPEG, PNG or WebP photo");
    if (image.data.length > 500_000)
      throw new HttpError(400, "Photo is too large (max 500 KB)");
    return Response.json(await setAvatar(me.id, image));
  });
}

export function DELETE() {
  return handle(async (me) => Response.json(await setAvatar(me.id, null)));
}
