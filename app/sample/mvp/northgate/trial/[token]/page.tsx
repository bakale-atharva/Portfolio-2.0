import type { Metadata } from "next";
import { TrialBooking } from "@/concept-sites/northgate/components/TrialBooking";

export const metadata: Metadata = {
  title: "Your class",
  referrer: "no-referrer",
};

export default async function TrialTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <TrialBooking token={token} />;
}
