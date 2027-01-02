import type { Metadata } from "next";
import { RepairStatus } from "@/concept-sites/pennard-row/components/RepairStatus";

export const metadata: Metadata = {
  title: "Your repair",
  referrer: "no-referrer",
};

export default async function RepairTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <RepairStatus token={token} />;
}
