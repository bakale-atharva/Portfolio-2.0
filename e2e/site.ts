import { expect, type Page } from "@playwright/test";

/** Answers for the contact form, and returns every enquiry it was sent. */
export async function catchEnquiries(page: Page) {
  const sent: Record<string, string>[] = [];
  await page.route("**/api/mutation", async (route) => {
    const { path, args } = route.request().postDataJSON();
    expect(path).toBe("messages:send");
    sent.push(args[0]);
    await route.fulfill({
      json: { status: "success", value: { status: "sent" }, logLines: [] },
      headers: { "access-control-allow-origin": "*" },
    });
  });
  return sent;
}

/** The Twin at its limit, so a test never uses up the free replies. */
export async function restTwin(page: Page) {
  await page.route("**/api/twin/pass", (route) =>
    route.fulfill({ status: 503, json: {} }),
  );
  await page.route("**/eve/**", (route) => route.fulfill({ status: 503 }));
}

export async function askTwin(page: Page, question: string) {
  await page.locator(".twin-trigger").click();
  const box = page.getByRole("dialog").getByRole("textbox");
  await box.fill(question);
  await box.press("Enter");
  await expect(page.getByRole("dialog")).toContainText("Twin is resting");
}

export async function enterCity(page: Page) {
  // The button is drawn before the page can answer it.
  await expect(async () => {
    await page.getByRole("button", { name: "Take a drive" }).click();
    await expect(page.getByRole("button", { name: "Stops" })).toBeVisible({
      timeout: 3000,
    });
  }).toPass();
}

export async function visitStop(page: Page, name: string) {
  await page.getByRole("button", { name: "Stops" }).click();
  await page
    .locator(".world-panel li")
    .getByRole("button", { name, exact: true })
    .click();
}

export async function sendForm(form: ReturnType<Page["locator"]>) {
  await form.locator("[name=name]").fill("Test Visitor");
  await form.locator("[name=email]").fill("visitor@example.com");
  const message = form.locator("[name=message]");
  if (!(await message.inputValue())) await message.fill("Can you help me?");
  await form.getByRole("button", { name: "Send message" }).click();
}

/** Sending from the page ends on the thank-you page. In the city it doesn't. */
export async function thanked(page: Page) {
  await page.waitForURL("**/thank-you");
  await expect(page.getByRole("heading", { name: "Thank you" })).toBeVisible();
}
