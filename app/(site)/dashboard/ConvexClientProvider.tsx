"use client";

import type { ReactNode } from "react";
import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ConvexReactClient } from "convex/react";

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

/**
 * Client boundary scoped to `/dashboard` only — the public page never loads
 * Clerk or the Convex React client, so `/` ships zero auth JS.
 *
 * Clerk's appearance reads the site's CSS tokens rather than copies of them,
 * so the sign-in card follows the light and dark themes. A token renamed in
 * `globals.css` must be renamed here too: with a missing one, Clerk's text and
 * borders disappear without an error.
 */
export function ConvexClientProvider({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: "var(--primary)",
          colorPrimaryForeground: "var(--primary-foreground)",
          colorBackground: "var(--popover)",
          colorForeground: "var(--foreground)",
          colorMutedForeground: "var(--muted-foreground)",
          colorMuted: "var(--muted)",
          colorNeutral: "var(--foreground)",
          colorInput: "var(--background)",
          colorInputForeground: "var(--foreground)",
          colorBorder: "var(--input)",
          colorRing: "var(--ring)",
          colorDanger: "var(--destructive)",
          borderRadius: "0",
        },
      }}
    >
      <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
        {children}
      </ConvexProviderWithClerk>
    </ClerkProvider>
  );
}
