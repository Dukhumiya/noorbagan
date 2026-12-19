import { CloudOff } from "lucide-react";

import { useOnline } from "@/lib/use-online";
import { cn } from "@/lib/utils";

/** A small, kind note while there is no internet. Lessons still work. */
export function OfflineBanner({ className }: { className?: string }) {
  const online = useOnline();
  if (online) return null;
  return (
    <p
      role="status"
      data-testid="offline-banner"
      className={cn(
        "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-3xl bg-card/95 px-4 py-3 text-note font-semibold text-card-foreground shadow-rest",
        className,
      )}
    >
      <CloudOff className="size-6 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0">ইন্টারনেট নেই, তবুও শিখতে পারো</span>
    </p>
  );
}
