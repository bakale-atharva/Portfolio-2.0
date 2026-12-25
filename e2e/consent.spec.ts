import { expect, test, type Page } from "@playwright/test";
import { askTwin, enterCity, restTwin, visitStop } from "./site";

/** Everything a page could leave behind on the visitor's device. */
async function saved(page: Page) {
  const inPage = await page.evaluate(async () => ({
    local: Object.keys(localStorage),
    // `next dev` keeps its own debugging notes here. A real build has none.
    session: Object.keys(sessionStorage).filter(
      (key) => !key.startsWith("__next_debug_channel"),
    ),
    databases: (await indexedDB.databases()).map(({ name }) => name),
    caches: "caches" in window ? await caches.keys() : [],
    workers: navigator.serviceWorker
      ? (await navigator.serviceWorker.getRegistrations()).length
      : 0,
  }));
  const cookies = (await page.context().cookies()).map(({ name }) => name);
  return { ...inPage, cookies };
}

const NOTHING = {
  local: [],
  session: [],
  databases: [],
  caches: [],
  workers: 0,
  cookies: [],
};

async function lookAround(page: Page) {
  for (const path of ["/", "/work/nook", "/resume", "/privacy", "/terms", "/thank-you"]) {
    await page.goto(path);
    await page.locator("[aria-label=Theme] button").first().waitFor({ state: "attached" });
    await page.waitForTimeout(500);
  }
  await page.goto("/work/nook");
  await page.getByRole("button", { name: "light", exact: true }).click();
  await page.goto("/");
  await askTwin(page, "What have you built?");
  await page.goBack();
  await enterCity(page);
  await page.getByRole("button", { name: "Sound" }).click();
  await visitStop(page, "Nook");
  await expect(page.locator('.world-panel a[href="/work/nook"]')).toBeVisible();
}

test.beforeEach(({ page }) => restTwin(page));

test("saves nothing before the visitor chooses", async ({ page }) => {
  await lookAround(page);
  expect(await saved(page)).toEqual(NOTHING);
});

test("saves nothing after Reject", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Reject" }).click();
  await lookAround(page);
  expect(await saved(page)).toEqual(NOTHING);
});

test("remembers the theme after Accept, and forgets it when asked", async ({ page }) => {
  await page.goto("/work/nook");
  await page.getByRole("button", { name: "Accept" }).click();
  await page.getByRole("button", { name: "light", exact: true }).click();
  expect((await saved(page)).local.sort()).toEqual(["consent", "theme"]);

  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/dark/);

  await page.getByRole("button", { name: "Privacy choices" }).click();
  await page.getByRole("button", { name: "Reject" }).click();
  expect(await saved(page)).toEqual(NOTHING);
});
