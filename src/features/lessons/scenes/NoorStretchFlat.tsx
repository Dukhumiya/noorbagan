import type { CSSProperties } from "react";
import { PALETTE } from "@/game/palette";
import { Character2D } from "@/game/flat/Character2D";
export function NoorStretchFlat() {
  return (
    <svg
      style={
        {
          "--c2d-skin": PALETTE.skin,
          "--c2d-noor": PALETTE.noorPanjabi,
          "--c2d-light": PALETTE.noorTupi,
          "--c2d-shoe": PALETTE.shoe,
        } as CSSProperties
      }
      viewBox="-100 -60 200 205"
      className="h-full w-full"
      role="img"
      aria-label="নূর বিশ্রাম নিচ্ছে"
    >
      <Character2D variant="noor" pose="stretch" x={0} y={0} />
    </svg>
  );
}
