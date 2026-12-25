import type { CityContent } from "./layout";

/** Sample content for tests. */
export function sampleContent(projects: number): CityContent {
  return {
    projects: Array.from({ length: projects }, (_, i) => ({
      slug: `p${i}`,
      title: `Project ${i}`,
      image: i % 2 === 0 ? `/projects/${i}.png` : "",
    })),
  };
}
