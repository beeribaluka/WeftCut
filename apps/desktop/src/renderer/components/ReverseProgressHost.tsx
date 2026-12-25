// The running "Reverse" renders, whoever asked for them (a button or an agent):
// how far each has got, and a way to stop it.
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { listen } from "@/bridge/events";
import { cancelReverse } from "../ipc";

interface ReverseProgress {
  layer_id: string;
  done?: number;
  total?: number;
  finished?: true;
}

export function ReverseProgressHost() {
  const { t } = useTranslation();
  const [jobs, setJobs] = useState<ReadonlyMap<string, number>>(new Map());
  useEffect(() => {
    let off: (() => void) | undefined;
    let gone = false;
    void listen<ReverseProgress>("reverse:progress", ({ payload }) => setJobs((current) => {
      const next = new Map(current);
      if (payload.finished) next.delete(payload.layer_id);
      else next.set(payload.layer_id, payload.total ? Math.round((100 * (payload.done ?? 0)) / payload.total) : 0);
      return next;
    })).then((unlisten) => { if (gone) unlisten(); else off = unlisten; });
    return () => { gone = true; off?.(); };
  }, []);
  if (jobs.size === 0) return null;
  return (
    <div className="fixed bottom-4 end-4 z-50 flex flex-col gap-2" role="status">
      {[...jobs].map(([layerId, percent]) => (
        <div key={layerId} className="flex items-center gap-3 rounded-md border bg-popover px-3 py-2 text-popover-foreground shadow-md">
          <span>{t("clip_tools.reversing", { percent })}</span>
          <Button size="xs" variant="ghost" onClick={() => void cancelReverse(layerId)}>{t("clip_tools.reverse_cancel")}</Button>
        </div>
      ))}
    </div>
  );
}
