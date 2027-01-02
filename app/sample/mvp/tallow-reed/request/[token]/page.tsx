import type { Metadata } from "next";
import { RequestStatus } from "@/concept-sites/tallow-reed/components/RequestStatus";

export const metadata: Metadata = {
  title: "Your request",
  referrer: "no-referrer",
};

export default async function RequestTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <RequestStatus token={token} />;
}
