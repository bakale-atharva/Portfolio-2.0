import { toScript } from "@/lib/structuredData";

export function StructuredData({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: toScript(data) }}
    />
  );
}
