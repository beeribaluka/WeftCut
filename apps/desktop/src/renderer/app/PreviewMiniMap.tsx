// While the player is magnified: the whole frame in small, with a box over the
// part on screen. Drag the box to look elsewhere.

import { useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { clampPreviewPan, setPreviewView, usePreviewViewStore } from "../state/previewViewStore";

interface Frame {
  canvas: { width: number; height: number };
  host: { width: number; height: number };
  /** The visible part, as fractions of the canvas. */
  view: { left: number; top: number; width: number; height: number };
}

function measure(surface: HTMLElement): Frame | null {
  const host = surface.getBoundingClientRect();
  const canvas = surface.querySelector(".preview-video canvas")?.getBoundingClientRect();
  if (!canvas || !(canvas.width > 0 && canvas.height > 0 && host.width > 0)) return null;
  // Nothing is out of sight: no map.
  if (canvas.width <= host.width + 1 && canvas.height <= host.height + 1) return null;
  const left = Math.max(0, host.left - canvas.left) / canvas.width;
  const top = Math.max(0, host.top - canvas.top) / canvas.height;
  const right = Math.min(canvas.width, host.right - canvas.left) / canvas.width;
  const bottom = Math.min(canvas.height, host.bottom - canvas.top) / canvas.height;
  return {
    canvas: { width: canvas.width, height: canvas.height },
    host: { width: host.width, height: host.height },
    view: { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) },
  };
}

const MAP_WIDTH = 132;
const MAP_HEIGHT = 96;

export function PreviewMiniMap({ surfaceRef }: { surfaceRef: React.RefObject<HTMLDivElement | null> }) {
  const { t } = useTranslation();
  const zoom = usePreviewViewStore((s) => s.zoom);
  const pan = usePreviewViewStore((s) => s.pan);
  const [frame, setFrame] = useState<Frame | null>(null);
  const drag = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  useLayoutEffect(() => {
    const surface = surfaceRef.current;
    if (!surface || zoom === "fit") {
      setFrame(null);
      return;
    }
    // The canvas is restyled by the renderer after the store changes.
    const read = () => setFrame(measure(surface));
    const raf = requestAnimationFrame(read);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(read);
    observer?.observe(surface);
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [surfaceRef, zoom, pan]);

  if (!frame) return null;
  const scale = Math.min(MAP_WIDTH / frame.canvas.width, MAP_HEIGHT / frame.canvas.height);
  const width = frame.canvas.width * scale;
  const height = frame.canvas.height * scale;

  return (
    <div
      className="preview-minimap"
      data-testid="preview-minimap"
      dir="ltr"
      role="group"
      aria-label={t("preview.minimap")}
      title={t("preview.minimap")}
      style={{ width, height }}
      onPointerDown={(event) => {
        if (event.button !== 0 || zoom === "fit") return;
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y };
      }}
      onPointerMove={(event) => {
        const from = drag.current;
        if (!from || zoom === "fit") return;
        // The box follows the pointer, so the picture slides the other way.
        const x = from.panX - ((event.clientX - from.x) / width) * frame.canvas.width;
        const y = from.panY - ((event.clientY - from.y) / height) * frame.canvas.height;
        setPreviewView(zoom, {
          x: clampPreviewPan(x, frame.canvas.width, frame.host.width),
          y: clampPreviewPan(y, frame.canvas.height, frame.host.height),
        });
      }}
      onPointerUp={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
    >
      <span
        className="preview-minimap-view"
        style={{
          left: `${frame.view.left * 100}%`,
          top: `${frame.view.top * 100}%`,
          width: `${frame.view.width * 100}%`,
          height: `${frame.view.height * 100}%`,
        }}
      />
    </div>
  );
}
