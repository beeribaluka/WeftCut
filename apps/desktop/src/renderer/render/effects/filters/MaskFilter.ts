// Rectangle, ellipse and linear masks, as visual effects. Coverage is computed
// in SOURCE pixels through the sprite matrix, as CropFilter does, so a mask
// stays glued to the picture under proxies, transforms, mirrors and Groups,
// and preview and export agree.
import { defaultFilterVert, Filter, GlProgram, GpuProgram, Matrix, UniformGroup, type Sprite } from 'pixi.js';
import { MASK_SHAPES, type MaskShape } from '../../../../shared/effects/mask';
import { pinUniformBuffer, releaseUniformBuffer } from './uniformBufferResidency';

const fragment = `
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform mat3 uMaskMatrix;
uniform vec4 uBox;
uniform vec4 uShape;
uniform vec4 uSource;
uniform vec4 uInputPixel;
float coverage(vec2 uv) {
  vec2 size = max(uSource.xy, vec2(1.0));
  vec2 p = (uMaskMatrix * vec3(uv, 1.0)).xy;
  vec2 q = (p - uBox.xy) * size;
  float c = cos(uShape.x), s = sin(uShape.x);
  q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y);
  vec2 halfSize = max(uBox.zw * size * 0.5, vec2(0.0001));
  float d;
  if (uSource.z < 0.5) {
    float r = uShape.y * min(halfSize.x, halfSize.y);
    vec2 e = abs(q) - halfSize + r;
    d = length(max(e, vec2(0.0))) + min(max(e.x, e.y), 0.0) - r;
  } else if (uSource.z < 1.5) {
    d = (length(q / halfSize) - 1.0) * min(halfSize.x, halfSize.y);
  } else {
    d = q.y;
  }
  // One screen pixel in source pixels, so a hard edge stays antialiased.
  // Not named "step": that would hide the built-in used below.
  vec2 pixel = (abs(uMaskMatrix[0].xy) * uInputPixel.z + abs(uMaskMatrix[1].xy) * uInputPixel.w) * size;
  float soft = max(uShape.z * min(size.x, size.y), max(max(pixel.x, pixel.y), 0.0001));
  float inside = clamp(0.5 - d / soft, 0.0, 1.0);
  return mix(inside, 1.0 - inside, step(0.5, uShape.w));
}
void main() {
  finalColor = texture(uTexture, vTextureCoord) * coverage(vTextureCoord);
}`;

const source = `
struct GlobalFilterUniforms {
  uInputSize: vec4<f32>, uInputPixel: vec4<f32>, uInputClamp: vec4<f32>,
  uOutputFrame: vec4<f32>, uGlobalFrame: vec4<f32>, uOutputTexture: vec4<f32>,
};
struct MaskUniforms { uMaskMatrix: mat3x3<f32>, uBox: vec4<f32>, uShape: vec4<f32>, uSource: vec4<f32> };
@group(0) @binding(0) var<uniform> gfu: GlobalFilterUniforms;
@group(0) @binding(1) var uTexture: texture_2d<f32>;
@group(0) @binding(2) var uSampler: sampler;
@group(1) @binding(0) var<uniform> mu: MaskUniforms;
struct VSOutput { @builtin(position) position: vec4<f32>, @location(0) uv: vec2<f32> };
@vertex fn mainVertex(@location(0) aPosition: vec2<f32>) -> VSOutput {
  var p = aPosition * gfu.uOutputFrame.zw + gfu.uOutputFrame.xy;
  p.x = p.x * (2.0 / gfu.uOutputTexture.x) - 1.0;
  p.y = p.y * (2.0 * gfu.uOutputTexture.z / gfu.uOutputTexture.y) - gfu.uOutputTexture.z;
  return VSOutput(vec4(p, 0.0, 1.0), aPosition * (gfu.uOutputFrame.zw * gfu.uInputSize.zw));
}
fn coverage(uv: vec2<f32>) -> f32 {
  let size = max(mu.uSource.xy, vec2<f32>(1.0));
  let p = (mu.uMaskMatrix * vec3(uv, 1.0)).xy;
  var q = (p - mu.uBox.xy) * size;
  let c = cos(mu.uShape.x);
  let s = sin(mu.uShape.x);
  q = vec2<f32>(c * q.x + s * q.y, -s * q.x + c * q.y);
  let halfSize = max(mu.uBox.zw * size * 0.5, vec2<f32>(0.0001));
  var d: f32;
  if (mu.uSource.z < 0.5) {
    let r = mu.uShape.y * min(halfSize.x, halfSize.y);
    let e = abs(q) - halfSize + r;
    d = length(max(e, vec2<f32>(0.0))) + min(max(e.x, e.y), 0.0) - r;
  } else if (mu.uSource.z < 1.5) {
    d = (length(q / halfSize) - 1.0) * min(halfSize.x, halfSize.y);
  } else {
    d = q.y;
  }
  let pixel = (abs(mu.uMaskMatrix[0].xy) * gfu.uInputPixel.z + abs(mu.uMaskMatrix[1].xy) * gfu.uInputPixel.w) * size;
  let soft = max(mu.uShape.z * min(size.x, size.y), max(max(pixel.x, pixel.y), 0.0001));
  let inside = clamp(0.5 - d / soft, 0.0, 1.0);
  return mix(inside, 1.0 - inside, step(0.5, mu.uShape.w));
}
@fragment fn mainFragment(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
  return textureSample(uTexture, uSampler, uv) * coverage(uv);
}`;

