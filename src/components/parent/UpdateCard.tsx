import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { applyUpdate } from "@/lib/pwa/register-sw";
import { updateStore } from "@/lib/pwa/update-store";

/** Shown to the parent only while a new version is waiting. Children never see it. */
export function UpdateCard() {
  const { updateReady } = useSyncExternalStore(
    updateStore.subscribe,
    updateStore.getState,
    updateStore.getServerState,
  );
  if (!updateReady) return null;
  return (
    <Card className="p-5" data-testid="update-card">
      <h2 className="text-title font-bold">নতুন সংস্করণ এসেছে</h2>
      <p className="mt-1 text-note text-muted-foreground">
        সুবিধামতো সময়ে হালনাগাদ করুন। শিশু খেলার মাঝে থাকলে পরে করুন।
      </p>
      <Button type="button" size="parent" onClick={applyUpdate} className="mt-4 w-full">
        এখন হালনাগাদ করুন
      </Button>
    </Card>
  );
}
