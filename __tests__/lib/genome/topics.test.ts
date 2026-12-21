/**
 * Tests for src/lib/genome/topics.ts
 */
import { topicOf, circularMeanHue, topicTint, TOPIC_HUES } from "@/lib/genome/topics";

describe("topicOf", () => {
  it("maps AI-flavoured tags to ai", () => {
    expect(topicOf(["meta", "agentic workflows"])).toBe("ai");
    expect(topicOf(["LLM"])).toBe("ai");
  });

  it("maps sci-fi tags to scifi", () => {
    expect(topicOf(["sci-fi"])).toBe("scifi");
    expect(topicOf(["science fiction"])).toBe("scifi");
  });

  it("maps gaming tags to gaming", () => {
    expect(topicOf(["games"])).toBe("gaming");
    expect(topicOf(["Gaming"])).toBe("gaming");
  });

  it("returns null when no tag matches", () => {
    expect(topicOf(["meta", "intro"])).toBeNull();
  });

  it("uses the first matching tag", () => {
    expect(topicOf(["gaming", "ai"])).toBe("gaming");
  });
});

describe("circularMeanHue", () => {
  it("averages across the 0/360 seam", () => {
    const mean = circularMeanHue([350, 10], [1, 1]);
    expect(Math.min(mean, 360 - mean)).toBeLessThan(0.001);
  });

  it("weights hues", () => {
    expect(circularMeanHue([0, 90], [3, 1])).toBeLessThan(45);
  });

  it("returns a value in [0, 360)", () => {
    const mean = circularMeanHue([200, 300], [1, 1]);
    expect(mean).toBeGreaterThanOrEqual(0);
    expect(mean).toBeLessThan(360);
  });
});

describe("topicTint", () => {
  it("returns null when no posts have a known topic", () => {
    expect(topicTint([{ tags: ["intro"] }])).toBeNull();
  });

  it("leans toward the newest post's topic", () => {
    const tint = topicTint([{ tags: ["ai"] }, { tags: ["gaming"] }, { tags: ["gaming"] }]);
    expect(tint).not.toBeNull();
    const distToAi = Math.abs(tint!.hue - TOPIC_HUES.ai);
    expect(distToAi).toBeLessThan(Math.abs(tint!.hue - TOPIC_HUES.gaming));
  });

  it("gives a strength between 0 and 1", () => {
    const tint = topicTint([{ tags: ["ai"] }, { tags: ["intro"] }]);
    expect(tint!.strength).toBeGreaterThan(0);
    expect(tint!.strength).toBeLessThanOrEqual(1);
  });

  it("counts topics for display", () => {
    const tint = topicTint([{ tags: ["ai"] }, { tags: ["ai"] }, { tags: ["sci-fi"] }]);
    expect(tint!.counts).toEqual({ ai: 2, scifi: 1, gaming: 0 });
  });
});
