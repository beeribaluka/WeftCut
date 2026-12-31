// A look at one file before it goes on the timeline: play it, mark the part
// that is wanted, and add just that part at the playhead.

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Pause, Play, Plus } from "lucide-react";
import { convertFileSrc } from "@/bridge/ipc";
import { AppIcon } from "@/components/AppIcon";
import { Button } from "@/components/ui/button";
import { AppDialog } from "../components/AppDialog";
import { formatMediaDuration } from "../frames";
import type { MediaSummary } from "../ipc";
import { quickProxyPath } from "../render/decodeRoute";

/** The shortest part that can be taken. */
const LEAST_S = 0.1;

export function SourceViewer({ media, onClose, onAdd }: {
  media: MediaSummary;
  onClose: () => void;
  /** Null marks take the whole file. */
  onAdd: (srcInUs: number | null, srcOutUs: number | null) => Promise<void>;
}) {
  const { t } = useTranslation();
  const player = useRef<HTMLVideoElement>(null);
  const [length, setLength] = useState((media.duration_us ?? 0) / 1e6);
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState<[number, number] | null>(null);
  const [playing, setPlaying] = useState(false);
  const [broken, setBroken] = useState(false);
  const [busy, setBusy] = useState(false);
  const still = media.kind === "Image";
  const [from, to] = marks ?? [0, length];

  // The part plays round while it is marked.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const step = () => {
      const p = player.current;
      if (p) {
        if (marks && p.currentTime >= marks[1]) p.currentTime = marks[0];
        setAt(p.currentTime);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, marks]);

  const seek = (s: number) => {
    const next = Math.min(length, Math.max(0, s));
    setAt(next);
    if (player.current) player.current.currentTime = next;
  };
  const toggle = () => {
    const p = player.current;
    if (!p) return;
    if (p.paused) void p.play().catch(() => setBroken(true));
    else p.pause();
  };
  const markIn = (s = at) => setMarks([Math.max(0, Math.min(s, to - LEAST_S)), to]);
  const markOut = (s = at) => setMarks([from, Math.min(length, Math.max(s, from + LEAST_S))]);
  const add = async () => {
    setBusy(true);
    await onAdd(marks ? Math.round(marks[0] * 1e6) : null, marks ? Math.round(marks[1] * 1e6) : null);
    setBusy(false);
    onClose();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const act: Record<string, () => void> = {
      Space: toggle, KeyI: () => markIn(), KeyO: () => markOut(),
      ArrowLeft: () => seek(at - (e.shiftKey ? 1 : 1 / (media.fps ?? 30))), ArrowRight: () => seek(at + (e.shiftKey ? 1 : 1 / (media.fps ?? 30))),
    };
    // A focused button keeps its own Space.
    if (!act[e.code] || still || (e.code === "Space" && e.target instanceof HTMLButtonElement)) return;
    e.preventDefault();
    e.stopPropagation();
    act[e.code]!();
  };
  /** The bar reads left to right in every language, like the timeline. */
  const drag = (onMove: (s: number) => void) => (e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const bar = e.currentTarget.closest<HTMLElement>(".source-bar")!.getBoundingClientRect();
    const move = (x: number) => onMove(Math.min(1, Math.max(0, (x - bar.left) / bar.width)) * length);
    move(e.clientX);
    const follow = (ev: PointerEvent) => move(ev.clientX);
    const stop = () => { window.removeEventListener("pointermove", follow); window.removeEventListener("pointerup", stop); };
    window.addEventListener("pointermove", follow);
    window.addEventListener("pointerup", stop);
  };
  const pct = (s: number) => `${length > 0 ? (s / length) * 100 : 0}%`;
  const src = convertFileSrc(quickProxyPath(media) ?? media.path);

  return (
    <AppDialog title={media.label} onClose={onClose} panelClassName="settings-panel source-viewer">
      <div className="source-body" onKeyDown={onKeyDown} data-testid="source-viewer">
        {still ? <img className="source-picture" src={convertFileSrc(media.path)} alt="" /> : (
          <video ref={player} className={`source-picture${media.kind === "Audio" ? " is-sound" : ""}`} src={src} playsInline autoFocus tabIndex={0}
            onClick={toggle} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setBroken(true)}
            onLoadedMetadata={(e) => { if (Number.isFinite(e.currentTarget.duration) && !(media.duration_us)) setLength(e.currentTarget.duration); }} />
        )}
        {broken && <p className="prop-hint" role="alert">{t("source_viewer.broken")}</p>}
        {!still && length > 0 && (
          <>
            <div className="source-bar" dir="ltr" onPointerDown={drag(seek)}>
              <span className="source-part" style={{ left: pct(from), width: pct(to - from) }} />
              <button type="button" className="source-handle" style={{ left: pct(from) }} aria-label={t("source_viewer.in")} onPointerDown={drag((s) => { markIn(s); seek(s); })} />
              <button type="button" className="source-handle" style={{ left: pct(to) }} aria-label={t("source_viewer.out")} onPointerDown={drag((s) => { markOut(s); seek(s); })} />
              <span className="source-at" style={{ left: pct(at) }} />
            </div>
            <div className="source-row">
              <Button size="sm" variant="outline" onClick={toggle} aria-label={t(playing ? "source_viewer.pause" : "source_viewer.play")}><AppIcon icon={playing ? Pause : Play} size="body" aria-hidden /></Button>
              <span dir="ltr" className="source-time">{formatMediaDuration(at * 1e6)} / {formatMediaDuration(length * 1e6)}</span>
              <Button size="sm" variant="outline" title="I" onClick={() => markIn()}>{t("source_viewer.in")}</Button>
              <Button size="sm" variant="outline" title="O" onClick={() => markOut()}>{t("source_viewer.out")}</Button>
              {marks && <Button size="sm" variant="ghost" onClick={() => setMarks(null)}>{t("source_viewer.clear")}</Button>}
              {marks && <span className="source-time">{t("source_viewer.part", { length: formatMediaDuration((to - from) * 1e6) })}</span>}
            </div>
          </>
        )}
        <div className="export-actions">
          <Button size="lg" onClick={onClose}>{t("source_viewer.close")}</Button>
          <Button size="lg" variant="default" disabled={busy} onClick={() => void add()}>
            <AppIcon icon={Plus} size="body" aria-hidden />{t(marks ? "source_viewer.add_part" : "source_viewer.add")}
          </Button>
        </div>
      </div>
    </AppDialog>
  );
}
