import type { Metadata } from "next";
import { RepairForm } from "@/concept-sites/pennard-row/components/RepairForm";

export const metadata: Metadata = {
  title: "Report a repair",
};

export default function RepairPage() {
  return <RepairForm />;
}
