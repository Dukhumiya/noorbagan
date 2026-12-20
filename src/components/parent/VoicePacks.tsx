import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toBanglaDigits } from "@/lib/bangla";
import {
  connection,
  loadPacks,
  removePack,
  savePack,
  statusOf,
  type Pack,
  type PackState,
  type PackStatus,
} from "@/lib/pwa/voice-packs";
import { useOnline } from "@/lib/use-online";

const STATE_TEXT: Record<PackState, string> = {
  saved: "রাখা আছে",
  partial: "কিছুটা রাখা আছে",
  none: "রাখা নেই",
};
const MB = 1024 * 1024;
const megabytes = (bytes: number) => `${toBanglaDigits((bytes / MB).toFixed(1))} MB`;

async function readStatuses(packs: readonly Pack[]): Promise<Record<string, PackStatus>> {
  const cache = await caches.open("nb-voice");
  const saved = new Set((await cache.keys()).map((request) => new URL(request.url).pathname));
  return Object.fromEntries(packs.map((pack) => [pack.id, statusOf(pack, saved)]));
}

/** Parent Area → "ফোনে রাখা কণ্ঠ": which games' voices are kept on the phone. */
export function VoicePacks() {
  const online = useOnline();
  const [packs, setPacks] = useState<Pack[]>();
  const [statuses, setStatuses] = useState<Record<string, PackStatus>>({});
  const [freeBytes, setFreeBytes] = useState<number>();
  const [progress, setProgress] = useState<{ done: number; total: number }>();
  const [lowSpace, setLowSpace] = useState(false);

  const refresh = useCallback(async (list: readonly Pack[]) => {
    setStatuses(await readStatuses(list).catch(() => ({})));
    const estimate = await navigator.storage?.estimate?.().catch(() => undefined);
    if (estimate?.quota !== undefined && estimate.usage !== undefined)
      setFreeBytes(Math.max(0, estimate.quota - estimate.usage));
  }, []);

  useEffect(() => {
    let alive = true;
    if (typeof caches === "undefined") return;
    void loadPacks().then((list) => {
      if (!alive || !list) return;
      setPacks(list.packs);
      void refresh(list.packs);
    });
    return () => {
      alive = false;
    };
  }, [online, refresh]);

  if (!packs || packs.length === 0) return null;

  const totalBytes = packs.reduce(
    (sum, pack) => sum + pack.files.reduce((size, file) => size + file.bytes, 0),
    0,
  );
  const saving = progress !== undefined;
  const linkType = connection()?.type;
  const mayUseMobileData = linkType === undefined || linkType === "cellular" || linkType === "unknown";

  const saveAll = async () => {
    if (saving || !online) return;
    setLowSpace(false);
    setProgress({ done: 0, total: packs.length });
    // Asks the phone not to clear the saved clips by itself.
    await navigator.storage?.persist?.().catch(() => false);
    let done = 0;
    for (const pack of packs) {
      const outcome = await savePack(pack.id, () => void refresh(packs));
      if (outcome === "no-space") setLowSpace(true);
      if (outcome !== "done") break;
      done += 1;
      setProgress({ done, total: packs.length });
    }
    await refresh(packs);
    setProgress(undefined);
  };

  const remove = async (id: string) => {
    await removePack(id);
    setLowSpace(false);
    await refresh(packs);
  };

  return (
    <Card asChild className="p-5">
      <section aria-labelledby="voice-packs-heading" data-testid="voice-packs">
        <h2 id="voice-packs-heading" className="text-title font-bold">
          ফোনে রাখা কণ্ঠ
        </h2>
        <p className="mt-1 text-note text-muted-foreground">
          রাখা থাকলে ইন্টারনেট ছাড়াও খেলার কথা শোনা যায়।
        </p>

        <ul className="mt-4 flex flex-col gap-3">
          {packs.map((pack) => {
            const status = statuses[pack.id];
            const state = status?.state ?? "none";
            return (
              <li
                key={pack.id}
                data-testid={`voice-pack-${pack.id}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-muted p-3"
              >
                <span className="min-w-0">
                  <span className="block text-xl font-semibold">{pack.title}</span>
                  <span className="block text-note text-muted-foreground">
                    {megabytes(status?.totalBytes ?? pack.files.reduce((s, f) => s + f.bytes, 0))} ·{" "}
                    {STATE_TEXT[state]}
                  </span>
                </span>
                {state !== "none" && (
                  <Button
                    type="button"
                    variant="soft"
                    size="parent"
                    disabled={saving}
                    aria-label={`${pack.title} মুছুন`}
                    onClick={() => void remove(pack.id)}
                    className="shrink-0"
                  >
                    মুছুন
                  </Button>
                )}
              </li>
            );
          })}
        </ul>

        <Button
          type="button"
          size="parent"
          disabled={!online || saving}
          onClick={() => void saveAll()}
          className="mt-4 h-auto min-h-14 w-full whitespace-normal py-2"
        >
          সব খেলার কণ্ঠ এখন রাখুন ({megabytes(totalBytes)})
        </Button>

        <div className="mt-2 flex flex-col gap-1 text-note text-muted-foreground">
          {progress && (
            <p role="status" data-testid="voice-packs-progress">
              {toBanglaDigits(progress.done)}/{toBanglaDigits(progress.total)} খেলা রাখা হয়েছে
            </p>
          )}
          {!online ? (
            <p role="status">ইন্টারনেট এলে রাখা যাবে</p>
          ) : (
            mayUseMobileData && <p>মোবাইল ডেটা খরচ হতে পারে</p>
          )}
          {lowSpace && <p role="status">ফোনে জায়গা কম। কিছু খেলা মুছে আবার চেষ্টা করুন।</p>}
          {freeBytes !== undefined && (
            <p>ফোনে আরও {toBanglaDigits(Math.floor(freeBytes / MB))} MB জায়গা আছে</p>
          )}
        </div>
      </section>
    </Card>
  );
}
