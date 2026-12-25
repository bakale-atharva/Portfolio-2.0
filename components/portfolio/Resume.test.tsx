import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { PortfolioContent } from "@/lib/content";
import { readableUrl, Resume } from "./Resume";

const content = {
  profile: {
    name: "Asha Rao",
    role: "Developer",
    location: "",
    bio: "",
    email: "asha@example.com",
  },
  socialLinks: [{ name: "Broken", url: "javascript:alert(1)" }],
  history: { work: [], education: [] },
  projects: [],
  skillGroups: [],
} as unknown as PortfolioContent;

it("leaves out every part that has nothing in it", () => {
  const html = renderToStaticMarkup(<Resume content={content} />);
  expect(html).toContain("Asha Rao");
  expect(html).not.toContain("<h2");
  expect(html).not.toContain("javascript:");
});

it("shows work and education once there are entries", () => {
  const entry = { title: "Degree", place: "A college", period: "2026", details: "" };
  const html = renderToStaticMarkup(
    <Resume content={{ ...content, history: { work: [], education: [entry] } }} />,
  );
  expect(html).toContain("Education");
  expect(html).toContain("A college");
  expect(html).not.toContain(">Work<");
});

it("writes addresses the way people read them", () => {
  expect(readableUrl("https://www.example.com/")).toBe("example.com");
  expect(readableUrl("https://github.com/a/b")).toBe("github.com/a/b");
});
