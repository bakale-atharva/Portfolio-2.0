import type { Metadata } from "next";
import { ChecklistFlow } from "@/concept-sites/tallow-reed/components/ChecklistFlow";

export const metadata: Metadata = {
  title: "Checklist",
};

export default function ChecklistPage() {
  return <ChecklistFlow />;
}
