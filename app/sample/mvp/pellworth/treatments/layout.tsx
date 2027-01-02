import type { Metadata } from "next";

// The list page runs in the browser, so its title has to be set here.
export const metadata: Metadata = {
  title: {
    default: "Treatments",
    template: "%s · Pellworth",
  },
};

export default function TreatmentsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
