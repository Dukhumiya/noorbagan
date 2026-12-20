import { describe, expect, it, vi } from "vitest";

import { isChunkLoadError } from "@/lib/pwa/chunk-error";
import { resetUpdateStore, setUpdateReady, updateStore } from "@/lib/pwa/update-store";

describe("a game file that cannot load", () => {
  it("recognises every browser's wording", () => {
    for (const message of [
      "Failed to fetch dynamically imported module: https://x/assets/a.js",
      "Importing a module script failed.",
      "error loading dynamically imported module",
    ])
      expect(isChunkLoadError(new TypeError(message)), message).toBe(true);
    const chunk = new Error("Loading chunk 4 failed");
    chunk.name = "ChunkLoadError";
    expect(isChunkLoadError(chunk)).toBe(true);
  });

  it("leaves other problems alone", () => {
    expect(isChunkLoadError(new Error("Cannot read properties of undefined"))).toBe(false);
    expect(isChunkLoadError(new TypeError("Failed to fetch"))).toBe(false);
    expect(isChunkLoadError("Failed to fetch dynamically imported module")).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
  });
});

describe("the waiting-update store", () => {
  it("starts empty, tells listeners when an update waits, and resets", () => {
    resetUpdateStore();
    expect(updateStore.getState().updateReady).toBe(false);
    const listener = vi.fn();
    const stop = updateStore.subscribe(listener);

    setUpdateReady(true);
    expect(updateStore.getState().updateReady).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    setUpdateReady(true);
    expect(listener).toHaveBeenCalledTimes(1);

    resetUpdateStore();
    expect(updateStore.getState().updateReady).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);

    stop();
    setUpdateReady(true);
    expect(listener).toHaveBeenCalledTimes(2);
    resetUpdateStore();
  });
});
