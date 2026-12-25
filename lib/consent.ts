/**
 * The one gatekeeper for everything the public site saves on a visitor's
 * device. Nothing is written until the visitor accepts. Until then, and after
 * a rejection, values live in memory and vanish on reload.
 *
 * `lib/consent.test.ts` fails if other public code touches browser storage.
 * `SiteAnalytics` asks here too, before it counts a visit.
 */
export type Consent = "unset" | "accepted" | "rejected";
export type RememberedKey =
  | "theme"
  | "twin_pass"
  | "twin_chat";

const CONSENT_KEY = "consent";
const REMEMBERED_KEYS: readonly RememberedKey[] = [
  "theme",
  "twin_pass",
  "twin_chat",
];

/** Saved by the first Twin. Always removed. */
const OLD_KEYS = ["portfolio_twin_visitor_id"];

/** Runs before first paint. Dark is the default; reads a theme only if allowed. */
export const THEME_SCRIPT = `(function(){try{var s=localStorage;if(s.getItem("${CONSENT_KEY}")==="accepted"&&s.getItem("theme")==="light"){document.documentElement.classList.remove("dark");}}catch(e){}})();`;

const memory = new Map<RememberedKey, string>();
const listeners = new Set<() => void>();
let current: Consent | undefined;

/** Storage can throw when the browser blocks it; the site then stays in memory. */
function withStorage(run: (storage: Storage) => void) {
  try {
    run(window.localStorage);
  } catch {
    // Blocked or full.
  }
}

function purge() {
  withStorage((storage) => {
    for (const key of REMEMBERED_KEYS) storage.removeItem(key);
    storage.removeItem(CONSENT_KEY);
  });
}

function set(next: Consent) {
  current = next;
  listeners.forEach((listener) => listener());
}

export function getConsent(): Consent {
  if (current) return current;
  if (typeof window === "undefined") return "unset";

  let saved = false;
  withStorage((storage) => {
    saved = storage.getItem(CONSENT_KEY) === "accepted";
  });
  current = saved ? "accepted" : "unset";
  withStorage((storage) => OLD_KEYS.forEach((key) => storage.removeItem(key)));

  if (saved) {
    withStorage((storage) => {
      for (const key of REMEMBERED_KEYS) {
        const value = storage.getItem(key);
        if (value !== null) memory.set(key, value);
      }
    });
  } else {
    // Earlier versions of the site saved values without asking.
    purge();
  }

  // Withdrawing in one tab must stop the others from writing.
  window.addEventListener("storage", (event) => {
    if (event.key !== CONSENT_KEY && event.key !== null) return;
    set(event.newValue === "accepted" ? "accepted" : "unset");
  });

  return current;
}

export function subscribeConsent(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function acceptConsent() {
  getConsent();
  withStorage((storage) => {
    storage.setItem(CONSENT_KEY, "accepted");
    memory.forEach((value, key) => storage.setItem(key, value));
  });
  set("accepted");
}

/** Also used to withdraw: removes everything saved earlier. */
export function rejectConsent() {
  getConsent();
  purge();
  set("rejected");
}

export function recall(key: RememberedKey): string | null {
  getConsent();
  return memory.get(key) ?? null;
}

export function remember(key: RememberedKey, value: string) {
  const consent = getConsent();
  memory.set(key, value);
  if (consent === "accepted") {
    withStorage((storage) => storage.setItem(key, value));
  }
}
