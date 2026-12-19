import type { LessonSceneProps } from "../scene-registry";
import { PALETTE, ITEM_PALETTE } from "@/game/palette";

export function PlateDrawing({ glow = false }: { glow?: boolean }) {
  return (
    <g>
      <ellipse
        cx="180"
        cy="235"
        rx="104"
        ry="55"
        fill={glow ? ITEM_PALETTE.gold : PALETTE.noorTupi}
      />
      <ellipse cx="180" cy="235" rx="86" ry="41" fill={PALETTE.path} />
      <ellipse cx="150" cy="233" rx="44" ry="26" fill={PALETTE.noorTupi} />
      <ellipse cx="213" cy="236" rx="28" ry="22" fill={ITEM_PALETTE.mango} />
      <path d="M110 298 Q175 325 232 291 Q184 346 119 321 Z" fill={ITEM_PALETTE.mango} />
    </g>
  );
}
export function HandDrawing({ right }: { right: boolean }) {
  return (
    <svg viewBox="0 0 100 120" className="size-20" aria-hidden="true">
      <g transform={right ? undefined : "translate(100 0) scale(-1 1)"} fill={PALETTE.skin}>
        <rect x="28" y="45" width="53" height="57" rx="18" />
        <rect x="28" y="15" width="11" height="48" rx="6" />
        <rect x="42" y="6" width="11" height="56" rx="6" />
        <rect x="56" y="13" width="11" height="48" rx="6" />
        <rect x="70" y="26" width="11" height="37" rx="6" />
        <rect x="12" y="51" width="19" height="49" rx="9" transform="rotate(-25 22 70)" />
      </g>
    </svg>
  );
}
export function MealSceneFlat({
  kind,
  count = 0,
  solved = false,
}: LessonSceneProps & { kind: string }) {
  return (
    <svg
      viewBox="0 0 360 360"
      className="h-full w-full"
      role="img"
      aria-label={
        kind === "wash-hands"
          ? "হাত ধোয়ার কলসি"
          : kind === "dining-mat"
            ? "দস্তরখানে আমিনা"
            : "খাবারের প্লেট"
      }
      data-scene-flat="true"
    >
      <rect width="360" height="360" rx="32" fill={PALETTE.path} />
      {kind === "wash-hands" ? (
        <g>
          <ellipse cx="180" cy="280" rx="110" ry="35" fill={PALETTE.pondEdge} />
          <ellipse cx="180" cy="275" rx="92" ry="26" fill={PALETTE.pond} />
          <ellipse cx="114" cy="122" rx="45" ry="65" fill={PALETTE.trunk} />
          <rect x="100" y="48" width="28" height="30" rx="5" fill={PALETTE.trunk} />
          <path d="M145 90 L214 105 L210 123 L150 112 Z" fill={PALETTE.trunk} />
          <path d="M208 120 L213 257" stroke={PALETTE.pond} strokeWidth="10" />
          {[0, 1, 2].map((n) => (
            <circle
              key={n}
              cx={202 + (n % 2) * 14}
              cy={155 + n * 32}
              r={n < count ? 8 : 13}
              fill={PALETTE.pond}
            />
          ))}
        </g>
      ) : (
        <>
          {kind === "dining-mat" && (
            <g>
              <rect
                x="12"
                y="12"
                width="336"
                height="336"
                rx="12"
                fill="none"
                stroke={PALETTE.noorPanjabi}
                strokeWidth="12"
              />
              <rect
                x="26"
                y="26"
                width="308"
                height="308"
                rx="8"
                fill="none"
                stroke={PALETTE.aminaDress}
                strokeWidth="3"
              />
              <ellipse cx="180" cy="137" rx="65" ry="28" fill={PALETTE.aminaDress} />
              <path
                d="M150 85 Q180 66 210 85 L238 150 Q180 174 122 150 Z"
                fill={PALETTE.aminaDress}
              />
              <path
                d="M150 58 Q147 17 180 17 Q213 17 210 58 L221 99 Q180 116 139 99 Z"
                fill={PALETTE.aminaHijab}
              />
              <ellipse cx="180" cy="56" rx="21" ry="25" fill={PALETTE.skin} />
            </g>
          )}
          <PlateDrawing glow={solved} />
        </>
      )}
    </svg>
  );
}
