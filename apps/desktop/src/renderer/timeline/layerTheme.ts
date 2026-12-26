import type { LayerParamsView } from "../ipc";
import { COLOR_PALETTES, type ColorPalette } from "../../shared/color-themes";

export interface TimelineLayerTheme {
  surface: string;
  accent: string;
}

const THEMES: Record<
  Exclude<LayerParamsView["kind"], "Color">,
  TimelineLayerTheme
> = {
  VideoClip: { surface: "#1a222d", accent: "#6f91b8" },
  Audio: { surface: "#152723", accent: "#55b09d" },
  ImageOverlay: { surface: "#24212e", accent: "#9786bc" },
  Text: { surface: "#2a251b", accent: "#d2a65d" },
  Motif: { surface: "#28202e", accent: "#b17bc1" },
  // A Group (a placed composition): neutral slate, the one kind with no media
  // hue of its own — it holds every other kind, so borrowing any one of their
  // hues would claim it is that kind. The Group glyph on the block is what
  // names it; the surface only has to read as "not one of the five".
  CompositionRef: { surface: "#22262b", accent: "#8a94a0" },
};

/**
 * Timeline chrome is semantic by media kind. Color layers are the deliberate
 * exception: their real fill is the useful preview, so they keep the
 * project-provided color hint.
 */
export function timelineLayerTheme(
  kind: LayerParamsView["kind"],
  colorHint: string,
): TimelineLayerTheme {
  if (kind === "Color") {
    return { surface: colorHint, accent: "transparent" };
  }
  const palette = activePalette();
  if (!palette) return THEMES[kind];
  const { clip } = palette;
  const surface = {
    VideoClip: clip.video, Audio: clip.audio, ImageOverlay: clip.image,
    Text: clip.text, Motif: clip.motif, CompositionRef: clip.group,
  }[kind];
  // The waveform is drawn in the accent, so it follows the clip's surface.
  return { surface, accent: kind === "Audio" ? clip.wave : THEMES[kind].accent };
}

/** The palette on screen, or null for the upstream dark theme. */
function activePalette(): ColorPalette | null {
  const id = typeof document === "undefined" ? undefined : document.documentElement.dataset.colorTheme;
  return id && Object.hasOwn(COLOR_PALETTES, id) ? COLOR_PALETTES[id as keyof typeof COLOR_PALETTES] : null;
}
