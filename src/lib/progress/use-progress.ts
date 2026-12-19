import { useEffect, useState } from "react";

import type { LocalProgress } from "./progress-rules";
import { getAllProgress, subscribeProgress } from "./progress-store";

/** Every finished lesson saved on this device; `undefined` while it is being read. */
export function useProgress(): LocalProgress[] | undefined {
  const [rows, setRows] = useState<LocalProgress[] | undefined>(undefined);

  useEffect(() => {
    let active = true;
    const read = () => {
      getAllProgress()
        .then((next) => {
          if (active) setRows(next);
        })
        .catch(() => {
          if (active) setRows([]);
        });
    };
    read();
    const unsubscribe = subscribeProgress(read);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return rows;
}
