// The Audio tab's sounds: the ones in the project, and every folder of the
// person's own, each heard before it is added.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FolderPlus, Pause, Play, Plus, Star, X } from "lucide-react";
import { convertFileSrc } from "@/bridge/ipc";
import { open } from "@/bridge/dialog";
import { AppIcon } from "@/components/AppIcon";
import { AppInput } from "../components/AppInput";
import { Button } from "../components/ui/button";
import { logMutationFailure } from "../errors/tryMutate";
import { formatMediaDuration } from "../frames";
import { useProjectStore } from "../state/projectStore";
import { hideNativeDragPreview, MEDIA_DRAG_TYPE, poolDragVisual, useMediaDragStore, type MediaDragPayload } from "../timeline/mediaDrag";
import type { LibrarySound } from "../../shared/userLibrary";
import { toggleFavorite, useLibrary, watchLibrary } from "./libraryStore";
import { placeAtPlayhead, soundKey } from "./place";

/** The project's own sounds, and the starred ones, beside the folders. */
type Shelf = "project" | "favorites" | string;
interface Sound extends LibrarySound { durationUs: number | null }

/** Until a sound was played its length is not known; a drag shows this much. */
const UNKNOWN_US = 2_000_000;
const BARS = 48;

const nameOf = (path: string) => path.split(/[\\/]/).at(-1)!;

/** The loudest sample of each stretch of the file, 0 to 1. */
async function peaksOf(src: string): Promise<{ peaks: number[]; seconds: number }> {
  const context = new OfflineAudioContext(1, 1, 22050);
  const sound = await context.decodeAudioData(await (await fetch(src)).arrayBuffer());
  const data = sound.getChannelData(0), step = Math.max(1, Math.floor(data.length / BARS));
  const peaks = Array.from({ length: BARS }, (_, i) => {
    let top = 0;
    for (let k = i * step; k < Math.min(data.length, (i + 1) * step); k += 8) top = Math.max(top, Math.abs(data[k]!));
    return top;
  });
  const loudest = Math.max(...peaks, 0.01);
  return { peaks: peaks.map((p) => p / loudest), seconds: sound.duration };
}

function SoundRow({ sound, playing, at, onPlay, onAdd }: { sound: Sound; playing: boolean; at: number; onPlay: () => void; onAdd: () => void }) {
  const { t } = useTranslation();
  const key = soundKey(sound.path);
  const starred = useLibrary((s) => s.favorites.includes(key));
  const begin = useMediaDragStore((s) => s.begin);
  const end = useMediaDragStore((s) => s.end);
  const [wave, setWave] = useState<{ peaks: number[]; seconds: number } | null>(null);
  const asked = useRef(false);
  const look = () => {
    if (asked.current) return;
    asked.current = true;
    void peaksOf(convertFileSrc(sound.path)).then(setWave).catch(() => undefined);
  };
  const durationUs = sound.durationUs ?? (wave ? Math.round(wave.seconds * 1e6) : null);
  return (
    <div className="sound-row" data-item={key} draggable onPointerEnter={look} onDoubleClick={onAdd}
      onDragStart={(e) => {
        const payload: MediaDragPayload = { source: "library", item: key, sound: true, label: sound.name, durationUs: durationUs ?? UNKNOWN_US };
        begin(payload, poolDragVisual(e.currentTarget, e.clientX, e.clientY));
        e.dataTransfer.setData(MEDIA_DRAG_TYPE, JSON.stringify(payload));
        e.dataTransfer.effectAllowed = "copy";
        hideNativeDragPreview(e.dataTransfer);
      }}
      onDragEnd={end}>
      <button type="button" className="sound-play" aria-label={t(playing ? "library.stop_sound" : "library.play_sound", { name: sound.name })} onClick={() => { look(); onPlay(); }}>
        <AppIcon icon={playing ? Pause : Play} size="body" aria-hidden />
      </button>
      <span className="sound-body">
        <span className="sound-name" dir="auto" title={sound.path}>{sound.name}</span>
        {wave ? (
          <span className="sound-wave" dir="ltr" aria-hidden>
            {wave.peaks.map((p, i) => <i key={i} data-past={playing && i / BARS < at || undefined} style={{ height: `${Math.max(8, p * 100)}%` }} />)}
          </span>
        ) : <small dir="auto">{sound.inside}</small>}
      </span>
      {durationUs !== null && <small className="source-time" dir="ltr">{formatMediaDuration(durationUs)}</small>}
      <button type="button" className="library-item-star" aria-pressed={starred} aria-label={t(starred ? "library.unstar" : "library.star", { name: sound.name })} onClick={() => void toggleFavorite(key)}>
        <AppIcon icon={Star} size="body" aria-hidden fill={starred ? "currentColor" : "none"} />
      </button>
      <button type="button" className="sound-add" aria-label={t("library.add", { name: sound.name })} title={t("media_pool.add_at_playhead")} onClick={onAdd}>
        <AppIcon icon={Plus} size="body" aria-hidden />
      </button>
    </div>
  );
}

