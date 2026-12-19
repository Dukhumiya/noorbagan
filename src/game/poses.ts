/**
 * Pose system shared by নূর and আমিনা, in 3D and in the flat fallback.
 * Pure data and maths: no React and no three.js here.
 * Characters have no face, so every feeling is told through these body poses.
 */

export const POSE_NAMES = ["idle", "wave", "happy", "thinking", "encouraging"] as const;
export type PoseName = (typeof POSE_NAMES)[number];
export type CharacterVariant = "noor" | "amina";

/** Angles in radians. "Raise" is 0 with the arm hanging down and about 3 straight up. */
export interface Joints {
  armLRaise: number;
  armLForward: number;
  elbowL: number;
  armRRaise: number;
  armRForward: number;
  elbowR: number;
  /** Lean of the whole body towards the viewer. */
  lean: number;
  /** Side-to-side sway of the whole body. */
  sway: number;
  headTilt: number;
  /** Height above the ground, in scene units. */
  hop: number;
}

const REST: Joints = {
  armLRaise: 0.14,
  armLForward: 0,
  elbowL: 0.1,
  armRRaise: 0.14,
  armRForward: 0,
  elbowR: 0.1,
  lean: 0,
  sway: 0,
  headTilt: 0,
  hop: 0,
};

/** Where every joint should be for a pose at time `t` (seconds). */
export function poseTargets(pose: PoseName, t: number): Joints {
  const breath = Math.sin(t * 1.6) * 0.03;
  switch (pose) {
    case "idle":
      return {
        ...REST,
        armLRaise: REST.armLRaise + breath,
        armRRaise: REST.armRRaise + breath,
        sway: Math.sin(t * 1.1) * 0.035,
        headTilt: Math.sin(t * 0.7) * 0.05,
      };
    case "wave":
      return {
        ...REST,
        armRRaise: 2.15,
        elbowR: 0.55 + Math.sin(t * 9) * 0.45,
        sway: -0.05,
        headTilt: -0.08,
      };
    case "happy":
      return {
        ...REST,
        armLRaise: 2.5,
        armRRaise: 2.5,
        elbowL: 0.25,
        elbowR: 0.25,
        hop: Math.abs(Math.sin(t * 6)) * 0.22,
      };
    case "thinking":
      return {
        ...REST,
        armRRaise: 0.55,
        armRForward: 1.15,
        elbowR: 2.1,
        headTilt: 0.2,
        sway: 0.04,
      };
    case "encouraging":
      return {
        ...REST,
        armLRaise: 0.95,
        armRRaise: 0.95,
        armLForward: 0.55,
        armRForward: 0.55,
        elbowL: 0.35,
        elbowR: 0.35,
        lean: 0.12,
      };
  }
}

/** Moves `current` a fraction `k` (0 to 1) of the way to `target`, in place. */
export function easeJoints(current: Joints, target: Joints, k: number): void {
  for (const key of Object.keys(current) as (keyof Joints)[]) {
    current[key] += (target[key] - current[key]) * k;
  }
}

export function restJoints(): Joints {
  return { ...REST };
}
