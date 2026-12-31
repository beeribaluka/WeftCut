// A design's texts drawn with CSS on a small stage, close to how the player
// draws them. Under the pointer they come on the way they do in the video.
import { type CSSProperties } from "react";
import { designTexts, type PlacedText, type TextPreset } from "../../shared/titleDesigns";

const FRAME = { width: 1080, height: 1080 };
const css = (c: { r: number; g: number; b: number; a: number }) => `rgba(${c.r},${c.g},${c.b},${c.a / 255})`;
const family = (list: string) => list.split(",").map((name) => `"${name.trim()}"`).join(",");
const mix = (p: Record<string, number>, suffix = "", alpha = 1) => `rgba(${["red", "green", "blue"].map((k) => Math.round((p[`${k}${suffix}`] ?? 0) * 255)).join()},${alpha})`;

function textStyle(text: PlacedText, whole: number): CSSProperties {
  const { params } = text;
  const em = (px: number) => `${px / text.sizePx}em`;
  const worn = Object.fromEntries(text.effects.map((e) => [e.kind, e.params]));
  const box = worn["text_background"], glow = worn["text_glow"], gradient = worn["text_gradient"];
  const shadows = [
    params.shadow ? `${em(params.shadow.offset_x)} ${em(params.shadow.offset_y)} ${em(params.shadow.blur)} ${css(params.shadow.color)}` : "",
    glow ? `0 0 ${glow["size"]! / 100}em ${mix(glow, "", glow["strength"]! / 100)}` : "",
  ].filter(Boolean);
  return {
    // The stage is a query container, so a design keeps its proportions.
    fontSize: `${(text.sizePx / FRAME.width) * whole}cqw`,
    fontFamily: family(params.font.family), fontWeight: params.font.weight, fontStyle: params.font.italic ? "italic" : "normal", color: css(params.color),
    ...(text.turn ? { rotate: `${text.turn}deg` } : {}),
    ...(params.letter_spacing ? { letterSpacing: em(params.letter_spacing) } : {}),
    ...(params.outline ? { WebkitTextStroke: `${em(params.outline.width * 0.7)} ${css(params.outline.color)}`, paintOrder: "stroke fill" } : {}),
    ...(shadows.length && !gradient ? { textShadow: shadows.join(",") } : {}),
    ...(params.background ? { background: css(params.background), padding: "0 0.25em" } : {}),
    ...(box ? { background: mix(box, "", box["opacity"]! / 100), padding: `${box["padding"]! / 250}em ${box["padding"]! / 100}em`, borderRadius: `${box["radius"]! / 100}em` } : {}),
    ...(gradient ? { backgroundImage: `linear-gradient(${90 + (gradient["angle"] ?? 0)}deg, ${mix(gradient)}, ${mix(gradient, "2")})`, backgroundClip: "text", color: "transparent" } : {}),
  };
}

export function DesignPreview({ design, language, preset = null }: { design: string; language: "he" | "en"; preset?: TextPreset | null }) {
  const texts = designTexts({ design, language, frame: FRAME, preset }) ?? [];
  // One text fills the card; a title keeps its parts' proportions.
  const largest = Math.max(...texts.map((t) => t.sizePx * Math.max(4, t.content.length * 0.55)), 1);
  const whole = Math.min(230, 88 / (largest / FRAME.width));
  return (
    <span className="design-stage" aria-hidden>
      {texts.map((text, i) => (
        <span key={i} className={`design-text${text.params.intro ? ` comes-${text.params.intro}` : ""}`} dir="auto"
          style={{ ...textStyle(text, whole), "--after": `${text.afterUs / 1000}ms` } as CSSProperties}>
          {text.content}
        </span>
      ))}
    </span>
  );
}
