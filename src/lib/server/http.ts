// Small helpers shared by the route handlers in src/app/api.
import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, authMode, readSessionToken } from "./auth";
import { HttpError } from "./errors";
import { getSessionUser, type SessionUser } from "./store";

export { HttpError, notFound } from "./errors";

const MAX_BODY_BYTES = 200_000;

/**
 * Parse a JSON request body. It must be a JSON object (an empty body counts
 * as {}); anything else, or a body over 200 KB, is rejected.
 */
export async function readJson(
  req: Request,
  maxBytes = MAX_BODY_BYTES,
): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (text.length > maxBytes)
    throw new HttpError(413, "Request body is too large");
  if (!text) return {};
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new HttpError(400, "Request body is not valid JSON");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(400, "Request body must be a JSON object");
  }
  return body as Record<string, unknown>;
}

/**
 * The message the browser may see for an error. Our own HttpErrors carry a
 * safe message; anything unexpected is logged and shown as "Server error",
 * so internal details never leak.
 */
function publicError(err: unknown): { status: number; message: string } {
  if (err instanceof HttpError)
    return { status: err.status, message: err.message };
  console.error("[api] unexpected error:", err);
  return { status: 500, message: "Server error" };
}

/** The signed-in person for this request, or a 401 error. */
export async function currentUser(): Promise<SessionUser> {
  if (authMode() === "misconfigured") {
    throw new HttpError(
      503,
      "Login is not set up. Set AUTH_SECRET on the server.",
    );
  }
  const claims = await readSessionToken(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  // The database check means a deleted person, or an old session after a
  // password change, is turned away even though the cookie is signed.
  const user = claims && (await getSessionUser(claims));
  if (!user) throw new HttpError(401, "Please sign in");
  return user;
}

function errorResponse(err: unknown): Response {
  const { status, message } = publicError(err);
  if (status >= 500) console.error(`[api] ${status}: ${message}`);
  return Response.json({ detail: message }, { status });
}

/**
 * Run a route handler for the signed-in person (401 otherwise), and turn
 * thrown errors into short JSON errors. proxy.ts checks sign-in too; this
 * second check means no route is open if the proxy is ever skipped.
 * Every query the handler makes must be limited to `user.id`.
 */
export async function handle(
  fn: (user: SessionUser) => Promise<Response> | Response,
  options: { admin?: boolean } = {},
): Promise<Response> {
  try {
    const user = await currentUser();
    if (options.admin && !user.isAdmin)
      throw new HttpError(403, "Only the admin can do this");
    return await fn(user);
  } catch (err) {
    return errorResponse(err);
  }
}

/** Run a route handler that needs no sign-in (login, sign-up, status). */
export async function handlePublic(
  fn: () => Promise<Response> | Response,
): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    return errorResponse(err);
  }
}

export const noContent = () => new Response(null, { status: 204 });

/**
 * Stream JSON events to the browser, one per line (NDJSON).
 * Errors thrown inside `run` are sent as a final {"type":"error"} event.
 */
export function ndjsonStream(
  run: (send: (event: object) => void) => Promise<void>,
): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (event: object) =>
        controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));

      const pump = async () => {
        try {
          await run(send);
        } catch (err) {
          const { message } = publicError(err);
          console.error(`[api] stream error: ${message}`);
          try {
            send({ type: "error", detail: message });
          } catch {
            // client already went away
          }
        } finally {
          try {
            controller.close();
          } catch {
            // already closed
          }
        }
      };
      // Not awaited: start() must return so the browser can read each
      // event as soon as it is sent.
      void pump();
    },
  });
  return new Response(body, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
