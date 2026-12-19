/**
 * The salah postures as plain numbers, shared by the 3D figure and the flat posture cards.
 * Pure data and maths: no React and no three.js here.
 * Each posture is the body seen from the side: x is forward, y is up, in scene units.
 * The figure has no face; a posture is told by the body alone.
 */
export const SALAH_POSES = ["qiyam", "ruku", "qawmah", "sujud", "sitting", "salam"] as const;
export type SalahPoseId = (typeof SALAH_POSES)[number];

export const SALAH_JOINTS = [
  "toe",
  "ankle",
  "knee",
  "hip",
  "shoulder",
  "head",
  "elbow",
  "hand",
] as const;
export type SalahJoint = (typeof SALAH_JOINTS)[number];
export type SalahPoint = readonly [number, number];
export type SalahPosePoints = Readonly<Record<SalahJoint, SalahPoint>>;

const STANDING = {
  toe: [0.13, 0.03],
  ankle: [0, 0.05],
  knee: [0, 0.34],
  hip: [0, 0.62],
  shoulder: [0, 1.02],
  head: [0, 1.2],
} as const;

const SITTING: SalahPosePoints = {
  toe: [-0.37, 0.03],
  ankle: [-0.31, 0.07],
  knee: [0, 0.07],
  hip: [-0.26, 0.2],
  shoulder: [-0.24, 0.6],
  head: [-0.23, 0.78],
  elbow: [-0.19, 0.4],
  hand: [-0.06, 0.21],
};

export const SALAH_POSE_POINTS: Record<SalahPoseId, SalahPosePoints> = {
  qiyam: { ...STANDING, elbow: [0.02, 0.78], hand: [0.14, 0.66] },
  qawmah: { ...STANDING, elbow: [0, 0.78], hand: [0.01, 0.55] },
  ruku: {
    toe: [0.13, 0.03],
    ankle: [0, 0.05],
    knee: [0, 0.34],
    hip: [-0.08, 0.62],
    shoulder: [0.31, 0.68],
    head: [0.49, 0.68],
    elbow: [0.2, 0.52],
    hand: [0.04, 0.38],
  },
  sujud: {
    toe: [-0.37, 0.03],
    ankle: [-0.31, 0.07],
    knee: [0, 0.07],
    hip: [-0.04, 0.37],
    shoulder: [0.31, 0.22],
    head: [0.47, 0.12],
    elbow: [0.33, 0.11],
    hand: [0.42, 0.03],
  },
  sitting: SITTING,
  salam: SITTING,
};

/** How far each hand is from the middle of the body, to the side. */
export const SALAH_HAND_SPREAD: Record<SalahPoseId, number> = {
  qiyam: 0.04,
  qawmah: 0.2,
  ruku: 0.1,
  sujud: 0.16,
  sitting: 0.1,
  salam: 0.1,
};

/** The posture a figure starts from before it slowly moves into the one being taught. */
export const SALAH_REST: SalahPoseId = "qawmah";

export type SalahTurn = "none" | "right" | "left" | "both";

/** Salam turns the head: first to the right, then to the left. Other postures look ahead. */
export function salahTurn(pose: SalahPoseId, line: number): SalahTurn {
  if (pose !== "salam") return "none";
  return line <= 0 ? "right" : "left";
}

export function isSalahPose(value: unknown): value is SalahPoseId {
  return SALAH_POSES.some((pose) => pose === value);
}
