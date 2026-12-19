import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** One portrait screen: fills a phone, and stays phone-shaped on wider displays. */
export function PhoneScreen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main className={cn("relative mx-auto h-dvh w-full max-w-md overflow-hidden", className)}>
      {children}
    </main>
  );
}
