import type { Metadata } from "next";
import { HOMES } from "@/concept-sites/pennard-row/lib/pennard";

export function generateStaticParams() {
  return HOMES.map((h) => ({ id: h.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const home = HOMES.find((h) => h.id === id);
  return {
    title: home ? `${home.id} · ${home.name}` : "Not found",
  };
}

export default function HomeDetailPage() {
  return null;
}
