import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SECRET = new TextEncoder().encode(process.env.JWT_SECRET ?? "fallback-secret");

const PUBLIC_PATHS = ["/", "/login", "/register"];
const API_PUBLIC = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/refresh",    // token refresh — uses old cookie, must not be blocked
  "/api/telegram/connect",
  "/api/users",           // counsellor list for registration form (public)
  "/api/sadhana/options", // dropdown options (public read)
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public pages and public API routes
  if (
    PUBLIC_PATHS.includes(pathname) ||
    API_PUBLIC.some((p) => pathname.startsWith(p)) ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/icons")
  ) {
    return NextResponse.next();
  }

  // Allow cron routes (secured internally by CRON_SECRET)
  if (pathname.startsWith("/api/cron")) {
    return NextResponse.next();
  }

  const token = request.cookies.get("sadhna_token")?.value;

  if (!token) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  try {
    const { payload } = await jwtVerify(token, SECRET);

    // Admin-only routes
    if (pathname.startsWith("/admin") && !payload.isAdmin) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // Unapproved users: only allow /dashboard/pending and all /api/* routes
    // (API routes enforce their own auth; UI pages should redirect to pending)
    if (
      !payload.accountApproved &&
      !pathname.startsWith("/dashboard/pending") &&
      !pathname.startsWith("/api/") &&
      pathname !== "/logout"
    ) {
      return NextResponse.redirect(new URL("/dashboard/pending", request.url));
    }

    return NextResponse.next();
  } catch {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }
    const response = NextResponse.redirect(new URL("/login", request.url));
    response.cookies.delete("sadhna_token");
    return response;
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons|public).*)"],
};
