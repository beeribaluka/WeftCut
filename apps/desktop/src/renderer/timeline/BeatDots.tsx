// A music clip's beats, as a row of dots along its bottom edge.

import { useEffect, useMemo } from "react";
import type { LayerSummary } from "../ipc";
import { clipBeatsUs, readBeats, useBeats } from "./beats";

/** Closer than this the dots run together, so only every second, fourth… shows. */
const MIN_GAP_PX = 7;

export function BeatDots({ layer, width, height, pxPerSec }: { layer: LayerSummary; width: number; height: number; pxPerSec: number }) {
  const media = layer.params.kind === "Audio" ? layer.params.media_id : "";
  const shown = useBeats((s) => s.shown.includes(media));
  const beats = useBeats((s) => s.byMedia[media]);
  useEffect(() => { if (shown && media) void readBeats(media).catch(() => undefined); }, [shown, media]);
  const path = useMemo(() => {
    if (!shown || beats?.status !== "ready") return "";
    const at = clipBeatsUs(layer, beats.beatsUs).map((us) => ((us - layer.t_start_us) / 1_000_000) * pxPerSec);
    let step = 1;
    while (at.length > step && (at[step]! - at[0]!) < MIN_GAP_PX) step *= 2;
    return at.filter((_, i) => i % step === 0).map((x) => `M${x.toFixed(1)} ${height - 5}h0`).join("");
  }, [shown, beats, layer, pxPerSec, height]);
  if (path === "") return null;
  return (
    <svg className="clip-beats" data-testid="clip-beats" width={width} height={height} aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
