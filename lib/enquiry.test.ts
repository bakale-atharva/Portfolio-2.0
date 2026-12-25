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

it("uses the Twin's draft, adding it once below the visitor's own words", () => {
  const drafted = applyEnquiry(empty, { draft: "My app broke." });
  expect(drafted.message).toBe("My app broke.");
  expect(applyEnquiry(drafted, { draft: "It fails at login." }).message).toBe(
    "It fails at login.",
  );
  const added = applyEnquiry(
    { ...empty, message: "Hello," },
    { draft: "My app broke.", service: "Rescue" },
  );
  expect(added).toMatchObject({
    message: "Hello,\n\nMy app broke.",
    service: "Rescue",
  });
  expect(applyEnquiry(added, { draft: "My app broke." }).message).toBe(added.message);
});
