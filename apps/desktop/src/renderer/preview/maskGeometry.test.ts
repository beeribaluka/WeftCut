import { describe, expect, it } from 'vitest';
import { dragMask, maskHandles, maskOutline, shapeOfKind } from './maskGeometry';

const size = { w: 200, h: 100 };
const mask = { x: 0.5, y: 0.5, width: 0.5, height: 0.5, rotation: 0 };

describe('mask handles', () => {
  it('outlines the rectangle in source fractions', () => {
    expect(maskOutline('rectangle', mask, size)[0]).toEqual({ x: 0.25, y: 0.25 });
  });
  it('moves, resizes about the centre and rotates', () => {
    const moved = dragMask(mask, size, 'move', { x: 0.5, y: 0.5 }, { x: 0.6, y: 0.4 });
    expect(moved.x).toBeCloseTo(0.6);
    expect(moved.y).toBeCloseTo(0.4);
    const widened = dragMask(mask, size, 'width', { x: 0.75, y: 0.5 }, { x: 0.9, y: 0.5 });
    expect(widened.width).toBeCloseTo(0.8);
    expect(widened.height).toBe(0.5);
    expect(dragMask(mask, size, 'rotate', { x: 0.5, y: 0.1 }, { x: 0.9, y: 0.5 }).rotation).toBe(90);
  });
  it('reads the shape from the effect kind', () => {
    expect(shapeOfKind('mask_ellipse')).toBe('ellipse');
    expect(shapeOfKind('blur')).toBeNull();
  });
});

describe('the newer mask shapes', () => {
  it('fits a star and a heart inside the box their handles drag', () => {
    for (const shape of ['star', 'heart'] as const) {
      const points = maskOutline(shape, mask, size);
      for (const p of points) {
        expect(p.x).toBeGreaterThanOrEqual(0.249); expect(p.x).toBeLessThanOrEqual(0.751);
        expect(p.y).toBeGreaterThanOrEqual(0.249); expect(p.y).toBeLessThanOrEqual(0.751);
      }
    }
  });
  it('gives a band a height and no width', () => {
    expect(maskHandles('band', mask, size).map((h) => h.handle)).toEqual(['move', 'rotate', 'height']);
    expect(maskOutline('band', mask, size).map((p) => p.y)).toEqual([0.25, 0.25, 0.75, 0.75]);
  });
});
