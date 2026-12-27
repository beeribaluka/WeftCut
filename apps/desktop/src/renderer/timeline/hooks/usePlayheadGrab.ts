import { useEffect, useRef } from "react";

/** How far either side of the playhead's line still takes hold of it. */
export const PLAYHEAD_GRAB_PX = 6;
/** Over a trim grip or a row's height edge only the line itself does, so both
 *  stay usable beside it. */
const PLAYHEAD_LINE_PX = 3;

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
): void {
  const latest = useRef({ begin, enabled });
  latest.current = { begin, enabled };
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
