import { Smartphone } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  canOfferInstall,
  hasSeenInstallHint,
  isInstalled,
  markInstallHintSeen,
  offerInstall,
} from "@/lib/pwa/install";

/**
 * A one-time hint for parents: put the app on the home screen so it opens like an app
 * and works without internet. Never shown to children, and never when already installed.
 */
export function InstallHint() {
  const [open, setOpen] = useState(() => !isInstalled() && !hasSeenInstallHint());

  // Seeing it once is enough: the next visit to the Parent Area will not show it again.
  useEffect(() => {
    if (open) markInstallHintSeen();
  }, [open]);

  if (!open) return null;

  const install = async () => {
    await offerInstall().catch(() => false);
    setOpen(false);
  };

  return (
    <Card
      tone="plain"
      data-testid="install-hint"
      className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4 bg-accent/60 p-4"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-card text-accent-foreground">
        <Smartphone className="size-7" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <h2 className="text-xl font-bold">Home screen-এ রাখুন</h2>
        <p className="mt-1 text-note">
          {canOfferInstall()
            ? "নূর বাগান install করলে app-এর মতো খোলে এবং internet ছাড়াও পাঠ চলে।"
            : "Browser-এর menu থেকে “Add to Home screen” বেছে নিন। তখন app-এর মতো খোলে এবং internet ছাড়াও পাঠ চলে।"}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {canOfferInstall() && (
            <Button type="button" size="parent" onClick={() => void install()}>
              Install করুন
            </Button>
          )}
          <Button type="button" variant="soft" size="parent" onClick={() => setOpen(false)}>
            ঠিক আছে
          </Button>
        </div>
      </div>
    </Card>
  );
}
