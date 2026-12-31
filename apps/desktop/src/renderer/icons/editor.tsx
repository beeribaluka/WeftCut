// The editor's own icon family: the library sections and the editing tools.
// One grid (24), one stroke, round joins; a filled detail marks the part of the
// glyph the action is about. Everything else in the app uses lucide.

import type { ComponentType, ReactNode } from "react";
import type { LucideProps } from "lucide-react";

function glyph(name: string, body: ReactNode): ComponentType<LucideProps> {
  const Glyph = ({ size, absoluteStrokeWidth: _absolute, strokeWidth, ...props }: LucideProps) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size ?? 24}
      height={size ?? 24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth ?? 1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {body}
    </svg>
  );
  Glyph.displayName = name;
  return Glyph;
}

const solid = { fill: "currentColor", stroke: "none" } as const;

/* ── Library sections ─────────────────────────────────────────────────── */

export const MediaIcon = glyph("MediaIcon", <>
  <rect x="3" y="5" width="18" height="14" rx="3" />
  <path {...solid} d="M10.2 9.3v5.4a.6.6 0 0 0 .92.5l4.2-2.7a.6.6 0 0 0 0-1l-4.2-2.7a.6.6 0 0 0-.92.5Z" />
</>);

export const AudioIcon = glyph("AudioIcon", <>
  <path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3" />
</>);

export const TextIcon = glyph("TextIcon", <>
  <path d="M5 7.5V5h14v2.5M12 5v14" />
  <path d="M9 19h6" />
</>);

export const StickerIcon = glyph("StickerIcon", <>
  <path d="M20 12.5V8a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v8a4 4 0 0 0 4 4h4.5Z" />
  <path d="M12.5 20c0-4.2 3.3-7.5 7.5-7.5" />
  <circle {...solid} cx="9" cy="9.5" r="1.2" />
  <circle {...solid} cx="14.5" cy="9.5" r="1.2" />
</>);

export const EffectsIcon = glyph("EffectsIcon", <>
  <path d="M13.5 10.5 4 20" />
  <path d="M15.5 3v3M15.5 11v2M19 8.5h2.5M9.5 8.5h2" />
  <circle {...solid} cx="15.5" cy="8.5" r="1.7" />
  <path d="M19.2 4.8l-.9.9M19.2 12.2l-.9-.9" />
</>);

export const TransitionsIcon = glyph("TransitionsIcon", <>
  <path d="M3 6.5v11a1 1 0 0 0 1.6.8l6.6-5a1.6 1.6 0 0 0 0-2.6l-6.6-5a1 1 0 0 0-1.6.8Z" />
  <path {...solid} d="M21.8 6.5v11a.9.9 0 0 1-1.45.7l-7-5.3a1.1 1.1 0 0 1 0-1.8l7-5.3a.9.9 0 0 1 1.45.7Z" />
</>);

export const CaptionsIcon = glyph("CaptionsIcon", <>
  <rect x="3" y="5" width="18" height="14" rx="3" />
  <path d="M7 15.5h6M16 15.5h1M7 12h2M12 12h5" />
</>);

export const FiltersIcon = glyph("FiltersIcon", <>
  <circle cx="12" cy="8.5" r="4.8" />
  <circle cx="8.3" cy="14.8" r="4.8" />
  <circle cx="15.7" cy="14.8" r="4.8" />
</>);

export const AdjustmentIcon = glyph("AdjustmentIcon", <>
  <path d="M4 7h7M17 7h3M4 17h3M13 17h7" />
  <circle cx="14" cy="7" r="2.6" />
  <circle cx="10" cy="17" r="2.6" />
</>);

export const TemplatesIcon = glyph("TemplatesIcon", <>
  <rect x="3.5" y="4" width="7" height="16" rx="2" />
  <rect x="14" y="4" width="6.5" height="6.5" rx="2" />
  <rect {...solid} x="13.2" y="13.2" width="8.1" height="7.6" rx="2.2" />
</>);

/* ── Editing tools ────────────────────────────────────────────────────── */

export const SelectToolIcon = glyph("SelectToolIcon", <path d="M6 4.2v14.3a.7.7 0 0 0 1.2.5l3.6-3.6 5.4-.1a.7.7 0 0 0 .5-1.2L7.2 3.7A.7.7 0 0 0 6 4.2Z" />);

export const BladeToolIcon = glyph("BladeToolIcon", <>
  <path d="M5 8.5 8 4h8l3 4.5v6L16 20H8l-3-5.5Z" />
  <path d="M8.5 12h1.6M13.9 12h1.6" />
  <circle {...solid} cx="12" cy="12" r="1.3" />
</>);

