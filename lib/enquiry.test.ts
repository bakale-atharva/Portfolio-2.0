import { expect, it } from "vitest";
import { applyEnquiry, projectMessage } from "./enquiry";

const empty = { service: "", message: "", suggested: "" };

it("chooses the service and leaves the message alone", () => {
  expect(applyEnquiry({ ...empty, message: "Hi" }, { service: "Repairs" })).toEqual({
    ...empty,
    message: "Hi",
    service: "Repairs",
  });
});

it("mentions the project, and swaps its own suggestion for a newer one", () => {
  const first = applyEnquiry(empty, { project: "Nook" });
  expect(first.message).toBe(projectMessage("Nook"));
  const second = applyEnquiry(first, { project: "Vyx" });
  expect(second.message).toBe(projectMessage("Vyx"));
});

it("never overwrites what the visitor wrote", () => {
  const suggested = applyEnquiry(empty, { project: "Nook" });
  const edited = { ...suggested, message: `${suggested.message}\nBy March.` };
  expect(applyEnquiry(edited, { project: "Vyx" }).message).toBe(edited.message);
  expect(
    applyEnquiry({ ...empty, message: "Mine" }, { project: "Vyx" }).message,
  ).toBe("Mine");
});
