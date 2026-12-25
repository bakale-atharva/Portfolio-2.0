import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware();

/**
 * Clerk runs only where sign-in happens. Public pages never reach it, so they
 * get no Clerk cookies and no redirect through a Clerk address.
 */
export const config = {
  matcher: ["/dashboard/:path*", "/__clerk/:path*"],
};