export const SplitIcon = glyph("SplitIcon", <>
  <path d="M9 6H6.5A2.5 2.5 0 0 0 4 8.5v7A2.5 2.5 0 0 0 6.5 18H9M15 6h2.5A2.5 2.5 0 0 1 20 8.5v7a2.5 2.5 0 0 1-2.5 2.5H15" />
  <path d="M12 3v18" />
</>);

export const TrimStartIcon = glyph("TrimStartIcon", <>
  <path d="M10 3v18" />
  <path d="M13.5 6h4A2.5 2.5 0 0 1 20 8.5v7a2.5 2.5 0 0 1-2.5 2.5h-4" />
  <path d="M6.5 6.6h-.6M4 9.5v.6M4 14v.6M6.5 17.4h-.6" />
</>);

export const TrimEndIcon = glyph("TrimEndIcon", <>
  <path d="M14 3v18" />
  <path d="M10.5 6h-4A2.5 2.5 0 0 0 4 8.5v7A2.5 2.5 0 0 0 6.5 18h4" />
  <path d="M17.5 6.6h.6M20 9.5v.6M20 14v.6M17.5 17.4h.6" />
</>);

export const FreezeIcon = glyph("FreezeIcon", <>
  <rect x="3.5" y="5" width="17" height="14" rx="3" />
  <path d="M12 8.5v7M9 10.2l6 3.6M15 10.2l-6 3.6" />
</>);

export const ReverseIcon = glyph("ReverseIcon", <>
  <path d="M4 5.5v4.2h4.2" />
  <path d="M4.6 9.7A8 8 0 1 1 4 13" />
  <path {...solid} d="M14.6 9.6v4.8a.55.55 0 0 1-.86.45l-3.5-2.4a.55.55 0 0 1 0-.9l3.5-2.4a.55.55 0 0 1 .86.45Z" />
</>);

export const MirrorIcon = glyph("MirrorIcon", <>
  <path d="M12 3v2.5M12 9v2M12 14v2M12 19v2" />
  <path d="M8.5 7 3.5 17h5Z" />
  <path fill="currentColor" d="M15.5 7l5 10h-5Z" />
</>);

export const RotateIcon = glyph("RotateIcon", <>
  <rect x="4" y="10" width="10" height="10" rx="2" />
  <path d="M10 5.5h4.5A5 5 0 0 1 19.5 10.5v2.5" />
  <path d="M17 10.8l2.5 2.5 2.5-2.5" />
</>);

export const CropIcon = glyph("CropIcon", <>
  <path d="M7 3v12a2 2 0 0 0 2 2h12" />
  <path d="M3 7h12a2 2 0 0 1 2 2v12" />
</>);

export const MainTrackMagnetIcon = glyph("MainTrackMagnetIcon", <>
  <path d="M7 4v7a5 5 0 0 0 10 0V4" />
  <path d="M4.5 4H9M15 4h4.5M7 7.5h2.5M14.5 7.5H17" />
  <path d="M4 20h16" />
</>);

export const SnapIcon = glyph("SnapIcon", <>
  <path d="M12 3v18" />
  <path d="M3 8.5h4.5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H3M21 8.5h-4.5a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1H21" />
</>);

export const LinkageIcon = glyph("LinkageIcon", <>
  <path d="M10.5 6.5 12 5a4.2 4.2 0 0 1 6 6l-1.5 1.5M13.5 17.5 12 19a4.2 4.2 0 0 1-6-6l1.5-1.5" />
  <path d="M9.5 14.5l5-5" />
</>);

export const HoverScrubIcon = glyph("HoverScrubIcon", <>
  <path d="M8 3h5M10.5 3v18M8 21h5" />
  <path d="M15 11v7.2l1.9-1.7 1.3 2.7" />
  <path d="M15 11l5.4 5-2.6.4" />
</>);

export const KeyframeIcon = glyph("KeyframeIcon", <path d="M12 4.5 19.5 12 12 19.5 4.5 12Z" />);

export const MarkerIcon = glyph("MarkerIcon", <path d="M6.5 4h11v10.5L12 20l-5.5-5.5Z" />);

export const PlayheadReturnIcon = glyph("PlayheadReturnIcon", <>
  <path d="M8.5 3h7v3.5L12 9.5 8.5 6.5Z" />
  <path d="M12 9.5V21" />
  <path d="M3 15h4.5M5.5 13l2 2-2 2M21 15h-4.5M18.5 13l-2 2 2 2" />
</>);
