import { describe, expect, it } from "vitest";

import {
  applyWuduTap,
  highlightedPart,
  initialWuduState,
  showsPartName,
  waterCapacity,
  waterSaved,
  type WuduItemRule,
} from "@/features/lessons/wudu-rules";

const fard: WuduItemRule[] = [
  { id: "face", part: "face", pours: 3, water: true },
  { id: "arms", part: "arms", pours: 3, water: true },
  { id: "head", part: "head", pours: 1, water: false },
  { id: "feet", part: "feet", pours: 3, water: true },
];

describe("wudu sequence", () => {
  it("needs three pours before moving to the next part", () => {
    let state = initialWuduState(fard);
    state = applyWuduTap(state, fard, "face").state;
    state = applyWuduTap(state, fard, "face").state;
    expect(state.itemIndex).toBe(0);
    expect(state.pour).toBe(2);
    state = applyWuduTap(state, fard, "face").state;
    expect(state.itemIndex).toBe(1);
    expect(state.pour).toBe(0);
  });

  it("uses water on a wrong tap, shows a hint, and still finishes without failure", () => {
    let state = initialWuduState(fard);
    const wrong = applyWuduTap(state, fard, "feet");
    state = wrong.state;
    expect(wrong.correct).toBe(false);
    expect(state.water).toBe(waterCapacity(fard) - 1);
    expect(state.hint).toBe(true);

    for (const item of fard) {
      for (let pour = 0; pour < item.pours; pour += 1) {
        state = applyWuduTap(state, fard, item.id).state;
      }
    }
    expect(state.complete).toBe(true);
    expect(waterSaved(state)).toBe(true);
  });

  it("lets a child finish with an empty jar but gives no bonus flower", () => {
    let state = { ...initialWuduState(fard), water: 0 };
    for (const item of fard) {
      for (let pour = 0; pour < item.pours; pour += 1) {
        state = applyWuduTap(state, fard, item.id).state;
      }
    }
    expect(state.complete).toBe(true);
    expect(state.water).toBe(0);
    expect(waterSaved(state)).toBe(false);
  });

  it("reduces guidance from naming and highlighting to no advance highlight", () => {
    const initial = initialWuduState(fard);
    expect(highlightedPart(fard, initial, "highlight-name")).toBe("face");
    expect(showsPartName("highlight-name")).toBe(true);
    expect(highlightedPart(fard, initial, "highlight")).toBe("face");
    expect(showsPartName("highlight")).toBe(false);
    expect(highlightedPart(fard, initial, "hint")).toBeNull();
    const missed = applyWuduTap(initial, fard, "feet").state;
    expect(highlightedPart(fard, missed, "hint")).toBe("face");
    expect(highlightedPart(fard, missed, "none")).toBeNull();
  });
});
