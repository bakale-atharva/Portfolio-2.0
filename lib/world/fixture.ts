import type { CityContent } from "./layout";

/** Sample content for tests. */
export function sampleContent(projects: number): CityContent {
  return {
    email: "hello@example.com",
    services: [],
    projects: Array.from({ length: projects }, (_, i) => ({
      slug: `p${i}`,
      title: `Project ${i}`,
      summary: `Summary ${i}`,
      role: "Developer",
      year: "2026",
      liveUrl: "",
      githubUrl: null,
      image: i % 2 === 0 ? `/projects/${i}.png` : "",
    })),
  };
}
