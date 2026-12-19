import { cn } from "@/lib/utils";

/** A calm placeholder while something loads: a soft shape that breathes slowly. */
function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton-calm rounded-3xl bg-foreground/10", className)}
      {...props}
    />
  );
}

export { Skeleton };