export type MaskParamName = 'x' | 'y' | 'width' | 'height' | 'rotation' | 'radius' | 'feather' | 'invert';

export class MaskFilter extends Filter {
  private readonly maskUniforms: UniformGroup<{
    uMaskMatrix: { value: Matrix; type: 'mat3x3<f32>' };
    uBox: { value: Float32Array; type: 'vec4<f32>' };
    uShape: { value: Float32Array; type: 'vec4<f32>' };
    uSource: { value: Float32Array; type: 'vec4<f32>' };
  }>;
  private sprite: Sprite | null = null;

  constructor(shape: MaskShape) {
    const maskUniforms = new UniformGroup({
      uMaskMatrix: { value: new Matrix(), type: 'mat3x3<f32>' },
      uBox: { value: new Float32Array([0.5, 0.5, 1, 1]), type: 'vec4<f32>' },
      uShape: { value: new Float32Array([0, 0, 0, 0]), type: 'vec4<f32>' },
      uSource: { value: new Float32Array([1, 1, MASK_SHAPES.indexOf(shape), 0]), type: 'vec4<f32>' },
    });
    super({
      glProgram: GlProgram.from({ vertex: defaultFilterVert, fragment, name: 'mask-filter' }),
      gpuProgram: GpuProgram.from({ vertex: { source, entryPoint: 'mainVertex' }, fragment: { source, entryPoint: 'mainFragment' } }),
      resources: { maskUniforms },
    });
    this.maskUniforms = maskUniforms;
  }

  applyParam(name: MaskParamName, value: number): void {
    const { uBox, uShape } = this.maskUniforms.uniforms;
    switch (name) {
      case 'x': uBox[0] = value; break;
      case 'y': uBox[1] = value; break;
      case 'width': uBox[2] = value; break;
      case 'height': uBox[3] = value; break;
      case 'rotation': uShape[0] = value * Math.PI / 180; break;
      case 'radius': uShape[1] = value; break;
      case 'feather': uShape[2] = value; break;
      case 'invert': uShape[3] = value; break;
    }
  }

  /** The sprite whose picture is masked; set each time the layer is staged. */
  bind(sprite: Sprite): void {
    this.sprite = sprite;
    const { uSource } = this.maskUniforms.uniforms;
    uSource[0] = sprite.texture.orig.width;
    uSource[1] = sprite.texture.orig.height;
  }

  override apply(...args: Parameters<Filter['apply']>): void {
    if (this.sprite) args[0].calculateSpriteMatrix(this.maskUniforms.uniforms.uMaskMatrix, this.sprite);
    super.apply(...args);
    pinUniformBuffer(this.maskUniforms);
  }

  override destroy(destroyPrograms = false): void {
    releaseUniformBuffer(this.maskUniforms);
    super.destroy(destroyPrograms);
  }
}
