export interface ConceptSite {
  slug: string;
  name: string;
  kind: string;
  line: string;
}

/** Where the sites are hosted. Each one lives at `<host>/<slug>`. */
export const CONCEPT_SITES_HOST = "https://demos.atharvabakale.com";

/** The service these sites are samples of. Must match its title in the dashboard. */
export const CONCEPT_SITES_SERVICE = "mvp-builds-for-founders";

export const CONCEPT_SITES: readonly ConceptSite[] = [
  { slug: "pellworth", name: "Pellworth", kind: "Skin clinic", line: "Book a treatment, then move it or cancel it." },
  { slug: "northgate", name: "Northgate", kind: "Jiu jitsu gym", line: "Book a free class and watch the places go down." },
  { slug: "pennard-row", name: "Pennard Row", kind: "Property manager", line: "Look inside an empty home, or report a repair." },
  { slug: "tallow-reed", name: "Tallow & Reed", kind: "Accounting firm", line: "Answer three questions and get your list of documents." },
];
