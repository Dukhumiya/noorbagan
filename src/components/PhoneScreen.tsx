import type { ComponentPropsWithoutRef } from "react";

import { cn } from "@/lib/utils";

/**
 * One portrait screen: fills a phone, and stays phone-shaped on wider displays.
 * Each new screen fades in with a short soft slide.
 */
export function PhoneScreen({
  children,
  className,
  style,
  ...props
}: ComponentPropsWithoutRef<"main">) {
  return (
    <main
      {...props}
      {...(style ? { style } : {})}
      className={cn(
        "screen-enter motion-fade relative mx-auto h-dvh w-full max-w-md overflow-hidden",
        className,
      )}
    >
      {children}
    </main>
  );
}
