import { useEffect, useState } from "react";

import { Card } from "@/components/ui/card";
import { toBanglaDigits } from "@/lib/bangla";
import {
  lastSyncedAt,
  pendingSyncCount,
  requestProgressSync,
  subscribeProgress,
} from "@/lib/progress/progress-store";
import { subscribeUsage } from "@/lib/progress/usage-store";
import { useOnline } from "@/lib/use-online";

const timeFormat = new Intl.DateTimeFormat("bn-BD", {
  day: "numeric",
  month: "long",
  hour: "numeric",
  minute: "2-digit",
});

/** One calm line for the parent: is everything sent, or is something waiting for internet. */
export function SyncStatus() {
  const online = useOnline();
  const [pending, setPending] = useState<number>();
  const [last, setLast] = useState(0);

  useEffect(() => {
    let alive = true;
    const read = () => {
      void pendingSyncCount()
        .then((count) => {
          if (!alive) return;
          setPending(count);
          setLast(lastSyncedAt());
        })
        .catch(() => {});
    };
    read();
    if (online) requestProgressSync();
    const offProgress = subscribeProgress(read);
    const offUsage = subscribeUsage(read);
    return () => {
      alive = false;
      offProgress();
      offUsage();
    };
  }, [online]);

  if (pending === undefined) return null;
  return (
    <Card className="p-5" data-testid="sync-status">
      <h2 className="text-title font-bold">সিঙ্ক</h2>
      <p role="status" className="mt-1 text-note text-muted-foreground">
        {pending > 0
          ? `${toBanglaDigits(pending)}টি অগ্রগতি ইন্টারনেট এলে পাঠানো হবে`
          : "সব অগ্রগতি নিরাপদে রাখা আছে"}
      </p>
      {last > 0 && (
        <p className="text-note text-muted-foreground">শেষ সিঙ্ক: {timeFormat.format(new Date(last))}</p>
      )}
    </Card>
  );
}
