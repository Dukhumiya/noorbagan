const CHUNK_MESSAGES = [
  "failed to fetch dynamically imported module",
  "importing a module script failed",
  "error loading dynamically imported module",
];

/**
 * True when a part of the app (a game file) could not be loaded: the phone is offline,
 * or the file belongs to an older version that is no longer there.
 */
export function isChunkLoadError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { name, message } = error as { name?: unknown; message?: unknown };
  if (name === "ChunkLoadError") return true;
  if (typeof message !== "string") return false;
  const text = message.toLowerCase();
  return CHUNK_MESSAGES.some((part) => text.includes(part));
}
