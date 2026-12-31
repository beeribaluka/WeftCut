// The picture, colour or gradient a clip puts behind itself to fill the frame
// (`shared/effects/backdrop.ts`).
import { BlurFilter, Container, FillGradient, Graphics, Sprite, Texture } from 'pixi.js';
import type { EffectView } from '../ipc';
import { VISUAL_EFFECT_PARAMS } from '../../shared/effects/params';
import { isBackdropKind } from '../../shared/effects/backdrop';
import { resolveAnimated } from './animated';
import { isEffectDisabled, overrideFor } from './effects/effectOverrides';

/** A blur eats this much of its own edge, so the picture under it is a little
 *  larger than the frame. */
const OVERSCAN = 1.12;
const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);
const rgb = (r: number, g: number, b: number) => (byte(r) << 16) | (byte(g) << 8) | byte(b);

export const backdropOf = (effects: readonly EffectView[]): EffectView | undefined =>
  [...effects].reverse().find((e) => e.enabled && isBackdropKind(e.kind) && !isEffectDisabled(e.id));

/** Scale that covers `width` × `height` with a `w` × `h` picture. */
export const coverScale = (w: number, h: number, width: number, height: number): number =>
  Math.max(width / Math.max(1, w), height / Math.max(1, h));

export class Backdrop {
  readonly container = new Container();
  private picture: Sprite | null = null;
  private blur: BlurFilter | null = null;
  private plain: Sprite | null = null;
  private shaded: Graphics | null = null;
  private gradient: FillGradient | null = null;
  private gradientKey = '';

  /** Lays the backdrop out for this frame. `source` is the clip's own node: a
   *  blurred backdrop is the same frame, enlarged. False when there is nothing
   *  to draw yet. */
  sync(view: EffectView, tInLayerUs: number, source: Sprite, width: number, height: number, alpha: number): boolean {
    const read = (key: string) => overrideFor(view.id, key)
      ?? resolveAnimated(view.params[key], tInLayerUs, VISUAL_EFFECT_PARAMS[view.kind]![key]!.default);
    this.container.alpha = alpha;
    if (view.kind === 'backdrop_blur') {
      const texture = source.texture;
      if (!texture || texture === Texture.EMPTY) return false;
      if (!this.picture) {
        this.picture = new Sprite();
        this.picture.anchor.set(0.5);
        // A quarter of the pixels: nothing finer survives the blur.
        this.blur = new BlurFilter({ quality: 4, resolution: 0.25 });
        this.picture.filters = [this.blur];
      }
      const picture = this.picture;
      picture.texture = texture;
      const scale = coverScale(texture.orig.width, texture.orig.height, width, height) * OVERSCAN;
      picture.scale.set(scale * Math.sign(source.scale.x || 1), scale * Math.sign(source.scale.y || 1));
      picture.position.set(width / 2, height / 2);
      this.blur!.strength = read('amount') / 100 * Math.min(width, height) * 0.08;
      const light = 1 - read('dim') / 100;
      picture.tint = rgb(light, light, light);
      this.show(picture);
      return true;
    }
    const first = rgb(read('red'), read('green'), read('blue'));
    if (view.kind === 'backdrop_color') {
      this.plain ??= new Sprite(Texture.WHITE);
      this.plain.tint = first;
      this.plain.setSize(width, height);
      this.show(this.plain);
      return true;
    }
    const second = rgb(read('red2'), read('green2'), read('blue2'));
    const angle = read('angle');
    const key = [first, second, angle, width, height].join();
    if (key !== this.gradientKey) {
      this.gradientKey = key;
      const a = angle * Math.PI / 180;
      const reach = (Math.abs(Math.cos(a)) * width + Math.abs(Math.sin(a)) * height) / 2;
      const [dx, dy] = [Math.cos(a) * reach, Math.sin(a) * reach];
      this.gradient?.destroy();
      this.gradient = new FillGradient({
        type: 'linear', textureSpace: 'global',
        start: { x: width / 2 - dx, y: height / 2 - dy }, end: { x: width / 2 + dx, y: height / 2 + dy },
        colorStops: [{ offset: 0, color: first }, { offset: 1, color: second }],
      });
      this.shaded ??= new Graphics();
      this.shaded.clear().rect(0, 0, width, height).fill(this.gradient);
    }
    this.show(this.shaded!);
    return true;
  }

  private show(node: Container): void {
    if (this.container.children.length === 1 && this.container.children[0] === node) return;
    this.container.removeChildren();
    this.container.addChild(node);
  }

  destroy(): void {
    this.container.removeChildren();
    // The clip owns the picture's texture.
    this.picture?.destroy();
    this.blur?.destroy();
    this.plain?.destroy();
    this.shaded?.destroy();
    this.gradient?.destroy();
    this.container.destroy();
  }
}
