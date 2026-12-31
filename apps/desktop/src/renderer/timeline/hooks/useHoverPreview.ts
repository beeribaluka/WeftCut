import { useEffect, useRef } from "react";
import { usePlaybackStore } from "../../state/playbackStore";
import { previewLocalUs, rootUsOf } from "../../state/playheadProjection";
import { playheadTimeUs } from "../../state/playheadStore";
import { useShuttleStore } from "../../state/shuttle";
import { useHoverScrub } from "../hoverScrubStore";

/**
 * While hover preview is on and nothing plays, the player shows the moment under
 * the pointer and a thin line marks it. The playhead stays where it is: leaving
 * the tracks, pressing a button or playing brings its picture back.
 */
export function useHoverPreview(args: {
  shellRef: React.RefObject<HTMLDivElement | null>;
  canvasRef: React.RefObject<HTMLDivElement | null>;
  lineRef: React.RefObject<HTMLDivElement | null>;
  headerColPx: number;
  pxPerSec: number;
  compositionId: string | null;
  endUs: number;
}): void {
  const latest = useRef(args);
  latest.current = args;
  const on = useHoverScrub((s) => s.on);
  const { shellRef, lineRef } = args;
  useEffect(() => {
    const shell = shellRef.current;
    if (!on || !shell) return;
    let showing = false;
    let frame = 0;
    const resting = () => !usePlaybackStore.getState().requestedPlaying && useShuttleStore.getState().rate === 0;
    const end = () => {
      cancelAnimationFrame(frame);
      if (lineRef.current) lineRef.current.style.visibility = "hidden";
      if (!showing) return;
      showing = false;
      if (resting()) usePlaybackStore.getState().transport?.seek(previewLocalUs(playheadTimeUs()));
    };
    const move = (event: PointerEvent) => {
      const { canvasRef, headerColPx, pxPerSec, compositionId, endUs } = latest.current;
      const canvas = canvasRef.current?.getBoundingClientRect();
      const shellBox = shell.getBoundingClientRect();
      const inLanes = canvas && event.clientX >= shellBox.left + headerColPx;
      const atUs = canvas ? ((event.clientX - canvas.left) / pxPerSec) * 1_000_000 : -1;
      if (event.buttons !== 0 || !resting() || !inLanes || atUs < 0 || atUs >= endUs) { end(); return; }
      const rootUs = rootUsOf(compositionId, atUs);
      if (rootUs === null) return;
      if (lineRef.current) {
        lineRef.current.style.visibility = "visible";
        lineRef.current.style.transform = `translateX(${event.clientX - shellBox.left}px)`;
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        showing = true;
        usePlaybackStore.getState().transport?.seek(previewLocalUs(rootUs), "preview");
      });
    };
    shell.addEventListener("pointermove", move);
    shell.addEventListener("pointerdown", end, true);
    shell.addEventListener("pointerleave", end);
    const unsubscribe = usePlaybackStore.subscribe((now) => { if (now.requestedPlaying && showing) end(); });
    return () => {
      end();
      unsubscribe();
      shell.removeEventListener("pointermove", move);
      shell.removeEventListener("pointerdown", end, true);
      shell.removeEventListener("pointerleave", end);
    };
  }, [on, shellRef, lineRef]);
}