export function SoundLibrary({ onMutated }: { onMutated: () => Promise<void> }) {
  const { t } = useTranslation();
  useEffect(watchLibrary, []);
  const { sound_folders: folders, favorites } = useLibrary();
  const media = useProjectStore((s) => s.summary?.media);
  const [shelf, setShelf] = useState<Shelf>("project");
  const [query, setQuery] = useState("");
  const [inFolder, setInFolder] = useState<{ folder: string; sounds: LibrarySound[] } | null>(null);
  const player = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const shown = shelf === "project" || shelf === "favorites" || folders.includes(shelf) ? shelf : "project";

  useEffect(() => {
    if (!folders.includes(shown)) return;
    let gone = false;
    window.api.library.ask({ do: "sounds", folder: shown }).then((sounds) => { if (!gone) setInFolder({ folder: shown, sounds }); }).catch(() => { if (!gone) setInFolder({ folder: shown, sounds: [] }); });
    return () => { gone = true; };
  }, [shown, folders]);
  const stop = useCallback(() => { player.current?.pause(); player.current = null; setPlaying(null); }, []);
  useEffect(() => stop, [stop]);
  // A sound is heard until another starts, or the shelf changes.
  useEffect(stop, [shown, stop]);

  const sounds = useMemo((): Sound[] => {
    const own = (media ?? []).filter((m) => m.kind === "Audio" && m.available).map((m) => ({ name: m.label, path: m.path, inside: m.bin ?? "", durationUs: m.duration_us }));
    const list: Sound[] = shown === "project" ? own
      : shown === "favorites" ? favorites.filter((k) => k.startsWith("sound:")).map((k) => k.slice(6)).map((path) => own.find((s) => s.path === path) ?? { name: nameOf(path).replace(/\.[^.]+$/, ""), path, inside: "", durationUs: null })
      : inFolder?.folder === shown ? inFolder.sounds.map((s) => ({ ...s, durationUs: null })) : [];
    const asked = query.trim().toLocaleLowerCase();
    return asked ? list.filter((s) => `${s.inside}/${s.name}`.toLocaleLowerCase().includes(asked)) : list;
  }, [media, shown, favorites, inFolder, query]);

  const play = (path: string) => {
    if (playing === path) return stop();
    stop();
    const sound = new Audio(convertFileSrc(path));
    player.current = sound;
    setPlaying(path);
    setAt(0);
    sound.ontimeupdate = () => setAt(sound.duration > 0 ? sound.currentTime / sound.duration : 0);
    sound.onended = stop;
    void sound.play().catch(stop);
  };
  const add = (path: string) => void placeAtPlayhead(soundKey(path)).then(onMutated);
  const addFolder = async () => {
    const folder = await open({ title: t("library.add_folder"), directory: true, multiple: false });
    if (typeof folder !== "string") return;
    try {
      await window.api.library.ask({ do: "add_sound_folder", folder });
      setShelf(folder);
    } catch (err) { logMutationFailure(err, "Add folder"); }
  };

  return (
    <section className="library-panel sound-library" aria-label={t("library.sounds")}>
      <div className="media-bins">
        {(["project", "favorites", ...folders] as Shelf[]).map((s) => {
          const own = folders.includes(s);
          return (
            <span key={s} className="media-bin-wrap">
              <button type="button" className="media-bin" aria-pressed={shown === s} title={own ? s : undefined} onClick={() => setShelf(s)}>
                <span dir="auto">{own ? nameOf(s) : t(s === "project" ? "library.in_project" : "library.favorites")}</span>
              </button>
              {own && shown === s && (
                <button type="button" className="library-item-star is-remove" aria-label={t("library.forget_folder", { name: nameOf(s) })} title={t("library.forget_folder_hint")}
                  onClick={() => void window.api.library.ask({ do: "remove_sound_folder", folder: s })}><AppIcon icon={X} size="micro" aria-hidden /></button>
              )}
            </span>
          );
        })}
        <Button size="sm" variant="outline" onClick={() => void addFolder()}><AppIcon icon={FolderPlus} size="body" aria-hidden />{t("library.add_folder")}</Button>
      </div>
      <AppInput value={query} onValueChange={setQuery} placeholder={t("library.search")} aria-label={t("library.search")} />
      {sounds.length === 0 && <p className="caption-hint">{t(query ? "library.no_match" : shown === "project" ? "library.no_project_sounds" : shown === "favorites" ? "library.empty_favorites" : "library.empty_folder")}</p>}
      <div className="sound-list">
        {sounds.map((s) => <SoundRow key={s.path} sound={s} playing={playing === s.path} at={at} onPlay={() => play(s.path)} onAdd={() => add(s.path)} />)}
      </div>
    </section>
  );
}
