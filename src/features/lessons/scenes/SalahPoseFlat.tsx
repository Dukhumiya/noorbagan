import { MASJID_PALETTE, PALETTE } from "@/game/palette";
import type { CharacterVariant } from "@/game/poses";
import {
  SALAH_POSE_POINTS,
  salahTurn,
  type SalahPoint,
  type SalahPoseId,
  type SalahTurn,
} from "@/game/salah-poses";
import { childColorVar } from "@/lib/family/child-rules";

import type { LessonSceneProps } from "../scene-registry";

const at = (point: SalahPoint): [number, number] => [point[0] * 100, -point[1] * 100];

/**
 * A faceless child in one salah posture, seen from the side and standing on (0, 0).
 * It fits a viewBox of about -60 -140 150 150. The head is a plain shape with no features.
 */
export function SalahFigure2D({
  posture,
  variant,
  cloth,
  turn = "none",
}: {
  posture: SalahPoseId;
  variant: CharacterVariant;
  cloth: string;
  turn?: SalahTurn;
}) {
  const pose = SALAH_POSE_POINTS[posture];
  const limb = (from: SalahPoint, to: SalahPoint, width: number, color: string) => {
    const [x1, y1] = at(from);
    const [x2, y2] = at(to);
    return (
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} strokeLinecap="round" />
    );
  };
  const noor = variant === "noor";
  const [hx, hy] = at(pose.head);
  const [sx, sy] = at(pose.shoulder);
  // "Up" along the neck, and "forward" across it: where the tupi sits and the hijab opens.
  const length = Math.hypot(hx - sx, hy - sy) || 1;
  const up: [number, number] = [(hx - sx) / length, (hy - sy) / length];
  const forward: [number, number] = [-up[1], up[0]];
  const [handX, handY] = at(pose.hand);
  return (
    <g data-posture={posture} data-turn={turn}>
      {limb(pose.ankle, pose.toe, 9, PALETTE.skin)}
      {limb(pose.knee, pose.ankle, noor ? 13 : 24, noor ? PALETTE.noorTrousers : cloth)}
      {limb(pose.hip, pose.knee, noor ? 21 : 28, cloth)}
      {limb(pose.hip, pose.shoulder, 31, cloth)}
      {!noor && limb(pose.shoulder, pose.head, 32, PALETTE.aminaHijab)}
      {noor ? (
        <>
          <circle cx={hx} cy={hy} r="14" fill={PALETTE.skin} />
          <line
            x1={hx + up[0] * 9}
            y1={hy + up[1] * 9}
            x2={hx + up[0] * 16}
            y2={hy + up[1] * 16}
            stroke={PALETTE.noorTupi}
            strokeWidth="22"
          />
        </>
      ) : (
        <>
          <circle cx={hx - forward[0] * 2} cy={hy - forward[1] * 2} r="17" fill={PALETTE.aminaHijab} />
          <circle cx={hx + forward[0] * 6} cy={hy + forward[1] * 6} r="10" fill={PALETTE.skin} />
        </>
      )}
      {limb(pose.shoulder, pose.elbow, 12, cloth)}
      {limb(pose.elbow, pose.hand, 11, cloth)}
      <circle cx={handX} cy={handY} r="6" fill={PALETTE.skin} />
      {(turn === "right" || turn === "both") && (
        <path
          d={`M${hx + 4} ${hy - 24} q20 4 22 22 m-7 -8 l7 9 l6 -10`}
          fill="none"
          stroke={MASJID_PALETTE.trim}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {(turn === "left" || turn === "both") && (
        <path
          d={`M${hx - 4} ${hy - 24} q-20 4 -22 22 m7 -8 l-7 9 l-6 -10`}
          fill="none"
          stroke={MASJID_PALETTE.trim}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={turn === "both" ? "1 0" : "6 6"}
        />
      )}
    </g>
  );
}

/** The flat drawing of the "salah-pose" scene, for phones that cannot draw 3D. */
export function SalahPoseFlat({ line, posture = "qiyam", character = "noor", color = "leaf" }: LessonSceneProps) {
  return (
    <svg
      viewBox="-100 -160 210 200"
      className="h-full w-full"
      role="img"
      aria-label="সালাতের ভঙ্গি"
      data-scene-flat="true"
    >
      <ellipse cx="5" cy="6" rx="110" ry="26" fill={PALETTE.grass} />
      <rect x="-62" y="-4" width="134" height="12" rx="5" fill={MASJID_PALETTE.prayerMat} />
      <rect x="-62" y="-4" width="10" height="12" rx="4" fill={MASJID_PALETTE.prayerMatEdge} />
      <SalahFigure2D
        posture={posture}
        variant={character}
        cloth={childColorVar(color)}
        turn={salahTurn(posture, line)}
      />
    </svg>
  );
}
