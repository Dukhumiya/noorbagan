import { afterEach, describe, expect, it, vi } from "vitest";

import { isNetworkError, TimeoutError, withTimeout } from "@/lib/net";
import { countPending } from "@/lib/progress/progress-rules";

afterEach(() => vi.useRealTimers());

describe("withTimeout", () => {
  it("passes a quick answer and a quick failure through", async () => {
    await expect(withTimeout(Promise.resolve(7), 1000, "x")).resolves.toBe(7);
    await expect(withTimeout(Promise.reject(new Error("no")), 1000, "x")).rejects.toThrow("no");
  });

  it("gives up on a request that never answers", async () => {
    vi.useFakeTimers();
    const hung = withTimeout(new Promise<number>(() => {}), 20_000, "sync");
    const caught = hung.catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(20_000);
    const error = await caught;
    expect(error).toBeInstanceOf(TimeoutError);
    expect(isNetworkError(error)).toBe(true);
  });
});

describe("isNetworkError", () => {
  it("knows a request that never reached the server", () => {
    expect(isNetworkError(new TypeError("Failed to fetch"))).toBe(true);
    expect(isNetworkError(new TypeError("Load failed"))).toBe(true);
    expect(isNetworkError(new TypeError("NetworkError when attempting to fetch resource."))).toBe(true);
    expect(isNetworkError(new DOMException("stopped", "AbortError"))).toBe(true);
    expect(isNetworkError({ message: "TypeError: Failed to fetch" })).toBe(true);
  });

  it("does not call a server's answer a network problem", () => {
    expect(isNetworkError(new Error("children_limit_reached"))).toBe(false);
    expect(isNetworkError({ message: "new row violates row-level security policy" })).toBe(false);
    expect(isNetworkError(undefined)).toBe(false);
  });
});

describe("rows waiting to be sent", () => {
  it("counts unsent lessons, meals and daily use of this family's children only", () => {
    const progress = [
      { childId: "a", synced: false },
      { childId: "a", synced: true },
      { childId: "gone", synced: false },
    ];
    const meals = [{ childId: "b", synced: false }];
    const usage = [
      { childId: "a", synced: false },
      { childId: "b", synced: true },
    ];
    expect(countPending([progress, meals, usage], new Set(["a", "b"]))).toBe(3);
    expect(countPending([progress, meals, usage], new Set())).toBe(0);
    expect(countPending([[], [], []], new Set(["a"]))).toBe(0);
  });
});
