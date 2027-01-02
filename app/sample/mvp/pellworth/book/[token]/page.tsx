import type { Metadata } from "next";
import { ManageBooking } from "@/concept-sites/pellworth/components/ManageBooking";

export const metadata: Metadata = {
  title: "Your booking",
  referrer: "no-referrer",
};

export default async function BookingTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ManageBooking token={token} />;
}
