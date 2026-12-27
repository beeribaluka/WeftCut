import { useEffect, useRef } from "react";

/** How far either side of the playhead's line still takes hold of it. */
export const PLAYHEAD_GRAB_PX = 6;
/** Over a trim grip or a row's height edge only the line itself does, so both
 *  stay usable beside it. */
const PLAYHEAD_LINE_PX = 3;
/** A press that travelled further than this was a drag, not a click. */
const CLICK_SLOP_PX = 4;

/** What keeps its own press even on the line: controls and the track headers. */
const OWN_PRESS = 'button, input, textarea, select, [role="slider"], [data-testid="track-header"]';
/** Full-width or clip-edge handles the line crosses. */
const SHARED_PRESS = ".clip-trim-grip, [data-height-handle]";

function onPlayhead(shell: HTMLElement, event: PointerEvent): boolean {
  const line = shell.querySelector<HTMLElement>('[data-testid="timeline-playhead"]');
  const rect = line?.getBoundingClientRect();
  // No height: hidden, or nothing is laid out.
  if (!rect || rect.height === 0) return false;
  const target = event.target as Element | null;
  const reach = target?.closest?.(SHARED_PRESS) ? PLAYHEAD_LINE_PX : PLAYHEAD_GRAB_PX;
  if (Math.abs(event.clientX - (rect.left + rect.width / 2)) > reach) return false;
  return !target?.closest?.(OWN_PRESS);
}

export function usePlayheadGrab(
  shellRef: React.RefObject<HTMLDivElement | null>,
  begin: (event: { pointerId: number; clientX: number }) => void,
  enabled: boolean,
  /** A press on the line that never travelled: a click meant for what lies
   *  under it. */
  tap?: (under: Element, event: PointerEvent) => void,
): void {
  const latest = useRef({ begin, enabled, tap });
  latest.current = { begin, enabled, tap };
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    const hover = (on: boolean) => shell.classList.toggle("timeline-playhead-hover", on);
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || !latest.current.enabled || !onPlayhead(shell, event)) return;
      // Capture phase: the clip or lane under the line never sees the press.
      event.preventDefault();
      event.stopPropagation();
      latest.current.begin(event);
      const under = event.target as Element;
      const { clientX, clientY, pointerId } = event;
      let travelled = false;
      const far = (e: PointerEvent) => Math.hypot(e.clientX - clientX, e.clientY - clientY) > CLICK_SLOP_PX;
      const track = (e: PointerEvent) => { if (e.pointerId === pointerId && far(e)) travelled = true; };
      const done = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return;
        window.removeEventListener("pointermove", track, true);
        window.removeEventListener("pointerup", done, true);
        window.removeEventListener("pointercancel", done, true);
        if (e.type === "pointerup" && !travelled && !far(e)) latest.current.tap?.(under, e);
      };
      window.addEventListener("pointermove", track, true);
      window.addEventListener("pointerup", done, true);
      window.addEventListener("pointercancel", done, true);
    };
    const move = (event: PointerEvent) => {
      // A held button keeps the cursor the gesture started with.
      if (event.buttons === 0) hover(latest.current.enabled && onPlayhead(shell, event));
    };
    const leave = () => hover(false);
    shell.addEventListener("pointerdown", down, true);
    shell.addEventListener("pointermove", move);
    shell.addEventListener("pointerleave", leave);
    return () => {
      shell.removeEventListener("pointerdown", down, true);
      shell.removeEventListener("pointermove", move);
      shell.removeEventListener("pointerleave", leave);
    };
  }, [shellRef]);
}

/**
 * A plain click anywhere on the tracks, clips included, sends the playhead
 * there. Watched rather than claimed: the clip or lane still gets the whole
 * gesture, so a drag keeps moving, trimming or box-selecting.
 */
export function useClickSeek(
  shellRef: React.RefObject<HTMLDivElement | null>,
  canvasRef: React.RefObject<HTMLDivElement | null>,
  headerColPx: number,
  seek: (clientX: number) => void,
  enabled: boolean,
): void {
  const latest = useRef({ seek, enabled, headerColPx });
  latest.current = { seek, enabled, headerColPx };
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    let press: { id: number; x: number; y: number; moved: boolean } | null = null;
    const down = (event: PointerEvent) => {
      press = null;
      const canvas = canvasRef.current;
      const target = event.target as Element | null;
      if (event.button !== 0 || !latest.current.enabled || !canvas) return;
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const viewport = target?.closest?.('[data-testid="timeline-track-viewport"]');
      if (!viewport || target?.closest?.(`${OWN_PRESS}, ${SHARED_PRESS}`)) return;
      // Left of the lanes is the header column, also while scrolled.
      const lanesLeft = Math.max(
        canvas.getBoundingClientRect().left,
        viewport.getBoundingClientRect().left + latest.current.headerColPx,
      );
      if (event.clientX < lanesLeft) return;
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    };
    const travelled = (event: PointerEvent) =>
      press !== null && Math.hypot(event.clientX - press.x, event.clientY - press.y) > CLICK_SLOP_PX;
    const move = (event: PointerEvent) => {
      if (press && event.pointerId === press.id && travelled(event)) press.moved = true;
    };
    const up = (event: PointerEvent) => {
      if (!press || event.pointerId !== press.id) return;
      const click = !press.moved && !travelled(event);
      press = null;
      if (click && latest.current.enabled) latest.current.seek(event.clientX);
    };
    const cancel = () => { press = null; };
    shell.addEventListener("pointerdown", down, true);
    // On the window: a gesture may capture the pointer or stop the bubble.
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", cancel, true);
    return () => {
      shell.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", cancel, true);
    };
  }, [shellRef, canvasRef]);
}
