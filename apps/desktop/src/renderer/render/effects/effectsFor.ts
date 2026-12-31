// Resolves a layer's effect chain to the ordered Pixi filter list for a
// single frame. A thin adapter so Compositor does not need to call
// EffectChain.sync directly, and so this logic is unit-testable without
// pulling in the full Compositor import graph.

import type { Filter } from "pixi.js";
import type { EffectView, LayerSummary } from "../../ipc";
import type { EffectChain } from "./EffectChain";
import type { EffectInputRequest } from './EffectInputCapture';
import { draftEffectFor } from './effectOverrides';
import { isMaskKind } from '../../../shared/effects/mask';
import { isOffChainKind } from '../../../shared/effects/families';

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
  return chain.sync(drawnEffects(layer, opts?.previewEffectsEnabled).filter((e) => !isOffChainKind(e.kind)), tInLayerUs,
    opts?.effectInput?.layerId === layer.id ? opts.effectInput : undefined);
}

/** The layer's effects as this frame draws them: what is bypassed is out, what
 *  is being dragged into being is in. */
export function drawnEffects(layer: LayerSummary, previewEffectsEnabled = true): EffectView[] {
  // A mask is framing, like a crop; a backdrop and a motion are too: they stay on when effects are
  // bypassed.
  const own = !previewEffectsEnabled
    ? (layer.effects ?? []).filter((e) => isMaskKind(e.kind) || isOffChainKind(e.kind))
    : layer.effects ?? [];
  const draft = draftEffectFor(layer.id);
  return draft && !own.some((e) => e.kind === draft.kind)
    ? [...own, {
        id: `draft:${layer.id}`, kind: draft.kind, enabled: true,
        params: Object.fromEntries(Object.entries(draft.params).map(([key, value]) => [key, { mode: "Static" as const, value }])),
      }]
    : own;
}
