import { Link } from "@/concept-sites/pellworth/lib/nav";

export default function NotFound() {
  return (
    <div className="pw-gutter py-20 md:py-28">
      <h1 className="pw-page-heading m-0 text-ink">Not found.</h1>
      <div className="mt-8">
        <Link href="/treatments" className="pw-btn">
          See the treatments
        </Link>
      </div>
    </div>
  );
}
