import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { beforeEach, describe, expect, it, vi } from "vitest";

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  };
}

let storage: ReturnType<typeof fakeStorage>;

async function load(initial: Record<string, string> = {}) {
  vi.resetModules();
  storage = fakeStorage(initial);
  vi.stubGlobal("window", { localStorage: storage, addEventListener: vi.fn() });
  return import("./consent");
}

beforeEach(() => vi.unstubAllGlobals());

describe("consent", () => {
  it("writes nothing before a choice, but remembers for this page view", async () => {
    const consent = await load();
    consent.remember("theme", "light");
    expect(consent.recall("theme")).toBe("light");
    expect(consent.getConsent()).toBe("unset");
    expect(storage.map.size).toBe(0);
  });

  it("saves the current values on accept, and later ones directly", async () => {
    const consent = await load();
    consent.remember("theme", "light");
    consent.acceptConsent();
    expect(storage.map.get("theme")).toBe("light");
    consent.remember("theme", "dark");
    expect(storage.map.get("theme")).toBe("dark");
  });

  it("restores saved values after an earlier accept", async () => {
    const consent = await load({ consent: "accepted", theme: "light" });
    expect(consent.getConsent()).toBe("accepted");
    expect(consent.recall("theme")).toBe("light");
  });

  it("clears storage on reject and on withdrawing, keeping the page working", async () => {
    const consent = await load({ consent: "accepted", theme: "light" });
    consent.rejectConsent();
    expect(storage.map.size).toBe(0);
    expect(consent.recall("theme")).toBe("light");
    consent.remember("theme", "dark");
    expect(storage.map.size).toBe(0);
  });

  it("removes values saved by the site before consent existed", async () => {
    const consent = await load({
      theme: "light",
      portfolio_twin_visitor_id: "abc",
      unrelated: "keep",
    });
    expect(consent.getConsent()).toBe("unset");
    expect([...storage.map.keys()]).toEqual(["unrelated"]);
  });

  it("removes what the first Twin saved, even after Accept", async () => {
    const consent = await load({
      consent: "accepted",
      portfolio_twin_visitor_id: "abc",
    });
    expect(consent.getConsent()).toBe("accepted");
    expect([...storage.map.keys()]).toEqual(["consent"]);
  });

  it("survives storage that throws", async () => {
    vi.resetModules();
    vi.stubGlobal("window", {
      addEventListener: vi.fn(),
      get localStorage(): never {
        throw new Error("blocked");
      },
    });
    const consent = await import("./consent");
    consent.acceptConsent();
    consent.remember("theme", "light");
    expect(consent.recall("theme")).toBe("light");
  });

  it("applies a saved theme before paint only when consent was given", async () => {
    const { THEME_SCRIPT } = await load();
    const run = (values: Record<string, string>) => {
      const classes = new Set(["dark"]);
      runInNewContext(THEME_SCRIPT, {
        localStorage: fakeStorage(values),
        document: {
          documentElement: {
            classList: { remove: (name: string) => classes.delete(name) },
          },
        },
      });
      return classes.has("dark") ? "dark" : "light";
    };
    expect(run({ theme: "light" })).toBe("dark");
    expect(run({ theme: "light", consent: "accepted" })).toBe("light");
    expect(run({ theme: "dark", consent: "accepted" })).toBe("dark");
  });
});

describe("storage gatekeeper", () => {
  it("is the only public code that touches browser storage", () => {
    const root = process.cwd();
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (path === join(root, "app/dashboard")) continue;
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) files.push(path);
      }
    };
    for (const dir of ["app", "components", "lib"]) walk(join(root, dir));

    const offenders = files.filter(
      (path) =>
        path !== join(root, "lib/consent.ts") &&
        /localStorage|sessionStorage|indexedDB|cookieStore|document\.cookie|next\/headers|\bpersist\(/.test(
          readFileSync(path, "utf8"),
        ),
    );
    expect(files.length).toBeGreaterThan(20);
    expect(offenders).toEqual([]);
  });
});
