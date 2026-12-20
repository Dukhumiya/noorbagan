/** Small helpers for a phone that is offline, or "connected" with no real internet. */

export class TimeoutError extends Error {
  constructor(label: string, ms: number) {
    super(`${label} did not answer within ${ms} ms`);
    this.name = "TimeoutError";
  }
}

/** Gives up on a promise that hangs. The work itself is not cancelled, only no longer awaited. */
export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new TimeoutError(label, ms)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

const NETWORK_MESSAGE = /failed to fetch|load failed|networkerror/i;

/** True for a request that never reached the server: no internet, a timeout or an abort. */
export function isNetworkError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { name, message } = error as { name?: unknown; message?: unknown };
  if (name === "TimeoutError" || name === "AbortError") return true;
  return typeof message === "string" && NETWORK_MESSAGE.test(message);
}
