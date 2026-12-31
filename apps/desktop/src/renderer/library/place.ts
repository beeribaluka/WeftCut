// Puts one thing from the library panels on the timeline. Its key says what it
// is: `title:<design>` or `sound:<path>`.
import i18n from "../i18n";
import { tryMutate } from "../errors/tryMutate";
import { addTitle, importMedia } from "../ipc";
import { addMediaLayerIn } from "../ipc/compositionScoped";
import { focusedPlayheadUs } from "../state/playheadProjection";
import { currentOpenComposition, useProjectStore } from "../state/projectStore";
import { setLayerSelection } from "../state/selectionStore";
import { markUsed } from "./libraryStore";

export const TITLE_US = 3_000_000;
export const soundKey = (path: string) => `sound:${path}`;
export const titleKey = (design: string) => `title:${design}`;

const samePath = (a: string, b: string) => a.replace(/\\/g, "/") === b.replace(/\\/g, "/");

/** A sound already in the project is used again, not imported twice. */
async function mediaOf(path: string): Promise<string> {
  const known = useProjectStore.getState().summary?.media.find((m) => m.available && samePath(m.path, path));
  return known?.id ?? importMedia(path);
}

export async function placeLibraryItem(key: string, tStartUs: number, compositionId: string | null): Promise<boolean> {
  const id = key.slice(key.indexOf(":") + 1);
  const make: Record<string, () => Promise<string[]>> = {
    title: () => addTitle(id, tStartUs, tStartUs + TITLE_US, i18n.language.startsWith("he") ? "he" : "en", compositionId),
    sound: async () => [await addMediaLayerIn({ compositionId, mediaId: await mediaOf(id), tStartUs })],
  };
  return tryMutate(async () => {
    const layers = await make[key.slice(0, key.indexOf(":"))]!();
    if (layers[0]) setLayerSelection(layers[0], layers);
    markUsed(key);
  }, "Add from library");
}

export const placeAtPlayhead = (key: string) => placeLibraryItem(key, focusedPlayheadUs(), currentOpenComposition()?.id ?? null);
