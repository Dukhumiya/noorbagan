/**
 * Garden rewards: which objects a child has earned and where each one stands.
 * Pure data and maths: no React and no three.js here, so 3D and the flat garden share it.
 */
export const GARDEN_ITEM_IDS = ["mango_tree", "flower_bed", "fountain", "birds", "lantern"] as const;
export type GardenItemId = (typeof GARDEN_ITEM_IDS)[number];

export const GARDEN_ITEM_NAMES: Record<GardenItemId, string> = {
  mango_tree: "আম গাছ",
  flower_bed: "ফুলের বাগান",
  fountain: "ছোট ফোয়ারা",
  birds: "পাখি",
  lantern: "লণ্ঠন",
};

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
}

export interface GardenPlacement {
  lessonId: string;
  item: GardenItemId;
  x: number;
  z: number;
  /** A parent confirmed this lesson's mission: the item glows gold. */
  golden: boolean;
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
    .map((row) => ({ row, item: itemOf(row.lessonId) }))
    .filter((entry): entry is { row: EarnedRow; item: GardenItemId } => entry.item !== undefined)
    .sort(
      (a, b) =>
        a.row.completedAt.localeCompare(b.row.completedAt) || a.row.lessonId.localeCompare(b.row.lessonId),
    );

  const placements: GardenPlacement[] = [];
  const first = Math.max(0, earned.length - GARDEN_SLOTS.length);
  for (let index = first; index < earned.length; index += 1) {
    const entry = earned[index];
    const slot = GARDEN_SLOTS[index % GARDEN_SLOTS.length];
    if (!entry || !slot) continue;
    placements.push({
      lessonId: entry.row.lessonId,
      item: entry.item,
      x: slot[0],
      z: slot[1],
      golden: entry.row.missionConfirmed,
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
