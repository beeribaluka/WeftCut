// One picture tool (`pictureTools.ts`) as a filter: its parameters, where the
// picture lies under it, and the time inside the clip.
import { defaultFilterVert, Filter, GlProgram, GpuProgram, Matrix, UniformGroup, type Sprite } from 'pixi.js';
import { PICTURE_TOOLS, slotNames, toolGlsl, toolWgsl, type PictureTool, type PictureToolKind } from './pictureTools';
import { pinUniformBuffer, releaseUniformBuffer } from './uniformBufferResidency';

export class PictureToolFilter extends Filter {
  private readonly tool: UniformGroup<{
    uPlace: { value: Matrix; type: 'mat3x3<f32>' };
    uScene: { value: Float32Array; type: 'vec4<f32>' };
  }>;
  private readonly params: readonly string[];
  private readonly slots: Float32Array[];
  private sprite: Sprite | null = null;

  constructor(kind: PictureToolKind) {
    const spec: PictureTool = PICTURE_TOOLS[kind];
    const slots = slotNames(spec).map((name) => [name, { value: new Float32Array(4), type: 'vec4<f32>' as const }] as const);
    const tool = new UniformGroup({
      uPlace: { value: new Matrix(), type: 'mat3x3<f32>' as const },
      uScene: { value: new Float32Array([1, 0, 0, 0]), type: 'vec4<f32>' as const },
      ...Object.fromEntries(slots),
    });
    const wgsl = toolWgsl(spec);
    super({
      glProgram: GlProgram.from({ vertex: defaultFilterVert, fragment: toolGlsl(spec), name: `tool-${kind}-filter` }),
      gpuProgram: GpuProgram.from({ vertex: { source: wgsl, entryPoint: 'mainVertex' }, fragment: { source: wgsl, entryPoint: 'mainFragment' } }),
      resources: { tool },
    });
    this.tool = tool;
    this.params = spec.params;
    this.slots = slots.map(([, slot]) => slot.value);
  }

  applyParam(name: string, value: number): void {
    const i = this.params.indexOf(name);
    this.slots[Math.floor(i / 4)]![i % 4] = value;
  }

  /** The sprite the tool works on; set each time the layer is staged. */
  bind(sprite: Sprite): void {
    this.sprite = sprite;
    const { width, height } = sprite.texture.orig;
    this.tool.uniforms.uScene[0] = height > 0 ? width / height : 1;
  }

  setTime(tInLayerUs: number): void {
    this.tool.uniforms.uScene[1] = tInLayerUs / 1_000_000;
  }

  override apply(...args: Parameters<Filter['apply']>): void {
    if (this.sprite) args[0].calculateSpriteMatrix(this.tool.uniforms.uPlace, this.sprite);
    super.apply(...args);
    pinUniformBuffer(this.tool);
  }

  override destroy(destroyPrograms = false): void {
    releaseUniformBuffer(this.tool);
    super.destroy(destroyPrograms);
  }
}
