// Changing the canvas shape without losing the picture: every visual layer keeps
// its place relative to the frame, and a media layer that was fitted inside the
// old frame stays fitted inside the new one. The mapping inverts itself, so
// switching 16:9 to 9:16 and back restores what was there.
import type { Animated, Composition, Layer, Project } from '../model'
import { mediaExtent } from './media'

type Size = { width: number; height: number }

const scaled = (a: Animated<number>, factor: number): Animated<number> =>
  a.mode === 'Static'
    ? { mode: 'Static', value: a.value * factor }
    : { ...a, value: a.value.map((k) => ({ ...k, value: k.value * factor })) }

function sourceSize(p: Project, layer: Layer): Size | null {
  const params = layer.params
  if (params.kind === 'VideoClip' || params.kind === 'ImageOverlay') {
    const size = mediaExtent(p.media_pool[params.media])
    return size ? { width: size.width * (params.crop?.w ?? 1), height: size.height * (params.crop?.h ?? 1) } : null
  }
  if (params.kind === 'CompositionRef') return p.compositions[params.composition] ?? null
  return null
}

export function reframeComposition(p: Project, comp: Composition, next: Size): void {
  const sx = next.width / comp.width
  const sy = next.height / comp.height
  if (sx === 1 && sy === 1) return
  for (const track of comp.tracks) {
    for (const layer of track.layers) {
      const params = layer.params
      if (params.kind === 'Color') {
        if (params.width === comp.width && params.height === comp.height) {
          params.width = next.width
          params.height = next.height
        }
        continue
      }
      if (!('transform' in params)) continue
      const t = params.transform
      if (t.position.mode === 'XY') {
        t.position = { mode: 'XY', x: scaled(t.position.x, sx), y: scaled(t.position.y, sy) }
      } else {
        for (const node of t.position.path.nodes) {
          for (const point of [node.point, node.in_handle, node.out_handle]) {
            point.x *= sx
            point.y *= sy
          }
        }
      }
      const source = sourceSize(p, layer)
      if (!source) continue
      const fit = (frame: Size) => Math.min(frame.width / source.width, frame.height / source.height)
      const factor = fit(next) / fit(comp)
      t.scale_x = scaled(t.scale_x, factor)
      t.scale_y = scaled(t.scale_y, factor)
    }
  }
}
