import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { ADMIN_COOKIE, verifySession } from "./lib/session";

const intl = createMiddleware(routing);

// Old WordPress URLs -> new pages (keeps Google rankings and shared links working)
const legacy: Record<string, string> = {
  "/book-your-transfer": "/book",
  "/ride-booking": "/book",
  "/taxi-booking": "/book",
  "/about-us": "/about",
  "/airport-transfer": "/services/airport-transfer",
  "/business-transfer": "/services/business-transfer",
  "/family-transfer": "/services/family-transfer",
  "/special-events": "/services/special-events",
  "/privacy-policy": "/legal/privacy",
  "/terms-and-conditions": "/legal/terms",
  "/refund-cancellation-policy": "/legal/refund",
  "/delivery-shipping-policy": "/legal/delivery",
  "/blog-list": "/",
};

export default async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login" || pathname === "/admin/setup") return NextResponse.next();
    const token = req.cookies.get(ADMIN_COOKIE)?.value;
    if (!token || !(await verifySession(token))) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  const clean = pathname.replace(/\/$/, "");
  if (legacy[clean]) {
    const url = req.nextUrl.clone();
    url.pathname = `/${routing.defaultLocale}${legacy[clean]}`;
    return NextResponse.redirect(url, 301);
  }

  return intl(req);
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
