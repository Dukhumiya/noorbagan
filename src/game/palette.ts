/** Scene colours. three.js materials cannot read CSS tokens, so the garden keeps its own. */
export const PALETTE = {
  skin: "#e9c2a0",
  noorPanjabi: "#5aa9a3",
  noorTrousers: "#f4efe2",
  noorTupi: "#fbf8ef",
  aminaDress: "#e79aa0",
  aminaHijab: "#f6e3b8",
  shoe: "#8a6a4f",
  grass: "#9ccf7c",
  grassDark: "#7fbd66",
  hill: "#b5dc97",
  path: "#ecd9ad",
  pond: "#8fd0e6",
  pondEdge: "#d9c79f",
  trunk: "#a47850",
  leaf: "#6fb56a",
  leafLight: "#8fca78",
  bush: "#7cc072",
  rock: "#cfc6b6",
  cloud: "#ffffff",
  flowers: ["#f6a6b8", "#f9d46b", "#ffffff", "#f3a26d", "#c9a7ec"],
} as const;

/** Colours of the garden rewards. */
export const ITEM_PALETTE = {
  mango: "#f6b23c",
  mangoLeaf: "#4f9d55",
  soil: "#b98a5e",
  stone: "#d8d2c6",
  water: "#8fd0e6",
  bird: "#f3ead7",
  birdWing: "#c98f5a",
  lanternPost: "#7a6650",
  lanternGlass: "#ffe9a3",
  gold: "#f7c948",
} as const;

/** Colours of the little village masjid and the prayer mat. */
export const MASJID_PALETTE = {
  floor: "#d8d2c6",
  wall: "#f7f1e3",
  inside: "#cdbf9e",
  trim: "#3f8f6b",
  dome: "#4f9d76",
  mihrab: "#eadfc4",
  mats: ["#c9665a", "#4f86a8", "#d9a441"],
  plot: "#b98a5e",
  stake: "#a47850",
  prayerMat: "#4f86a8",
  prayerMatEdge: "#d9a441",
} as const;
