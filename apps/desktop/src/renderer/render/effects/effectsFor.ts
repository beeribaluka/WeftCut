// Resolves a layer's effect chain to the ordered Pixi filter list for a
// single frame. A thin adapter so Compositor does not need to call
// EffectChain.sync directly, and so this logic is unit-testable without
// pulling in the full Compositor import graph.

import type { Filter } from "pixi.js";
import type { LayerSummary } from "../../ipc";
import type { EffectChain } from "./EffectChain";
import type { EffectInputRequest } from './EffectInputCapture';
import { isMaskKind } from '../../../shared/effects/mask';

/** Resolve a layer's effect chain to the ordered Pixi filters for this frame.
 *
 * Pass `opts.previewEffectsEnabled = false` to skip all filters during
 * scrub/preview (LOD gate). Compositor pins it true in export mode, so the
 * gate is inert on the export path — export is always full-quality.
 */
export function effectsFor(
  chain: EffectChain,
  layer: LayerSummary,
  tInLayerUs: number,
  opts?: { previewEffectsEnabled?: boolean; effectInput?: EffectInputRequest },
): Filter[] {
  // A mask is framing, like a crop: it stays on when effects are bypassed.
  const effects = opts?.previewEffectsEnabled === false
    ? (layer.effects ?? []).filter((e) => isMaskKind(e.kind))
    : layer.effects ?? [];
  return chain.sync(effects, tInLayerUs,
    opts?.effectInput?.layerId === layer.id ? opts.effectInput : undefined);
}
