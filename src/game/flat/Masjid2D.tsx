import { ITEM_PALETTE, MASJID_PALETTE } from "../palette";

/**
 * Flat drawing of the little village masjid seen from the front, standing on (0, 0) and
 * about 90 units tall. `count` pieces are built, in the order the masjid grows.
 */
export function MasjidShape({ count }: { count: number }) {
  const has = (piece: number) => count >= piece;
  return (
    <>
      {has(1) && <rect x="-42" y="-6" width="84" height="6" rx="2" fill={MASJID_PALETTE.floor} />}
      {has(2) && (
        <>
          <rect x="-34" y="-40" width="68" height="34" fill={MASJID_PALETTE.wall} />
          <path d="M-12 -6 V-26 A12 12 0 0 1 12 -26 V-6 Z" fill={MASJID_PALETTE.inside} />
          <rect x="-34" y="-12" width="68" height="3" fill={MASJID_PALETTE.trim} opacity="0.5" />
        </>
      )}
      {has(3) && (
        <path
          d="M-6 -6 V-20 A6 6 0 0 1 6 -20 V-6 Z"
          fill={MASJID_PALETTE.mihrab}
          stroke={MASJID_PALETTE.trim}
          strokeWidth="1.5"
        />
      )}
      {has(4) && (
        <>
          <rect x="-37" y="-44" width="74" height="4" rx="1" fill={MASJID_PALETTE.trim} />
          <path d="M-20 -44 A20 20 0 0 1 20 -44 Z" fill={MASJID_PALETTE.dome} />
          <circle cx="0" cy="-66" r="2.5" fill={ITEM_PALETTE.gold} />
        </>
      )}
      {has(5) && (
        <>
          <rect x="35" y="-74" width="10" height="68" fill={MASJID_PALETTE.wall} />
          <rect x="33" y="-62" width="14" height="3" fill={MASJID_PALETTE.trim} />
          <path d="M33 -74 L40 -88 L47 -74 Z" fill={MASJID_PALETTE.dome} />
        </>
      )}
      {has(6) &&
        MASJID_PALETTE.mats.map((color, index) => (
          <rect key={color} x={-10 + index * 7} y="-9" width="6" height="3" fill={color} />
        ))}
      {has(7) && (
        <>
          <rect x="-0.5" y="-37" width="1" height="5" fill={ITEM_PALETTE.lanternPost} />
          <rect x="-3" y="-32" width="6" height="7" rx="1.5" fill={ITEM_PALETTE.lanternGlass} />
        </>
      )}
      {has(8) &&
        (
          [
            [-26, -70],
            [-8, -82],
            [18, -74],
          ] as const
        ).map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <ellipse cx="0" cy="0" rx="6" ry="2.6" fill={ITEM_PALETTE.bird} />
            <path d="M-2 -1 L1 -7 L4 -1 Z" fill={ITEM_PALETTE.birdWing} />
          </g>
        ))}
    </>
  );
}
