// Raw IPC views carry AnimTrack<T>; sprites consume plain scalars. The
// Compositor calls these once per layer per frame with the layer-LOCAL
// time (keyframe t_us is relative to the layer's t_start_us). One
// resolution point — preview and the export Worker share it, so
// keyframed properties hold preview==export by construction.
//
// Fallback constants mirror the view builder's per-property defaults
// (`src/main/state/summary.ts`) when a track is absent (x/y/rotation -> 0,
// scale/opacity -> 1, text WHITE, color BLACK).
import { splitApplies, spokenWordAt, WORD_ON_US, type WordMotion, textAnimationAt, textAnimationSpans, textPartAt, textWords, type TextAnimationFrame } from "../../shared/textAnimation";
import type { TextUnit } from "../../shared/effects/textLook";
import { letterCount } from "./text/letters";
import { textLookOf, type TextLook } from "./text/textLook";
import type {
  ColorView,
  EffectView,
  CompositionRefView,
  ImageOverlayView,
  MotifView,
  Rgba,
  TextView,
  VideoClipView,
} from "../ipc";
import { resolveAnimated, resolveAnimatedColor } from "./animated";
import { DEFAULT_ANCHOR } from "./anchorPivot";
import { evaluatePosition, previewPosition } from './position';
import { evaluateMotionPath } from '../eval';

/// The transform tracks every visual view resolves, so a new one can't be added
/// to some kinds and forgotten on others.
type TransformTrackKey =
  | "x"
  | "y"
  | "scale_x"
  | "scale_y"
  | "rotation_deg"
  | "anchor_x"
  | "anchor_y"
  | "opacity";

/// The resolved scalars, spliced over the raw view's track fields.
interface ResolvedTransform {
  x: number;
  y: number;
  scale_x: number;
  scale_y: number;
  rotation_deg: number;
  /// LANDMINE: this must fall back to `DEFAULT_ANCHOR` and nothing else. The box
  /// drawn by the on-canvas gizmo derives from the same constant; a local `?? 0`
  /// here is exactly how the box and the picture once pivoted around different
  /// points, with neither looking broken alone (anchorPivot.ts).
  anchor_x: number;
  anchor_y: number;
  opacity: number;
}

// `scale_linked` is also omitted from every transform-bearing Resolved view:
// it is EDITING intent (which the inspector/timeline read off the raw view),
// not a render input — by the time tracks are resolved to scalars the twin
// pair is already two equal numbers.
export interface ResolvedVideoClipView
  extends Omit<VideoClipView, TransformTrackKey | "scale_linked">,
    ResolvedTransform {}
export interface ResolvedImageOverlayView
  extends Omit<ImageOverlayView, TransformTrackKey | "scale_linked">,
    ResolvedTransform {}
export interface ResolvedTextView
  extends Omit<TextView, TransformTrackKey | "color" | "scale_linked">,
    ResolvedTransform {
  color: Rgba;
  /** Blur radius of the Blur In entrance at this instant, local px. */
  anim_blur?: number;
  /** Words shown so far by the Word Reveal entrance; absent = all. */
  anim_words?: number;
  /** The word being spoken, counted across the caption. */
  active_word?: number;
  look?: TextLook;
  /** The entrance or exit of a split text, while it plays. */
  parts?: { unit: TextUnit; at: (part: number, count: number) => TextAnimationFrame; key: number | string };
  /// The word a second colour is filling, how much of it, and that colour.
  word_fill?: { word: number; share: number; color: { r: number; g: number; b: number; a: number } };
}
export interface ResolvedColorView extends Omit<ColorView, "color"> {
  color: Rgba;
}
export interface ResolvedMotifView
  extends Omit<MotifView, TransformTrackKey | "scale_linked">,
    ResolvedTransform {}
/// A Group layer's view: the source window stays as authored, the transform
/// resolves like every other visual kind's — the composite is one picture.
export interface ResolvedCompositionRefView
  extends Omit<CompositionRefView, TransformTrackKey | "scale_linked">,
    ResolvedTransform {}

