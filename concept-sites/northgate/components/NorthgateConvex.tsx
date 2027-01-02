"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import { useMemo } from "react";
import { BACKEND_URL } from "@/concept-sites/northgate/lib/backend";

export function NorthgateConvex({ children }: { children: React.ReactNode }) {
  const client = useMemo(() => new ConvexReactClient(BACKEND_URL), []);
  return <ConvexProvider client={client}>{children}</ConvexProvider>;
}
