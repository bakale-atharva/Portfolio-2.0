import { expect, it } from "vitest";
import { homeSections } from "./sections";

const list = (sections = homeSections()) =>
  sections.map(({ step, id }) => `${step} ${id}`);

it("puts services before work", () => {
  expect(list().slice(0, 2)).toEqual(["01 services", "02 work"]);
});

it("leaves no gap in the numbers for a hidden section", () => {
  expect(list(homeSections(["work"])).slice(0, 2)).toEqual([
    "01 services",
    "02 how-i-work",
  ]);
});