const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 255 };
const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 255 };

/// The transform+opacity resolution shared by all four visual kinds. One
/// function rather than a copy per kind, so the anchor pair can't diverge into
/// a silent kind-specific pivot difference.
function resolveTransform(
  v: Pick<VideoClipView, TransformTrackKey | 'position' | 'path_progress'>,
  tInLayerUs: number,
): ResolvedTransform {
  return {
    ...(v.position && previewPosition(v.position)!==v.position
      ? evaluatePosition(previewPosition(v.position),tInLayerUs)
      : v.position?.mode==='Path'
        ? evaluateMotionPath(v.position.path,resolveAnimated(v.path_progress??v.position.progress,tInLayerUs,0))
        : { x: resolveAnimated(v.x,tInLayerUs,0), y: resolveAnimated(v.y,tInLayerUs,0) }),
    scale_x: resolveAnimated(v.scale_x, tInLayerUs, 1),
    scale_y: resolveAnimated(v.scale_y, tInLayerUs, 1),
    rotation_deg: resolveAnimated(v.rotation_deg, tInLayerUs, 0),
    anchor_x: resolveAnimated(v.anchor_x, tInLayerUs, DEFAULT_ANCHOR),
    anchor_y: resolveAnimated(v.anchor_y, tInLayerUs, DEFAULT_ANCHOR),
    opacity: resolveAnimated(v.opacity, tInLayerUs, 1),
  };
}

export function resolveVideoClipView(v: VideoClipView, tInLayerUs: number): ResolvedVideoClipView {
  return { ...v, ...resolveTransform(v, tInLayerUs), ...resolveFades(v) };
}

export function resolveImageOverlayView(
  v: ImageOverlayView,
  tInLayerUs: number,
): ResolvedImageOverlayView {
  return { ...v, ...resolveTransform(v, tInLayerUs) };
}

/// `durUs` is the layer's length, which the entrance and exit presets play
/// against (`shared/textAnimation.ts`); without it the presets are not applied.
/// `content` with `count` words to a line, its own line breaks aside.
function wordsPerLine(content: string, count: number): string {
  const words = content.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  for (let i = 0; i < words.length; i += count) lines.push(words.slice(i, i + count).join(" "));
  return lines.join("\n");
}

/// What fills the words when a caption has no highlight colour of its own.
const FILL_COLOR = { r: 255, g: 214, b: 10, a: 255 };

/// A caption's words as they are spoken: each comes on in its own way, fills
/// with colour, or has the caption to itself.
function playWords(resolved: ResolvedTextView, v: TextView, motion: WordMotion, times: NonNullable<TextView["word_times"]>, t: number): void {
  const spoken = resolved.active_word;
  if (motion === "Single") {
    resolved.content = spoken === undefined ? "" : textWords(v.content)[spoken] ?? "";
    if (spoken !== undefined) resolved.active_word = 0;
    return;
  }
  if (motion === "Fill") {
    const word = times.find((w) => w.word === spoken);
    // In whole steps, so a still picture is not drawn again.
    const share = word ? Math.round(24 * Math.min(1, Math.max(0, (t - word.start_us) / Math.max(1, word.end_us - word.start_us)))) / 24 : 0;
    resolved.word_fill = { word: spoken ?? -1, share, color: v.highlight_color ?? FILL_COLOR };
    // The colour travels through the word rather than lighting it at once.
    delete resolved.highlight_color;
    return;
  }
  const started = new Map(times.map((w) => [w.word, w.start_us]));
  const since = (word: number): number => {
    // A word with no time of its own comes with the one before it.
    for (let w = word; w >= 0; w--) if (started.has(w)) return t - started.get(w)!;
    return Infinity;
  };
  const last = times.filter((w) => w.start_us <= t).at(-1);
  const moving = last !== undefined && t - last.start_us < WORD_ON_US;
  resolved.parts = { unit: "word", key: moving ? t : last ? `w${last.word}` : "none", at: (part) => spokenWordAt(motion, since(part), v.font_size_px) };
}

