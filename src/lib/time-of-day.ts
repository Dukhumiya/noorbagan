/**
 * The garden's sky follows the phone's own clock: dawn, day, golden afternoon, dusk, night.
 * Fixed hours, the same all year. No location, no prayer times, nothing counts down.
 * Plain data and maths: no React and no three.js here.
 */

export const SKY_PHASES = ["dawn", "day", "golden", "dusk", "night"] as const;
export type SkyPhase = (typeof SKY_PHASES)[number];

/** The hour of the day as a number: 17.5 is half past five in the afternoon. */
export function hourOf(date: Date): number {
  return date.getHours() + date.getMinutes() / 60;
}

export function skyPhase(hour: number): SkyPhase {
  if (hour >= 5 && hour < 7) return "dawn";
  if (hour >= 7 && hour < 15) return "day";
  if (hour >= 15 && hour < 17.5) return "golden";
  if (hour >= 17.5 && hour < 19) return "dusk";
  return "night";
}

type Oklch = readonly [lightness: number, chroma: number, hue: number];
type Rgb = readonly [number, number, number];

interface Look {
  top: Oklch;
  bottom: Oklch;
  hemiSky: Rgb;
  hemiGround: Rgb;
  hemiPower: number;
  sun: Rgb;
  sunPower: number;
  cloud: Rgb;
  /** 0 by day, 1 at night: how much of the moon and stars shows. */
  night: number;
  /** How strongly the low sun glows near the horizon. */
  glow: number;
}

const LOOKS: Record<SkyPhase, Look> = {
  dawn: {
    top: [0.8, 0.06, 255],
    bottom: [0.93, 0.07, 60],
    hemiSky: [255, 236, 228],
    hemiGround: [214, 226, 190],
    hemiPower: 1.8,
    sun: [255, 220, 190],
    sunPower: 1.2,
    cloud: [255, 240, 232],
    night: 0,
    glow: 0.8,
  },
  day: {
    top: [0.87, 0.065, 225],
    bottom: [0.965, 0.045, 95],
    hemiSky: [255, 255, 255],
    hemiGround: [220, 235, 196],
    hemiPower: 2.1,
    sun: [255, 243, 214],
    sunPower: 1.5,
    cloud: [255, 255, 255],
    night: 0,
    glow: 0.3,
  },
  golden: {
    top: [0.84, 0.06, 235],
    bottom: [0.93, 0.1, 80],
    hemiSky: [255, 242, 216],
    hemiGround: [226, 228, 180],
    hemiPower: 2,
    sun: [255, 210, 140],
    sunPower: 1.6,
    cloud: [255, 244, 222],
    night: 0,
    glow: 1,
  },
  dusk: {
    top: [0.52, 0.09, 285],
    bottom: [0.82, 0.11, 45],
    hemiSky: [232, 210, 238],
    hemiGround: [170, 180, 170],
    hemiPower: 1.5,
    sun: [255, 178, 140],
    sunPower: 1,
    cloud: [236, 200, 214],
    night: 0.35,
    glow: 0.55,
  },
  night: {
    top: [0.26, 0.06, 265],
    bottom: [0.42, 0.07, 275],
    hemiSky: [206, 213, 240],
    hemiGround: [96, 122, 112],
    hemiPower: 1.5,
    sun: [216, 223, 255],
    sunPower: 0.85,
    cloud: [92, 108, 160],
    night: 1,
    glow: 0,
  },
};

/** The look is fully one phase at these hours and blends smoothly in between. */
const ANCHORS: readonly (readonly [hour: number, phase: SkyPhase])[] = [
  [0, "night"],
  [4.5, "night"],
  [6, "dawn"],
  [7.5, "day"],
  [14.5, "day"],
  [16.25, "golden"],
  [18.25, "dusk"],
  [19.5, "night"],
  [24, "night"],
];

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Hues blend the short way round the colour wheel, so dusk passes through pink, not green. */
function mixHue(a: number, b: number, k: number): number {
  const turn = ((b - a + 540) % 360) - 180;
  return (a + turn * k + 360) % 360;
}

function mixOklch(a: Oklch, b: Oklch, k: number): Oklch {
  return [mix(a[0], b[0], k), mix(a[1], b[1], k), mixHue(a[2], b[2], k)];
}

function mixRgb(a: Rgb, b: Rgb, k: number): Rgb {
  return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
}

const css = ([l, c, h]: Oklch) => `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`;
const hex = (rgb: Rgb) =>
  `#${rgb.map((part) => Math.round(part).toString(16).padStart(2, "0")).join("")}`;

/** Below this sky lightness, words on the sky switch to a light ink to stay readable. */
export const LIGHT_INK_BELOW = 0.6;

export interface SkyState {
  phase: SkyPhase;
  /** CSS colours of the sky gradient. */
  top: string;
  bottom: string;
  /** Which ink keeps words readable on this sky. */
  ink: "dark" | "light";
  hemiSky: string;
  hemiGround: string;
  hemiPower: number;
  sunColor: string;
  sunPower: number;
  cloud: string;
  night: number;
  glow: number;
}

export function skyAt(hour: number): SkyState {
  const h = ((hour % 24) + 24) % 24;
  let index = 0;
  while (index < ANCHORS.length - 2 && h >= (ANCHORS[index + 1]?.[0] ?? 24)) index += 1;
  const from = ANCHORS[index] ?? ([0, "night"] as const);
  const to = ANCHORS[index + 1] ?? ([24, "night"] as const);
  const span = to[0] - from[0];
  const linear = span > 0 ? (h - from[0]) / span : 0;
  // Ease in and out, so the sky lingers on each look.
  const k = linear * linear * (3 - 2 * linear);
  const a = LOOKS[from[1]];
  const b = LOOKS[to[1]];
  const top = mixOklch(a.top, b.top, k);

  return {
    phase: skyPhase(h),
    top: css(top),
    bottom: css(mixOklch(a.bottom, b.bottom, k)),
    ink: top[0] < LIGHT_INK_BELOW ? "light" : "dark",
    hemiSky: hex(mixRgb(a.hemiSky, b.hemiSky, k)),
    hemiGround: hex(mixRgb(a.hemiGround, b.hemiGround, k)),
    hemiPower: mix(a.hemiPower, b.hemiPower, k),
    sunColor: hex(mixRgb(a.sun, b.sun, k)),
    sunPower: mix(a.sunPower, b.sunPower, k),
    cloud: hex(mixRgb(a.cloud, b.cloud, k)),
    night: mix(a.night, b.night, k),
    glow: mix(a.glow, b.glow, k),
  };
}

/** Steady daylight, used inside lessons so a lesson looks the same at any hour. */
export const DAY_SKY: SkyState = skyAt(12);
