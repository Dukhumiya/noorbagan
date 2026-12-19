import type { ReactNode } from "react";

import { ProfileFigure } from "@/game/flat/ProfileFigure";
import { cn } from "@/lib/utils";

/**
 * A kind note for an empty list or a small problem: the faceless child, a short line
 * and, when there is something to do, one action.
 */
export function FriendlyState({
  title,
  note,
  children,
  tone = "leaf",
  className,
}: {
  title: string;
  note?: string;
  children?: ReactNode;
  tone?: "leaf" | "sun";
  className?: string;
}) {
  const cloth = tone === "sun" ? "var(--child-sun)" : "var(--child-leaf)";
  return (
    <div className={cn("flex flex-col items-center gap-3 text-center", className)}>
      <span
        className="flex size-24 items-end justify-center overflow-hidden rounded-full"
        style={{ backgroundColor: `color-mix(in oklab, ${cloth} 30%, var(--card))` }}
      >
        <ProfileFigure cloth={cloth} className="h-[84%] w-auto" />
      </span>
      <p className="text-title font-bold">{title}</p>
      {note ? <p className="text-body text-muted-foreground">{note}</p> : null}
      {children}
    </div>
  );
}
