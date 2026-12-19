import { describe, expect, it } from "vitest";

import { DAY_SKY, hourOf, LIGHT_INK_BELOW, skyAt, skyPhase } from "@/lib/time-of-day";

describe("sky by the device clock", () => {
  it("names the phase for the fixed hours", () => {
    expect(skyPhase(4.99)).toBe("night");
    expect(skyPhase(5)).toBe("dawn");
    expect(skyPhase(7)).toBe("day");
    expect(skyPhase(14.99)).toBe("day");
    expect(skyPhase(15)).toBe("golden");
    expect(skyPhase(17.5)).toBe("dusk");
    expect(skyPhase(19)).toBe("night");
    expect(skyPhase(23.5)).toBe("night");
  });

  it("reads hours and minutes from the device clock", () => {
    expect(hourOf(new Date(2026, 0, 1, 17, 30))).toBe(17.5);
  });

  it("shows the moon and stars only at night", () => {
    expect(skyAt(12).night).toBe(0);
    expect(skyAt(22).night).toBe(1);
    expect(skyAt(2).night).toBe(1);
  });

  it("blends smoothly between looks, never jumping", () => {
    let previous = skyAt(0);
    for (let hour = 0.05; hour <= 24; hour += 0.05) {
      const now = skyAt(hour);
      expect(Math.abs(now.night - previous.night)).toBeLessThan(0.12);
      expect(Math.abs(now.hemiPower - previous.hemiPower)).toBeLessThan(0.12);
      expect(Math.abs(now.sunPower - previous.sunPower)).toBeLessThan(0.12);
      previous = now;
    }
  });

  it("dims the two lights at night without switching them off", () => {
    const night = skyAt(23);
    expect(night.hemiPower).toBeLessThan(DAY_SKY.hemiPower);
    expect(night.sunPower).toBeLessThan(DAY_SKY.sunPower);
    expect(night.hemiPower).toBeGreaterThan(0.5);
  });

  it("uses light ink exactly when the sky is dark", () => {
    for (let hour = 0; hour < 24; hour += 0.25) {
      const sky = skyAt(hour);
      const lightness = Number(/oklch\(([\d.]+)/.exec(sky.top)?.[1]);
      expect(sky.ink).toBe(lightness < LIGHT_INK_BELOW ? "light" : "dark");
    }
    expect(skyAt(12).ink).toBe("dark");
    expect(skyAt(23).ink).toBe("light");
  });

  it("gives lessons steady daylight", () => {
    expect(DAY_SKY.phase).toBe("day");
    expect(DAY_SKY).toEqual(skyAt(12));
  });
});
