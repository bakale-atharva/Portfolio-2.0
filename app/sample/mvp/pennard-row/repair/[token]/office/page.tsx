import type { Metadata } from "next";
import { RepairOffice } from "@/concept-sites/pennard-row/components/RepairOffice";

export const metadata: Metadata = {
  title: "Office · Your repair",
  referrer: "no-referrer",
};

export default async function RepairOfficePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <RepairOffice token={token} />;
}
