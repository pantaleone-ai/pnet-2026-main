import { describe, expect, it } from "vitest";

import {
  checkMessageAllowance,
  countMonthlyReplies,
  getEntitlement,
  isBillingLive,
  priceIdFor,
} from "./billing";
import { isUniqueViolation } from "./db";

// Minimal drizzle stand-in: queries resolve to the given rows.
function fakeDb(rows: never[] = []) {
  const afterWhere = {
    limit: async () => rows,
    then: (resolve: (v: never[]) => unknown) => resolve(rows),
  };
  const chain = { from: () => ({ where: () => afterWhere }) };
  return { select: () => chain } as never;
}

describe("priceIdFor", () => {
  it("returns the wired live price ids", () => {
    expect(priceIdFor("starter", "monthly")).toBe("price_1Uhb1KA6IHcdPSqUbzmWoLAH");
    expect(priceIdFor("growth", "annual")).toBe("price_1Uhb1LA6IHcdPSqUoirdl2OV");
  });

  it("rejects unknown plans", () => {
    expect(() => priceIdFor("enterprise" as never, "monthly")).toThrow();
  });
});

describe("isBillingLive", () => {
  it("stays off without keys", () => {
    expect(isBillingLive({ appUrl: "https://example.com" })).toBe(false);
  });

  it("is on with keys and wired prices", () => {
    expect(
      isBillingLive({
        stripeSecretKey: "sk_test_x",
        webhookSecret: "whsec_x",
        appUrl: "https://example.com",
      }),
    ).toBe(true);
  });
});

describe("isUniqueViolation", () => {
  it("matches direct and wrapped uniqueness errors", () => {
    expect(isUniqueViolation(new Error("UNIQUE constraint failed: x.id"))).toBe(true);
    const wrapped = new Error("Failed query: insert into t") as Error & { cause?: unknown };
    wrapped.cause = new Error("UNIQUE constraint failed: t.id");
    expect(isUniqueViolation(wrapped)).toBe(true);
    expect(isUniqueViolation(new Error("Connection reset"))).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });
});
describe("entitlements without a subscription", () => {
  it("returns null entitlement and zero usage when nothing exists", async () => {
    const db = fakeDb();
    expect(await getEntitlement(db, "org-1")).toBeNull();
    expect(await countMonthlyReplies(db, "org-1")).toBe(0);
  });

  it("allows everything while billing is not live (early access)", async () => {
    const db = fakeDb();
    const allowance = await checkMessageAllowance(
      db,
      { appUrl: "https://example.com" },
      "org-1",
    );
    expect(allowance.allowed).toBe(true);
    expect(allowance.planId).toBeNull();
  });
});

describe("trialing subscriptions", () => {
  const liveCfg = {
    stripeSecretKey: "sk_test_x",
    webhookSecret: "whsec_x",
    appUrl: "https://example.com",
  };

  function trialingDb() {
    return fakeDb([
      {
        id: "sub-1",
        organizationId: "org-1",
        status: "trialing",
        planId: "growth",
      },
    ] as never[]);
  }

  it("treats trialing as entitled with the plan allowance", async () => {
    const entitlement = await getEntitlement(trialingDb(), "org-1");
    expect(entitlement?.planId).toBe("growth");
    expect(entitlement?.status).toBe("trialing");
    const allowance = await checkMessageAllowance(trialingDb(), liveCfg, "org-1");
    expect(allowance.allowed).toBe(true);
    expect(allowance.limit).toBe(4000);
  });

  it("blocks past_due subscriptions with an upgrade path", async () => {
    const db = fakeDb([
      {
        id: "sub-1",
        organizationId: "org-1",
        status: "past_due",
        planId: "growth",
      },
    ] as never[]);
    const allowance = await checkMessageAllowance(db, liveCfg, "org-1");
    expect(allowance.allowed).toBe(false);
    expect(allowance.planId).toBeNull();
  });
});
