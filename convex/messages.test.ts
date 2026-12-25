// @vitest-environment edge-runtime
import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const valid = {
  name: "Asha",
  email: "asha@example.com",
  message: "Hello there",
  website: "",
};
const page = { paginationOpts: { numItems: 10, cursor: null } };

function setup() {
  const t = convexTest(schema, modules);
  rateLimiter.register(t);
  return {
    t,
    owner: t.withIdentity({ email: "owner@example.com" }),
    stranger: t.withIdentity({ email: "stranger@example.com" }),
  };
}

beforeEach(() => vi.stubEnv("OWNER_EMAILS", "owner@example.com"));

describe("contact messages", () => {
  it("saves a cleaned message for the owner", async () => {
    const { t, owner } = setup();
    const result = await t.mutation(api.messages.send, {
      ...valid,
      name: "  Asha   Rao ",
      message: "  Hello there\n\nBye ",
    });
    expect(result).toEqual({ status: "sent" });
    const { page: saved } = await owner.query(api.messages.list, page);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      name: "Asha Rao",
      email: "asha@example.com",
      message: "Hello there\n\nBye",
      read: false,
    });
  });

  it("rejects invalid fields without saving", async () => {
    const { t, owner } = setup();
    for (const bad of [
      { name: " " },
      { email: "not-an-email" },
      { message: "" },
      { message: "x".repeat(4001) },
      { name: "x".repeat(101) },
    ]) {
      const result = await t.mutation(api.messages.send, { ...valid, ...bad });
      expect(result.status).toBe("invalid");
    }
    expect((await owner.query(api.messages.list, page)).page).toEqual([]);
  });

  it("quietly drops messages that fill in the hidden field", async () => {
    const { t, owner } = setup();
    const result = await t.mutation(api.messages.send, {
      ...valid,
      website: "http://spam.example",
    });
    expect(result).toEqual({ status: "sent" });
    expect((await owner.query(api.messages.list, page)).page).toEqual([]);
  });

  it("records the service only when it exists, and never loses the message", async () => {
    const { t, owner } = setup();
    await t.mutation(internal.seed.seedPortfolio, {});
    const [service] = await owner.query(api.admin.listServicesAdmin, {});
    for (const name of [service.title, "Never offered"]) {
      const result = await t.mutation(api.messages.send, {
        ...valid,
        service: name,
      });
      expect(result).toEqual({ status: "sent" });
    }
    const { page: saved } = await owner.query(api.messages.list, page);
    expect(saved.map((message) => message.service)).toEqual([
      undefined,
      service.title,
    ]);
  });

  it("limits repeat senders, whatever the letter case", async () => {
    const { t } = setup();
    const statuses = [];
    for (const email of ["a@b.co", "A@b.co", "a@B.co", "a@b.co"]) {
      statuses.push((await t.mutation(api.messages.send, { ...valid, email })).status);
    }
    expect(statuses).toEqual(["sent", "sent", "sent", "limited"]);
    expect((await t.mutation(api.messages.send, valid)).status).toBe("sent");
  });

  it("lets only the owner read, mark and delete", async () => {
    const { t, owner, stranger } = setup();
    await t.mutation(api.messages.send, valid);
    const [{ _id: id }] = (await owner.query(api.messages.list, page)).page;

    for (const visitor of [t, stranger]) {
      await expect(visitor.query(api.messages.list, page)).rejects.toThrow();
      await expect(
        visitor.mutation(api.messages.setRead, { id, read: true }),
      ).rejects.toThrow();
      await expect(visitor.mutation(api.messages.remove, { id })).rejects.toThrow();
    }

    await owner.mutation(api.messages.setRead, { id, read: true });
    expect((await owner.query(api.messages.list, page)).page[0].read).toBe(true);
    await owner.mutation(api.messages.remove, { id });
    await owner.mutation(api.messages.remove, { id });
    expect((await owner.query(api.messages.list, page)).page).toEqual([]);
  });
});
