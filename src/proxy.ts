import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  matcher: [
    // Everything except API routes, Next.js internals and files with an extension.
    "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
    // Stock pages too, though tickers such as BRK.B have a dot; the locales are routing.locales.
    "/stock/:ticker",
    "/:locale(zh|en)/stock/:ticker",
  ],
};
