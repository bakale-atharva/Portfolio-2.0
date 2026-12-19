import type { ReactNode } from "react";
import { ConvexClientProvider } from "./ConvexClientProvider";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <ConvexClientProvider>{children}</ConvexClientProvider>
    </div>
  );
}
