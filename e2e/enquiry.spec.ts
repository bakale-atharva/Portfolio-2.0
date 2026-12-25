import { expect, test } from "@playwright/test";
import { askTwin, catchEnquiries, enterCity, restTwin, sendForm, thanked, visitStop } from "./site";

const FROM = { name: "Test Visitor", email: "visitor@example.com" };

test.beforeEach(async ({ page }) => {
  await restTwin(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Reject" }).click();
});

test("from a service", async ({ page }) => {
  const sent = await catchEnquiries(page);
  await page.locator("#services summary").first().click();
  await page.locator("#services details[open] a[href='#contact']").click();
  const contact = page.locator("#contact");
  await expect(contact.locator("[name=name]")).toBeInViewport();
  await sendForm(contact);
  await thanked(page);
  expect(sent).toEqual([expect.objectContaining({ ...FROM, service: "AI App Rescue" })]);
});

test("from a project", async ({ page }) => {
  const sent = await catchEnquiries(page);
  await page.locator('#work a[href="/work/nook"]').click();
  await page.waitForURL("**/work/nook");
  await page.getByRole("link", { name: "Start a project" }).click();
  const contact = page.locator("#contact");
  await expect(contact.locator("[name=name]")).toBeInViewport();
  await sendForm(contact);
  await thanked(page);
  expect(sent).toHaveLength(1);
  expect(sent[0].message).toContain("I saw Nook");
});

test("from the Twin, even when it can't reply", async ({ page }) => {
  const sent = await catchEnquiries(page);
  await askTwin(page, "Can you build my app?");
  await page.getByRole("button", { name: "Go to the contact form" }).click();
  const contact = page.locator("#contact");
  await expect(contact.locator("[name=name]")).toBeInViewport();
  await sendForm(contact);
  await thanked(page);
  expect(sent).toHaveLength(1);
});

test("from the black hole", async ({ page }) => {
  const sent = await catchEnquiries(page);
  await enterCity(page);
  await visitStop(page, "Contact");
  const panel = page.locator(".world-panel");
  await sendForm(panel);
  await expect(panel).toContainText("Message sent.");
  expect(sent).toEqual([expect.objectContaining(FROM)]);
});

test("a mistake keeps the message and points to the problem", async ({ page }) => {
  const sent = await catchEnquiries(page);
  const contact = page.locator("#contact");
  await contact.locator("[name=message]").fill("Hello there, can you help?");
  await contact.locator("[name=email]").fill("not an address");
  await contact.locator("[name=name]").fill("Test Visitor");
  await contact.getByRole("button", { name: "Send message" }).click();
  await expect(contact.locator("[name=email]")).toBeFocused();
  await expect(contact.locator("[name=message]")).toHaveValue("Hello there, can you help?");
  expect(sent).toEqual([]);
});

test("by keyboard alone", async ({ page }, { project }) => {
  test.skip(project.name !== "desktop", "Phones have no keyboard.");
  const sent = await catchEnquiries(page);
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("combobox", { name: "Search commands" })).toBeFocused();
  await page.keyboard.type("go to contact");
  await page.keyboard.press("Enter");
  await expect(page.locator("#contact").locator("[name=name]")).toBeInViewport();
  for (const text of ["Test Visitor", "visitor@example.com", "", "Can you help me?"]) {
    await page.keyboard.press("Tab");
    if (text) await page.keyboard.type(text);
  }
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await thanked(page);
  expect(sent).toEqual([expect.objectContaining(FROM)]);
});

test("from the button that stays on screen on phones", async ({ page }, { project }) => {
  test.skip(project.name === "desktop", "Only phones have it.");
  const sent = await catchEnquiries(page);
  const button = page.locator(".sticky-cta");
  // The top of the homepage has its own button.
  await expect(page.locator("main [data-cta]").first()).toBeInViewport();
  await expect(button).toHaveCount(0);
  await page.goto("/");
  // Until the visitor chooses, the privacy banner covers that button.
  await expect(button).toBeVisible();
  await page.goto("/work/nook");
  await page.getByRole("button", { name: "Reject" }).click();
  await button.click();
  const contact = page.locator("#contact");
  await expect(contact.locator("[name=name]")).toBeInViewport();
  await expect(button).toHaveCount(0);
  await sendForm(contact);
  await thanked(page);
  expect(sent[0].message).toContain("I saw Nook");
});
