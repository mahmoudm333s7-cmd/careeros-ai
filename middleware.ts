import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const path = request.nextUrl.pathname;
  const locale = path === "/ar" || path.startsWith("/ar/") ? "ar" : "en";
  requestHeaders.set("x-careeros-route-locale", locale);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  if (path === "/ar" || path.startsWith("/ar/") || path === "/en" || path.startsWith("/en/")) {
    response.cookies.set("careeros_lang", locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: false });
  }
  return response;
}

export const config = { matcher: ["/((?!api|_next/static|_next/image|favicon.ico|opengraph-image).*)"] };
