/**
 * Where the visitor was in the project list, so "All projects" can take them
 * back to it. Kept in memory only: nothing is saved on the device, and a
 * reload forgets it.
 */
export interface ListView {
  view: "index" | "plates";
  category: string;
  extraCount: number;
}

interface Place {
  /** The page the list was on: the homepage, or the city's demo. */
  path: string;
  scrollY: number;
}

let listView: ListView | null = null;
let place: Place | null = null;
let returning = false;

export function rememberView(next: ListView) {
  listView = next;
}

/** `null` on the server and on a first visit. */
export function recallView() {
  return listView;
}

/** Called as the visitor leaves the list for a project's page. */
export function leaveList(path: string, scrollY: number) {
  place = { path, scrollY };
  window.addEventListener("popstate", jumpOnBack);
}

/**
 * The browser restores the scroll position itself on Back, but the page's
 * smooth scrolling would turn that into a long glide from the top.
 */
function jumpOnBack() {
  const { style } = document.documentElement;
  style.scrollBehavior = "auto";
  setTimeout(() => (style.scrollBehavior = ""), 1000);
}

/** The page to go back to, or `null` when they didn't come from the list. */
export function returnToList(): string | null {
  if (!place) return null;
  returning = true;
  return place.path;
}

/** The scroll position to restore, once, after `returnToList`. */
export function arriveAtList(): number | null {
  if (!returning || !place) return null;
  returning = false;
  return place.scrollY;
}
