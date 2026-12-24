import { describe, expect, it } from "vitest";

import {
  buildContactSubmission,
  parseContactIntentFromSearch,
  resolveContactIntent,
} from "./contact-intent";
import { contactPayloadSchema } from "./validations/contact";

describe("contact intent routing", () => {
  it("resolves canonical intent ids", () => {
    expect(parseContactIntentFromSearch("?intent=ai-agent")?.id).toBe(
      "ai-agent",
    );
    expect(
      parseContactIntentFromSearch("intent=ongoing-engineering")?.label,
    ).toBe("Ongoing AI Engineering");
  });

  it("keeps legacy query flags working", () => {
    expect(resolveContactIntent(new URLSearchParams("book=true"))?.id).toBe(
      "business-problem",
    );
    expect(
      resolveContactIntent(new URLSearchParams("assessment=true"))?.id,
    ).toBe("assessment");
    expect(
      resolveContactIntent(new URLSearchParams("implementation=true"))?.id,
    ).toBe("implementation");
    expect(
      resolveContactIntent(new URLSearchParams("enterprise=true"))?.id,
    ).toBe("ongoing-engineering");
    expect(resolveContactIntent(new URLSearchParams("b2b=true"))?.id).toBe(
      "b2b",
    );
  });

  it("ignores unknown intent ids and falls back to legacy flags", () => {
    expect(parseContactIntentFromSearch("?intent=unknown")).toBeNull();
    expect(
      parseContactIntentFromSearch("?intent=unknown&assessment=true")?.id,
    ).toBe("assessment");
  });

  it("adds the resolved intent to the submitted payload", () => {
    const payload = buildContactSubmission(
      { name: "Ada Lovelace", email: "ada@example.com" },
      "evt_123",
      "?intent=custom-software",
    );
    expect(payload).toEqual({
      name: "Ada Lovelace",
      email: "ada@example.com",
      intent: "custom-software",
      meta_event_id: "evt_123",
    });
  });

  it("omits intent when the URL has none", () => {
    const payload = buildContactSubmission({ name: "Ada" }, "evt_123", "");
    expect(payload).toEqual({ name: "Ada", meta_event_id: "evt_123" });
    expect("intent" in payload).toBe(false);
  });
});

describe("contact payload schema intent validation", () => {
  const base = {
    name: "Ada Lovelace",
    email: "ada@example.com",
    message: "I have a workflow that needs engineering help.",
  };

  it("accepts valid intents and omitted intents", () => {
    expect(contactPayloadSchema.safeParse(base).success).toBe(true);
    expect(
      contactPayloadSchema.safeParse({ ...base, intent: "ai-agent" }).success,
    ).toBe(true);
  });

  it("rejects unknown intents", () => {
    expect(
      contactPayloadSchema.safeParse({ ...base, intent: "made-up" }).success,
    ).toBe(false);
  });
});
