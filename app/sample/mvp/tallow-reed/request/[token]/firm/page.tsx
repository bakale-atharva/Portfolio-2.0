import type { Metadata } from "next";
import { RequestFirm } from "@/concept-sites/tallow-reed/components/RequestFirm";

export const metadata: Metadata = {
  title: "Firm · Your request",
  referrer: "no-referrer",
};

export default async function RequestFirmPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <RequestFirm token={token} />;
}
