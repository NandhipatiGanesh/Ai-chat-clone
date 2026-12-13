// Runs before every page and API request (Next.js "proxy", formerly middleware).
//
//  1. Blocks changes (POST/PATCH/DELETE) sent from other websites (CSRF).
//  2. Sends signed-out visitors to /login, and signed-out API calls get 401.
//
// API routes check the session again themselves (see handle() in http.ts).
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, authMode, readSessionToken } from "@/lib/server/auth";

/** Reachable without signing in. */
const PUBLIC_PATHS = new Set([
  "/login",
  "/api/auth/login",
  "/api/auth/signup",
  "/api/auth/logout",
  "/api/auth/status",
]);

function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin fetches from older browsers / curl
  try {
    return new URL(origin).host === req.nextUrl.host;
  } catch {
    return false;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isApi = pathname.startsWith("/api/");
  const deny = (status: number, detail: string) =>
    isApi
      ? NextResponse.json({ detail }, { status })
      : new NextResponse(detail, { status, headers: { "Content-Type": "text/plain" } });

  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !sameOrigin(req)) {
    return deny(403, "Cross-site request blocked");
  }

  if (authMode() === "misconfigured") {
    return deny(503, "Login is not set up. Set AUTH_SECRET on the server.");
  }

  // Checks the cookie's signature only; route handlers also check the person
  // still exists in the database.
  const signedIn = !!(await readSessionToken(req.cookies.get(SESSION_COOKIE)?.value));

  if (pathname === "/login" && signedIn) {
    return NextResponse.redirect(new URL("/", req.url));
  }
  if (signedIn || PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  if (isApi) return deny(401, "Please sign in");
  const login = new URL("/login", req.url);
  if (pathname !== "/") login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  // Everything except Next.js internals (build files, dev live-reload) and
  // public assets (fonts, images, icons). None of these hold app data.
  matcher: ["/((?!_next/|fonts/|images/|favicon).*)"],
};
