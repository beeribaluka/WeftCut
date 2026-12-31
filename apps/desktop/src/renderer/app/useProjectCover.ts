// Keeps the home screen's cover of the open project current: a small picture of
// what the player shows, taken when the editor has been quiet for a while.

import { useEffect } from "react";
import { projectSaveCover } from "../ipc";
import { captureFrameImage } from "../preview/frameImage";
import { usePlaybackStore } from "../state/playbackStore";
import { useProjectStore } from "../state/projectStore";

const QUIET_MS = 6_000;
/** A readback of the whole frame is not free: at most one in this long. */
const LEAST_GAP_MS = 60_000;
const COVER_SIDE = 480;

async function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function useProjectCover(): void {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let last = -Infinity;
    const take = async () => {
      timer = null;
      if (usePlaybackStore.getState().requestedPlaying) return arm();
      last = performance.now();
      try {
        const image = await captureFrameImage({ type: "image/jpeg", quality: 0.82, maxSide: COVER_SIDE });
        if (image) await projectSaveCover(await toDataUrl(image));
      } catch (error) {
        // No cover is not worth a word to the user; the card draws its icon.
        console.warn("[cover] not saved:", error);
      }
    };
    const arm = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void take(), Math.max(QUIET_MS, last + LEAST_GAP_MS - performance.now()));
    };
    const onProject = () => {
      if ((useProjectStore.getState().summary?.layer_count ?? 0) > 0) arm();
    };
    onProject();
    const stop = useProjectStore.subscribe((now, before) => { if (now.summary !== before.summary) onProject(); });
    return () => {
      stop();
      if (timer) clearTimeout(timer);
    };
  }, []);
}
