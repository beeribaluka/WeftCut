// A family of effects put on clips at once (`shared/effects/families.ts`): a
// look, a backdrop, a way to come on. The rest of their effects stay.
import { EFFECT_FAMILIES, type EffectFamily, type EffectStep } from '../../../shared/effects/families'
import { effectParamSpecs } from '../../../shared/effects/params'
import type { Project, Uuid } from '../model'
import { CommandFailure } from '../errors'
import type { IdGen } from '../ids'
import { checkLayerEditable, requireLayer } from './helpers'

function refuse(field: string, detail: string): never {
  throw new CommandFailure({ error: 'InvalidArgument', field, detail })
}

export function parseEffectSet(family: unknown, steps: unknown): { family: EffectFamily; steps: EffectStep[] } {
  const name = String(family) as EffectFamily
  if (!Object.hasOwn(EFFECT_FAMILIES, name)) refuse('family', `one of ${Object.keys(EFFECT_FAMILIES).join(', ')}`)
  const kinds: readonly string[] = EFFECT_FAMILIES[name]
  if (!Array.isArray(steps)) refuse('steps', 'a list of { kind, params }')
  return { family: name, steps: steps.map((step: { kind?: unknown; params?: unknown }, i) => {
    const kind = String(step?.kind ?? '')
    if (!kinds.includes(kind)) refuse(`steps[${i}].kind`, `'${kind}' is not in the ${name} family: one of ${kinds.join(', ')}`)
    const specs = effectParamSpecs(kind)!
    const params: Record<string, number> = {}
    for (const [key, raw] of Object.entries((step.params ?? {}) as Record<string, unknown>)) {
      const spec = specs[key]
      if (!spec) refuse(`steps[${i}].params.${key}`, `${kind} takes ${Object.keys(specs).join(', ')}`)
      if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < spec.range[0] || raw > spec.range[1])
        refuse(`steps[${i}].params.${key}`, `a number from ${spec.range[0]} to ${spec.range[1]}`)
      params[key] = raw
    }
    return { kind, params }
  }) }
}

/** No steps takes the family off. */
export function applyEffectSet(p: Project, idGen: IdGen, layerIds: readonly Uuid[], family: EffectFamily, steps: readonly EffectStep[]): void {
  if (layerIds.length === 0) refuse('layer_ids', 'name at least one clip')
  const kinds: readonly string[] = EFFECT_FAMILIES[family]
  for (const id of layerIds) {
    const { layer } = requireLayer(p, id)
    checkLayerEditable(p, id)
    if (!('transform' in layer.params)) refuse('layer_ids', `layer ${id} has no picture to change`)
    layer.effects = [
      ...layer.effects.filter((e) => !kinds.includes(e.kind)),
      ...steps.map(({ kind, params }) => ({
        id: idGen(), kind, enabled: true,
        params: Object.fromEntries(Object.entries(params).map(([name, value]) => [name, { mode: 'Static' as const, value }])),
      })),
    ]
  }
}
