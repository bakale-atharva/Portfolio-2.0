import type { Metadata } from "next";
import { TryClassFlow } from "@/concept-sites/northgate/components/TryClassFlow";

export const metadata: Metadata = {
  title: "Book a free class",
};

export default async function TryPage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; day?: string }>;
}) {
  const params = await searchParams;
  return <TryClassFlow classId={params.class} day={params.day} />;
}
