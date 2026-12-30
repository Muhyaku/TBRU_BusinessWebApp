import { NextResponse, type NextRequest } from "next/server";

const COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "tbru_session";

/**
 * Middleware lapisan pertama: memastikan halaman /pos, /admin, dan /developer memiliki cookie sesi.
 * Validasi sesi DB & otorisasi peran (RBAC) tetap dilakukan ketat di setiap Server Component
 * layout dan API Route Handler agar tidak ada bypass melalui manipulasi URL/cookie.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasCookie = Boolean(request.cookies.get(COOKIE_NAME)?.value);

  if (
    (pathname.startsWith("/pos") ||
      pathname.startsWith("/admin") ||
      pathname.startsWith("/developer")) &&
    !hasCookie
  ) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/pos/:path*", "/admin/:path*", "/developer/:path*"],
};
