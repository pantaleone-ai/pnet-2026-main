import { describe, expect, it } from "vitest";

import {
  CHAT_MODEL_HISTORY_CHARS,
  CHAT_MODEL_HISTORY_TURNS,
  chatPayloadSchema,
  trimHistoryForModel,
} from "./chat";

/**
 * Guards the public chat API contract: validation must reject abuse-shaped
 * input before anything touches retrieval, embeddings, or models.
 */
describe("chatPayloadSchema", () => {
  it("accepts a valid message with history", () => {
    const result = chatPayloadSchema.safeParse({
      message: "What services do you offer?",
      history: [{ role: "user", content: "hi" }],
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty and oversized messages", () => {
    expect(chatPayloadSchema.safeParse({ message: "x" }).success).toBe(false);
    expect(
      chatPayloadSchema.safeParse({ message: "a".repeat(2001) }).success,
    ).toBe(false);
    expect(chatPayloadSchema.safeParse({}).success).toBe(false);
  });

  it("caps history length", () => {
    const history = Array.from({ length: 11 }, () => ({
      role: "user" as const,
      content: "hi there",
    }));
    expect(
      chatPayloadSchema.safeParse({ message: "hello world", history }).success,
    ).toBe(false);
  });
});

describe("trimHistoryForModel", () => {
  const turn = (i: number) => ({
    role: (i % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
    content: `message ${i}`,
  });

  it("keeps only the most recent turns", () => {
    const history = Array.from({ length: 10 }, (_, i) => turn(i));
    const trimmed = trimHistoryForModel(history);
    expect(trimmed).toHaveLength(CHAT_MODEL_HISTORY_TURNS);
    expect(trimmed[0]?.content).toBe(
      `message ${10 - CHAT_MODEL_HISTORY_TURNS}`,
    );
    expect(trimmed[trimmed.length - 1]?.content).toBe("message 9");
  });

  it("truncates overlong turn content", () => {
    const trimmed = trimHistoryForModel([
      { role: "user", content: "x".repeat(CHAT_MODEL_HISTORY_CHARS + 500) },
    ]);
    expect(trimmed).toHaveLength(1);
    expect(trimmed[0]?.content).toHaveLength(CHAT_MODEL_HISTORY_CHARS);
  });

  it("passes short histories through untouched", () => {
    const history = [turn(0), turn(1)];
    expect(trimHistoryForModel(history)).toEqual(history);
  });

  it("handles missing history", () => {
    expect(trimHistoryForModel(undefined)).toEqual([]);
  });
});
