/**
 * Pose system shared by নূর and আমিনা, in 3D and in the flat fallback.
 * Pure data and maths: no React and no three.js here.
 * Characters have no face, so every feeling is told through these body poses.
 */

export const POSE_NAMES = ["idle", "wave", "happy", "thinking", "encouraging", "stretch"] as const;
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
  /** Breathing, from -1 (out) to 1 (in). */
  breath: number;
  /** The head turning to look around; 0 looks straight ahead. */
  headTurn: number;
  /** Weight resting on the left (-1) or the right (1) foot. */
  weight: number;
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
  breath: 0,
  headTurn: 0,
  weight: 0,
};

const smooth = (edge0: number, edge1: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return k * k * (3 - 2 * k);
};

/** Mostly looks ahead; now and then turns slowly to one side, rests there, and comes back. */
export function lookAround(t: number): number {
  const wave = Math.sin(t * 0.29);
  return Math.sign(wave) * smooth(0.55, 0.92, Math.abs(wave)) * 0.34;
}

/** Where every joint should be for a pose at time `t` (seconds). */
export function poseTargets(pose: PoseName, t: number): Joints {
  // Every pose breathes; only the idle pose shifts its weight and looks around.
  const breath = Math.sin(t * 1.45);
  const weight = Math.sin(t * 0.37);
  const turn = lookAround(t);
  switch (pose) {
    case "idle":
      return {
        ...REST,
        armLRaise: REST.armLRaise + breath * 0.03,
        armRRaise: REST.armRRaise + breath * 0.03,
        sway: weight * 0.035,
        headTilt: Math.sin(t * 0.7) * 0.03 + turn * 0.12,
        breath,
        headTurn: turn,
        weight,
      };
    case "stretch":
      return {...REST, armLRaise:2.8, armRRaise:2.8, elbowL:0.2, elbowR:0.2, sway:Math.sin(t*0.6)*0.04, breath};
    case "wave":
      return {
        ...REST,
        breath,
        armRRaise: 2.15,
        elbowR: 0.55 + Math.sin(t * 9) * 0.45,
        sway: -0.05,
        headTilt: -0.08,
      };
    case "happy":
      return {
        ...REST,
        breath,
        armLRaise: 2.5,
        armRRaise: 2.5,
        elbowL: 0.25,
        elbowR: 0.25,
        hop: Math.abs(Math.sin(t * 6)) * 0.22,
      };
    case "thinking":
      return {
        ...REST,
        breath,
        armRRaise: 0.55,
        armRForward: 1.15,
        elbowR: 2.1,
        headTilt: 0.2,
        sway: 0.04,
      };
    case "encouraging":
      return {
        ...REST,
        breath,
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
