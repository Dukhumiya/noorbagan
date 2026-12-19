import { useEffect, useState, type CSSProperties } from "react";

import { hourOf, skyAt, type SkyState } from "./time-of-day";

const CHECK_EVERY_MS = 60_000;

/** The sky for the phone's clock right now, looked at again once a minute. */
export function useSky(): SkyState {
  const [sky, setSky] = useState(() => skyAt(hourOf(new Date())));
  useEffect(() => {
    const timer = setInterval(() => setSky(skyAt(hourOf(new Date()))), CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, []);
  return sky;
}

/** The colours a screen needs to sit under this sky. */
export function skyStyle(sky: SkyState): CSSProperties {
  return {
    "--sky-top": sky.top,
    "--sky-bottom": sky.bottom,
    "--sky-ink": sky.ink === "light" ? "oklch(0.97 0.02 85)" : "var(--foreground)",
  } as CSSProperties;
}
