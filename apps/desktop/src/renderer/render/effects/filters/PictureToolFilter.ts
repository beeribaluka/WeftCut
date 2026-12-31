// One picture tool (`pictureTools.ts`) as a filter: its parameters, where the
// picture lies under it, and the time inside the clip.
import { defaultFilterVert, Filter, GlProgram, GpuProgram, Matrix, UniformGroup, Sprite, type Container } from 'pixi.js';
import { PICTURE_TOOLS, slotNames, toolGlsl, toolWgsl, type PictureTool, type PictureToolKind } from './pictureTools';
import { pinUniformBuffer, releaseUniformBuffer } from './uniformBufferResidency';

/** A color or a text is no sprite: its own bounds stand for the picture. */
function asPicture(node: Container): Pick<Sprite, 'texture' | 'anchor' | 'worldTransform'> {
  if (node instanceof Sprite) return node;
  const { minX, minY, width, height } = node.getLocalBounds();
  return {
    texture: { orig: { width: width || 1, height: height || 1 } }, anchor: { x: -minX / (width || 1), y: -minY / (height || 1) },
    worldTransform: node.worldTransform,
  } as Pick<Sprite, 'texture' | 'anchor' | 'worldTransform'>;
}

export class PictureToolFilter extends Filter {
  private readonly tool: UniformGroup<{
    uPlace: { value: Matrix; type: 'mat3x3<f32>' };
    uScene: { value: Float32Array; type: 'vec4<f32>' };
  }>;
  private readonly params: readonly string[];
  private readonly slots: Float32Array[];
  private node: Container | null = null;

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

  /** The node the tool works on; set each time the layer is staged. */
  bind(node: Container): void {
    this.node = node;
    const { width, height } = asPicture(node).texture.orig;
    this.tool.uniforms.uScene[0] = height > 0 ? width / height : 1;
  }

  setTime(tInLayerUs: number): void {
    this.tool.uniforms.uScene[1] = tInLayerUs / 1_000_000;
  }

  override apply(...args: Parameters<Filter['apply']>): void {
    if (this.node) args[0].calculateSpriteMatrix(this.tool.uniforms.uPlace, asPicture(this.node) as Sprite);
    super.apply(...args);
    pinUniformBuffer(this.tool);
  }

  override destroy(destroyPrograms = false): void {
    releaseUniformBuffer(this.tool);
    super.destroy(destroyPrograms);
  }
}
