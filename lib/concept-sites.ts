export interface ConceptSite {
  slug: string;
  name: string;
  kind: string;
  line: string;
}

/** Each site lives on this domain, at `<path>/<slug>`. Pages are in `app/sample/mvp`, the rest in `concept-sites`. */
export const CONCEPT_SITES_PATH = "/sample/mvp";

/** The service these sites are samples of. Must match its title in the dashboard. */
export const CONCEPT_SITES_SERVICE = "mvp-builds-for-founders";

export const CONCEPT_SITES: readonly ConceptSite[] = [
  { slug: "pellworth", name: "Pellworth", kind: "Skin clinic", line: "Book a treatment, then move it or cancel it." },
  { slug: "northgate", name: "Northgate", kind: "Jiu jitsu gym", line: "Book a free class and watch the places go down." },
  { slug: "pennard-row", name: "Pennard Row", kind: "Property manager", line: "Look inside an empty home, or report a repair." },
  { slug: "tallow-reed", name: "Tallow & Reed", kind: "Accounting firm", line: "Answer three questions and get your list of documents." },
];
