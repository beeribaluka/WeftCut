// Mixes a finished layer with the picture already under it. It is the last
// filter of the layer's own chain, not pixi's `container.blendMode`: that one
// is dropped on a node that carries other filters.
import { BlendModeFilter, type Renderer } from 'pixi.js';
import { BLEND_MODES, type BlendMode } from '../../../../shared/blendModes';

const glsl = `
vec3 mixColours(vec3 b, vec3 s) {
  if (uBlend < 1.5) { return b * s; }
  if (uBlend < 2.5) { return b + s - b * s; }
  if (uBlend < 3.5) { return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(vec3(0.5), b)); }
  if (uBlend < 4.5) { return min(b, s); }
  if (uBlend < 5.5) { return max(b, s); }
  if (uBlend < 6.5) { return min(b + s, vec3(1.0)); }
  return abs(b - s);
}`;
const wgsl = `
fn mixColours(b: vec3<f32>, s: vec3<f32>) -> vec3<f32> {
  let mode = blendUniforms.uBlend;
  if (mode < 1.5) { return b * s; }
  if (mode < 2.5) { return b + s - b * s; }
  if (mode < 3.5) { return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(vec3<f32>(0.5), b)); }
  if (mode < 4.5) { return min(b, s); }
  if (mode < 5.5) { return max(b, s); }
  if (mode < 6.5) { return min(b + s, vec3<f32>(1.0)); }
  return abs(b - s);
}`;
/** Straight colours in, premultiplied out: where only one of the two pictures
 *  covers a pixel, that one shows unchanged. */
const body = (out: string) => `
  ${out} = MIXED(back.rgb * (1.0 - front.a) + front.rgb * (1.0 - back.a)
    + front.a * back.a * mixColours(back.rgb / max(back.a, 0.0001), front.rgb / max(front.a, 0.0001)), blendedAlpha);`;

export class BlendFilter extends BlendModeFilter {
  constructor() {
    super({
      gl: { functions: glsl, main: body('finalColor').replace('MIXED', 'vec4') },
      gpu: { functions: wgsl, main: body('out').replace('MIXED', 'vec4<f32>') },
    });
  }

  /** `renderer` is told to keep a readable copy of the frame: WebGL has none
   *  unless asked, and pixi skips the whole chain without one. */
  sync(mode: BlendMode, renderer: Renderer | null): this {
    (this.resources.blendUniforms as { uniforms: { uBlend: number } }).uniforms.uBlend = BLEND_MODES.indexOf(mode);
    const buffer = (renderer as { backBuffer?: { useBackBuffer: boolean } } | null)?.backBuffer;
    if (buffer) buffer.useBackBuffer = true;
    return this;
  }
}
