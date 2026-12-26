// Full-screen transition overlay for slow project opens and the editor's first
// hydration frame. Uses only compositor-thread properties (transform + opacity)
// on top of the cached static icon so mounting Dockview and PixiJS underneath
// neither stutters the sheen nor competes for main-thread paint or GPU blur.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import {
  PROJECT_OPEN_OVERLAY_DELAY_MS,
  PROJECT_OPEN_OVERLAY_EXIT_DURATION_MS,
  PROJECT_OPEN_OVERLAY_MIN_VISIBLE_MS,
} from "../../shared/tuning";
import { useProjectOpenOverlayStore } from "./projectOpenOverlayStore";

interface Props {
  /** True while the launch splash covers the window, so the two never stack. */
  suppressed?: boolean;
}

type VisualState = "hidden" | "blocking" | "visible" | "exiting";

const REDUCED_MOTION_EXIT_DURATION_MS = 100;

/** The icon's rounded square (`public/icons/icon.svg`), used as a CSS mask so
 *  the pure-transform sheen sweeps strictly inside the mark without inline
 *  SVG repainting. */
const ICON_MASK_URL = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="335 343 930 930"><rect x="335" y="350" width="930" height="916" rx="185" fill="white"/></svg>`,
)}")`;

const SHEEN_MASK_STYLE: CSSProperties = {
  WebkitMaskImage: ICON_MASK_URL,
  maskImage: ICON_MASK_URL,
};

export function ProjectOpenOverlay({ suppressed = false }: Props) {
  const { t } = useTranslation();
  const phase = useProjectOpenOverlayStore((s) => s.phase);
  const projectName = useProjectOpenOverlayStore((s) => s.projectName);
  const active = phase !== "idle" && !suppressed;

  const [reduceMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [visual, setVisual] = useState<VisualState>("hidden");
  // Retained across the exit fade so the project name does not vanish before
  // opacity reaches 0 when the store resets to idle.
  const [shownName, setShownName] = useState<string | null>(null);
  const shownAtRef = useRef<number>(0);

  useEffect(() => {
    if (active) setShownName(projectName);
  }, [active, projectName]);

  useEffect(() => {
    if (suppressed) {
      if (visual !== "hidden") setVisual("hidden");
      return;
    }

    if (active) {
      if (visual === "hidden") {
        setVisual("blocking");
        return;
      }
      if (visual === "blocking") {
        const timer = window.setTimeout(() => {
          shownAtRef.current = Date.now();
          setVisual("visible");
        }, PROJECT_OPEN_OVERLAY_DELAY_MS);
        return () => window.clearTimeout(timer);
      }
      if (visual === "exiting") {
        shownAtRef.current = Date.now();
        setVisual("visible");
      }
      return;
    }

    if (visual === "blocking") {
      setVisual("hidden");
      return;
    }
    if (visual === "visible") {
      const remaining = Math.max(
        0,
        PROJECT_OPEN_OVERLAY_MIN_VISIBLE_MS - (Date.now() - shownAtRef.current),
      );
      if (remaining === 0) {
        setVisual("exiting");
        return;
      }
      const timer = window.setTimeout(() => setVisual("exiting"), remaining);
      return () => window.clearTimeout(timer);
    }
    if (visual === "exiting") {
      const exitMs = reduceMotion
        ? REDUCED_MOTION_EXIT_DURATION_MS
        : PROJECT_OPEN_OVERLAY_EXIT_DURATION_MS;
      const timer = window.setTimeout(() => setVisual("hidden"), exitMs);
      return () => window.clearTimeout(timer);
    }
  }, [active, suppressed, visual, reduceMotion]);

  if (visual === "hidden") return null;

  const visible = visual === "visible";

  return (
    <div
      className={`project-open-overlay project-open-overlay-${visual}`}
      data-drag-region
      role="status"
      aria-live="polite"
      aria-busy={active}
      aria-hidden={!visible}
    >
      {visual !== "blocking" && (
        <div className="project-open-stage">
          <div className="project-open-mark" aria-hidden="true">
            <img
              className="project-open-mark-img"
              src="./icons/icon.svg"
              alt=""
              width={44}
              height={44}
              draggable={false}
            />
            <div className="project-open-mark-sheen-clip" style={SHEEN_MASK_STYLE}>
              <div className="project-open-mark-sheen-beam" />
            </div>
          </div>
          <div className="project-open-copy">
            {shownName && (
              <span className="project-open-name">{shownName}</span>
            )}
            <span className="project-open-status">
              <span className="project-open-dot" aria-hidden="true" />
              <span>{t("startup.opening_project")}</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
