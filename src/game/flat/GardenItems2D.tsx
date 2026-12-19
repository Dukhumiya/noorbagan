import { flatSpot, type GardenItemId, type GardenPlacement } from "../garden-items";
import { ITEM_PALETTE, PALETTE } from "../palette";
import { MasjidShape } from "./Masjid2D";

/** Flat drawing of one reward, about 80 units tall, standing on (0, 0). */
export function GardenItemShape({ item, pieces = 1 }: { item: GardenItemId; pieces?: number }) {
  switch (item) {
    case "masjid_piece":
      return <MasjidShape count={pieces} />;
    case "mango_tree":
      return (
        <>
          <rect x="-5" y="-40" width="10" height="40" rx="4" fill={PALETTE.trunk} />
          <circle cx="0" cy="-58" r="28" fill={ITEM_PALETTE.mangoLeaf} />
          <ellipse cx="-12" cy="-46" rx="4" ry="6" fill={ITEM_PALETTE.mango} />
          <ellipse cx="10" cy="-52" rx="4" ry="6" fill={ITEM_PALETTE.mango} />
          <ellipse cx="0" cy="-36" rx="4" ry="6" fill={ITEM_PALETTE.mango} />
        </>
      );
    case "flower_bed":
      return (
        <>
          <ellipse cx="0" cy="-4" rx="30" ry="9" fill={ITEM_PALETTE.soil} />
          {([-18, -6, 6, 18] as const).map((x, index) => (
            <g key={x}>
              <rect x={x - 1} y="-24" width="2" height="18" fill={PALETTE.grassDark} />
              <circle cx={x} cy="-26" r="6" fill={PALETTE.flowers[index] ?? "#ffffff"} />
            </g>
          ))}
        </>
      );
    case "fountain":
      return (
        <>
          <ellipse cx="0" cy="-6" rx="30" ry="9" fill={ITEM_PALETTE.stone} />
          <ellipse cx="0" cy="-9" rx="24" ry="6" fill={ITEM_PALETTE.water} />
          <rect x="-4" y="-38" width="8" height="30" rx="3" fill={ITEM_PALETTE.stone} />
          <ellipse cx="0" cy="-38" rx="13" ry="4" fill={ITEM_PALETTE.stone} />
          <ellipse cx="0" cy="-46" rx="4" ry="7" fill={ITEM_PALETTE.water} />
        </>
      );
    case "birds":
      return (
        <>
          {(
            [
              [-18, -64],
              [8, -78],
              [22, -56],
            ] as const
          ).map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <ellipse cx="0" cy="0" rx="9" ry="4" fill={ITEM_PALETTE.bird} />
              <path d="M-3 -1 L2 -10 L6 -1 Z" fill={ITEM_PALETTE.birdWing} />
            </g>
          ))}
        </>
      );
    case "lantern":
      return (
        <>
          <rect x="-2.5" y="-50" width="5" height="50" rx="2" fill={ITEM_PALETTE.lanternPost} />
          <rect x="-9" y="-68" width="18" height="20" rx="3" fill={ITEM_PALETTE.lanternGlass} />
          <path d="M-12 -68 L0 -78 L12 -68 Z" fill={ITEM_PALETTE.lanternPost} />
        </>
      );
  }
}

/** The earned rewards in the flat garden, far ones first so near ones cover them. */
export function GardenItems2D({ items }: { items: readonly GardenPlacement[] }) {
  return (
    <>
      {[...items]
        .sort((a, b) => a.z - b.z)
        .map((placement) => {
          // The masjid stands where the path meets the hills, behind everything else.
          const spot =
            placement.item === "masjid_piece"
              ? { x: 180, y: 302, scale: 0.5 }
              : flatSpot(placement.x, placement.z);
          return (
            <g
              key={placement.lessonId}
              transform={`translate(${spot.x} ${spot.y}) scale(${spot.scale * (placement.item === "masjid_piece" ? 1.5 : 1)})`}
              data-garden-item={placement.item}
              data-golden={placement.golden ? "true" : undefined}
            >
              {placement.golden ? (
                <>
                  <ellipse cx="0" cy="-2" rx="38" ry="11" fill="none" stroke={ITEM_PALETTE.gold} strokeWidth="5" />
                  <circle cx="0" cy="-40" r="46" fill={ITEM_PALETTE.gold} opacity="0.25" />
                </>
              ) : null}
              <GardenItemShape item={placement.item} {...(placement.pieces ? { pieces: placement.pieces } : {})} />
            </g>
          );
        })}
    </>
  );
}
