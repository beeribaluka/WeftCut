// One card of a library panel: a press adds it at the playhead, a drag puts it
// anywhere on the timeline, and the star keeps it at hand.
import { type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Star, Trash2 } from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import { hideNativeDragPreview, MEDIA_DRAG_TYPE, poolDragVisual, useMediaDragStore, type MediaDragPayload } from "../timeline/mediaDrag";
import { toggleFavorite, useLibrary } from "./libraryStore";

export function LibraryItem({ item, label, preview, onUse, durationUs, sound = false, draggable = true, pressed, busy, hint, onRemove, wide }: {
  /** Its library key; also what a drag carries. */
  item: string;
  label: string;
  preview: ReactNode;
  onUse: () => void;
  durationUs: number;
  sound?: boolean;
  draggable?: boolean;
  pressed?: boolean;
  busy?: boolean;
  hint?: string;
  onRemove?: () => void;
  wide?: boolean;
}) {
  const { t } = useTranslation();
  const starred = useLibrary((s) => s.favorites.includes(item));
  const begin = useMediaDragStore((s) => s.begin);
  const end = useMediaDragStore((s) => s.end);
  return (
    <div className={`library-item${wide ? " is-wide" : ""}`} data-item={item}>
      <button type="button" className="library-item-main" title={hint} disabled={busy} aria-pressed={pressed} draggable={draggable && !busy} onClick={onUse}
        onDragStart={(e) => {
          const payload: MediaDragPayload = { source: "library", item, sound, label, durationUs };
          begin(payload, poolDragVisual(e.currentTarget, e.clientX, e.clientY));
          e.dataTransfer.setData(MEDIA_DRAG_TYPE, JSON.stringify(payload));
          e.dataTransfer.effectAllowed = "copy";
          hideNativeDragPreview(e.dataTransfer);
        }}
        onDragEnd={end}>
        {preview}
        <span className="library-item-name" dir="auto">{label}</span>
      </button>
      <button type="button" className="library-item-star" aria-pressed={starred} aria-label={t(starred ? "library.unstar" : "library.star", { name: label })} onClick={() => void toggleFavorite(item)}>
        <AppIcon icon={Star} size="body" aria-hidden fill={starred ? "currentColor" : "none"} />
      </button>
      {onRemove && (
        <button type="button" className="library-item-star is-remove" aria-label={t("library.remove", { name: label })} onClick={onRemove}>
          <AppIcon icon={Trash2} size="body" aria-hidden />
        </button>
      )}
    </div>
  );
}

export type LibraryView = "all" | "favorites" | "recent";

/** The items a view shows, recent ones newest first. */
export function useLibraryView<T>(items: readonly T[], keyOf: (item: T) => string, view: LibraryView): T[] {
  const { favorites, recent } = useLibrary();
  if (view === "all") return [...items];
  const order = view === "favorites" ? favorites : recent;
  return items.filter((i) => order.includes(keyOf(i))).sort((a, b) => order.indexOf(keyOf(a)) - order.indexOf(keyOf(b)));
}

/** Everything, the starred, or the last used. */
export function LibraryViews({ view, onView }: { view: LibraryView; onView: (view: LibraryView) => void }) {
  const { t } = useTranslation();
  return (
    <div className="caption-scripts" role="group" aria-label={t("library.show")}>
      {(["all", "favorites", "recent"] as const).map((v) => (
        <button key={v} type="button" aria-pressed={view === v} onClick={() => onView(v)}>{t(`library.${v}`)}</button>
      ))}
    </div>
  );
}