export function resolveTextView(v: TextView, tInLayerUs: number, durUs?: number, effects: readonly EffectView[] = []): ResolvedTextView {
  const { look, split } = textLookOf(effects, tInLayerUs);
  const resolved: ResolvedTextView = {
    ...v,
    ...resolveTransform(v, tInLayerUs),
    color: resolveAnimatedColor(v.color, tInLayerUs, WHITE),
    ...(look ? { look } : {}),
  };
  if (split && durUs !== undefined && splitApplies(v.intro, v.outro)) {
    // Only the wrapped text knows its lines; it never has more than its words.
    const most = split.unit === "letter" ? letterCount(v.content) : textWords(v.content).length;
    const timing = (count: number) => ({ ...v, split: { count: Math.max(1, count), spread: split.spread } });
    const spans = textAnimationSpans(v.intro, v.outro, durUs, 0, timing(most));
    if (tInLayerUs < spans.intro || tInLayerUs > durUs - spans.outro) {
      resolved.parts = {
        unit: split.unit, key: tInLayerUs,
        at: (part, count) => textPartAt(v.intro, v.outro, tInLayerUs, durUs, v.font_size_px, timing(count), part),
      };
    }
  }
  const whole = split && splitApplies(v.intro, v.outro)
    // An entrance that has its own parts still plays; its exit is split.
    ? (v.intro === "Typewriter" || v.intro === "WordReveal" ? { intro: v.intro, outro: null } : { intro: null, outro: null })
    : { intro: v.intro, outro: v.outro };
  if ((whole.intro || whole.outro) && durUs !== undefined) {
    const chars = [...v.content].length;
    const a = textAnimationAt(whole.intro, whole.outro, tInLayerUs, durUs, v.font_size_px, chars, v, textWords(v.content).length);
    resolved.opacity *= a.opacity;
    resolved.y += a.dy;
    resolved.x += a.dx;
    resolved.rotation_deg += a.rotation;
    resolved.scale_x *= a.scale;
    resolved.scale_y *= a.scale;
    // Held to whole values, so a frame near the end re-rasterizes nothing.
    if (a.blur > 0.25) resolved.anim_blur = Math.round(a.blur * 4) / 4;
    if (a.visibleWords !== null) resolved.anim_words = a.visibleWords;
    if (a.visibleChars !== null) resolved.content = [...v.content].slice(0, a.visibleChars).join("");
  }
  // The spoken word stays lit until the next one begins.
  const spoken = v.word_times?.filter((w) => w.start_us <= tInLayerUs).at(-1);
  if (spoken) resolved.active_word = spoken.word;
  if (v.word_motion && v.word_times?.length) playWords(resolved, v, v.word_motion, v.word_times, tInLayerUs);
  if (v.words_per_line && v.word_motion !== "Single") resolved.content = wordsPerLine(resolved.content, v.words_per_line);
  return resolved;
}

export function resolveColorView(v: ColorView, tInLayerUs: number): ResolvedColorView {
  return { ...v, color: resolveAnimatedColor(v.color, tInLayerUs, BLACK) };
}

export function resolveMotifView(v: MotifView, tInLayerUs: number): ResolvedMotifView {
  return { ...v, ...resolveTransform(v, tInLayerUs) };
}

export function resolveCompositionRefView(
  v: CompositionRefView,
  tInLayerUs: number,
): ResolvedCompositionRefView {
  return { ...v, ...resolveTransform(v, tInLayerUs) };
}

function resolveFades(v: import('../../shared/timeMapping').TimingFields & { fade_in_us?: number; fade_out_us?: number }) {
  return v.fade_phase ? { fade_in_us: (v.fade_in_us ?? 0) + v.fade_phase.in.num / v.fade_phase.in.den,
    fade_out_us: (v.fade_out_us ?? 0) + v.fade_phase.out.num / v.fade_phase.out.den } : {};
}
