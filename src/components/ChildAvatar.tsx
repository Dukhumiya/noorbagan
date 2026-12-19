import { ProfileFigure } from "@/game/flat/ProfileFigure";
import { childColorVar, type ChildColor } from "@/lib/family/child-rules";
import { cn } from "@/lib/utils";

/** A profile's coloured circle with the faceless child inside. */
export function ChildAvatar({ color, className }: { color: ChildColor; className?: string }) {
  const tone = childColorVar(color);
  return (
    <span
      className={cn("flex shrink-0 items-end justify-center overflow-hidden rounded-full border-4", className)}
      style={{
        backgroundColor: `color-mix(in oklab, ${tone} 38%, var(--card))`,
        borderColor: tone,
      }}
    >
      <ProfileFigure cloth={tone} className="h-[86%] w-auto" />
    </span>
  );
}
