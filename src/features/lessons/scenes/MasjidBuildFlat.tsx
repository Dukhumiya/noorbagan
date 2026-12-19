import { MasjidShape } from "@/game/flat/Masjid2D";
import { MASJID_PALETTE, PALETTE } from "@/game/palette";

import type { LessonSceneProps } from "../scene-registry";

/** The flat drawing of the "masjid-build" scene: the plot and the pieces built so far. */
export function MasjidBuildFlat({ pieces = 0 }: LessonSceneProps) {
  return (
    <svg
      viewBox="-110 -170 220 220"
      className="h-full w-full"
      role="img"
      aria-label="ছোট্ট মসজিদ"
      data-scene-flat="true"
      data-pieces={pieces}
    >
      <ellipse cx="0" cy="8" rx="120" ry="30" fill={PALETTE.grass} />
      <ellipse cx="0" cy="4" rx="88" ry="14" fill={MASJID_PALETTE.plot} />
      {([-80, 80] as const).map((x) => (
        <rect key={x} x={x - 2} y="-14" width="4" height="18" rx="2" fill={MASJID_PALETTE.stake} />
      ))}
      <g transform="scale(1.7)">
        <MasjidShape count={pieces} />
      </g>
    </svg>
  );
}
