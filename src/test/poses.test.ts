import { describe, expect, it } from "vitest";

import { lookAround, POSE_NAMES, poseTargets } from "@/game/poses";

describe("idle life of the characters", () => {
  it("breathes in every pose", () => {
    for (const pose of POSE_NAMES) {
      const breaths = [0, 0.5, 1, 1.5, 2, 3].map((t) => poseTargets(pose, t).breath);
      expect(Math.max(...breaths) - Math.min(...breaths)).toBeGreaterThan(0.5);
    }
  });

  it("shifts weight and looks around only while idle", () => {
    let turned = 0;
    for (let t = 0; t < 40; t += 0.25) {
      turned = Math.max(turned, Math.abs(poseTargets("idle", t).headTurn));
      expect(poseTargets("wave", t).headTurn).toBe(0);
      expect(poseTargets("wave", t).weight).toBe(0);
    }
    expect(turned).toBeGreaterThan(0.2);
  });

  it("turns the head slowly and only a little", () => {
    let previous = lookAround(0);
    let ahead = 0;
    for (let t = 0.1; t < 60; t += 0.1) {
      const now = lookAround(t);
      expect(Math.abs(now)).toBeLessThanOrEqual(0.35);
      expect(Math.abs(now - previous)).toBeLessThan(0.03);
      if (now === 0) ahead += 1;
      previous = now;
    }
    // Most of the time the child simply looks ahead.
    expect(ahead).toBeGreaterThan(150);
  });
});
