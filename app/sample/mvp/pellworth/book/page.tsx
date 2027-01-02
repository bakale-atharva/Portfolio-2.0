import type { Metadata } from "next";
import { BookingFlow } from "@/concept-sites/pellworth/components/BookingFlow";

export const metadata: Metadata = {
  title: "Book",
};

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ treatment?: string }>;
}) {
  const { treatment } = await searchParams;
  return <BookingFlow initialSlug={treatment} />;
}
