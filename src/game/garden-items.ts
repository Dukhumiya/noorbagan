/**
 * Garden rewards: which objects a child has earned and where each one stands.
 * Pure data and maths: no React and no three.js here, so 3D and the flat garden share it.
 */
export const GARDEN_ITEM_IDS = [
  "mango_tree",
  "flower_bed",
  "fountain",
  "birds",
  "lantern",
  "masjid_piece",
] as const;
export type GardenItemId = (typeof GARDEN_ITEM_IDS)[number];
/** Items that each take a spot of their own. Masjid pieces all join one masjid instead. */
export type SlotItemId = Exclude<GardenItemId, "masjid_piece">;

/** The little masjid grows in this order, one piece for each finished masjid lesson. */
export const MASJID_PIECES = [
  "floor",
  "walls",
  "mihrab",
  "dome",
  "minaret",
  "mats",
  "lantern",
  "birds",
] as const;
export type MasjidPiece = (typeof MASJID_PIECES)[number];
export const MASJID_PIECE_NAMES: Record<MasjidPiece, string> = {
  floor: "মসজিদের মেঝে",
  walls: "মসজিদের দেয়াল",
  mihrab: "মিহরাব",
  dome: "গম্বুজ",
  minaret: "মিনার",
  mats: "জায়নামাজ",
  lantern: "মসজিদের লণ্ঠন",
  birds: "মসজিদের পাখি",
};
/** Where the masjid stands in the garden (x, z): on the far hill past the path, beyond every reward spot. */
export const MASJID_SPOT: readonly [number, number] = [0, -12];
/** How high the hill is at that spot. */
export const MASJID_HEIGHT = 1.95;

export const GARDEN_ITEM_NAMES: Record<GardenItemId, string> = {
  mango_tree: "আম গাছ",
  flower_bed: "ফুলের বাগান",
  fountain: "ছোট ফোয়ারা",
  birds: "পাখি",
  lantern: "লণ্ঠন",
  masjid_piece: "মসজিদের একটি অংশ",
};

/** How many masjid pieces these finished lessons have earned (never more than the masjid has). */
export function masjidPieceCount(
  rows: readonly { lessonId: string }[],
  itemOf: (lessonId: string) => GardenItemId | undefined,
): number {
  const lessons = new Set(
    rows.filter((row) => itemOf(row.lessonId) === "masjid_piece").map((row) => row.lessonId),
  );
  return Math.min(lessons.size, MASJID_PIECES.length);
}

/** The name shown for a reward; a masjid piece is named after the piece that was just built. */
export function rewardName(item: GardenItemId, pieces = 0): string {
  const piece = item === "masjid_piece" ? MASJID_PIECES[pieces - 1] : undefined;
  return piece ? MASJID_PIECE_NAMES[piece] : GARDEN_ITEM_NAMES[item];
}

export function isGardenItemId(value: unknown): value is GardenItemId {
  return GARDEN_ITEM_IDS.some((id) => id === value);
}

/** Free spots in the garden (x, z), clear of the path, the pond, the trees and the children. */
export const GARDEN_SLOTS: readonly (readonly [number, number])[] = [
  [-1.25, -1.3],
  [1.25, -0.5],
  [-1.3, -3.9],
  [1.05, -3.6],
  [-1.1, -7.8],
  [1.1, -8.6],
  [-0.95, -10.6],
  [0.95, -11.4],
];

export interface EarnedRow {
  lessonId: string;
  completedAt: string;
  missionConfirmed: boolean;
  /** Wudu lessons can earn one extra flower bed by saving water. */
  waterSaved?: boolean;
}

export interface GardenPlacement {
  lessonId: string;
  item: GardenItemId;
  x: number;
  z: number;
  /** A parent confirmed this lesson's mission: the item glows gold. */
  golden: boolean;
  /** Only for the masjid: how many of its pieces are built. */
  pieces?: number;
}

/**
 * One item per finished lesson, in the order the lessons were finished. An item keeps its
 * spot for good; when every spot is taken, the newest items take over the oldest spots.
 */
export function gardenPlacements(
  rows: readonly EarnedRow[],
  itemOf: (lessonId: string) => GardenItemId | undefined,
): GardenPlacement[] {
  const earned = rows
    .flatMap((row) => {
      const item = itemOf(row.lessonId);
      if (item === undefined || item === "masjid_piece") return [];
      const entries: { row: EarnedRow; item: GardenItemId; bonus: boolean }[] = [
        { row, item, bonus: false },
      ];
      if (row.waterSaved) entries.push({ row, item: "flower_bed", bonus: true });
      return entries;
    })
    .sort(
      (a, b) =>
        a.row.completedAt.localeCompare(b.row.completedAt) ||
        a.row.lessonId.localeCompare(b.row.lessonId) ||
        Number(a.bonus) - Number(b.bonus),
    );

  const placements: GardenPlacement[] = [];
  const first = Math.max(0, earned.length - GARDEN_SLOTS.length);
  for (let index = first; index < earned.length; index += 1) {
    const entry = earned[index];
    const slot = GARDEN_SLOTS[index % GARDEN_SLOTS.length];
    if (!entry || !slot) continue;
    placements.push({
      lessonId: entry.bonus ? `${entry.row.lessonId}:water-flower` : entry.row.lessonId,
      item: entry.item,
      x: slot[0],
      z: slot[1],
      golden: entry.row.missionConfirmed,
    });
  }
  const pieces = masjidPieceCount(rows, itemOf);
  if (pieces > 0) {
    placements.push({
      lessonId: "little-masjid",
      item: "masjid_piece",
      x: MASJID_SPOT[0],
      z: MASJID_SPOT[1],
      golden: rows.some((row) => row.missionConfirmed && itemOf(row.lessonId) === "masjid_piece"),
      pieces,
    });
  }
  return placements;
}

/** Where a garden spot lands in the flat drawing (360 x 560), and how big things look there. */
export function flatSpot(x: number, z: number): { x: number; y: number; scale: number } {
  const scale = 8 / (8 - z);
  // Kept at least 95 units from the middle, where the two children stand.
  const offset = Math.max(Math.abs(x) * 95 * scale, 95);
  return { x: 180 + Math.sign(x || 1) * offset, y: 300 + 170 * scale, scale };
}
