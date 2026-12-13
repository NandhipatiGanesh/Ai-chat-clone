// GET /api/attachments/:id -> the image bytes of one attachment.
// Images were checked on upload (real JPEG/PNG/WebP/GIF); the headers below
// also stop the browser from treating them as anything else.
import { handle, notFound } from "@/lib/server/http";
import { getAttachment } from "@/lib/server/store";
import { uuidParam } from "@/lib/server/validate";

export function GET(_req: Request, ctx: RouteContext<"/api/attachments/[id]">) {
  return handle(async (me) => {
    const file = await getAttachment(
      me.id,
      uuidParam((await ctx.params).id, "image"),
    );
    if (!file) throw notFound("image");
    return new Response(new Uint8Array(file.data), {
      headers: {
        "Content-Type": file.mime,
        "Content-Length": String(file.data.length),
        // An attachment never changes, so the browser may keep it.
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Content-Disposition": "inline",
      },
    });
  });
}
