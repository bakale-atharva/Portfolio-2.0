import { BookStudio } from "@/concept-sites/pellworth/components/BookStudio";
import { FRONTDESK_URL } from "@/concept-sites/pellworth/lib/frontdesk";

export default function BookLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <BookStudio convexUrl={FRONTDESK_URL}>{children}</BookStudio>;
}
