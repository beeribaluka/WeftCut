import { describe, expect, it } from "vitest";
import { VISUAL_EFFECT_PARAMS } from "../../../../shared/effects/params";
import { curveAt } from "../../../properties/CurvesEditor";
import { PICTURE_TOOLS, toolGlsl, toolWgsl, toWgsl } from "./pictureTools";

describe("picture tools", () => {
  it("hold exactly the parameters the catalog declares, in one place each", () => {
    for (const [kind, tool] of Object.entries(PICTURE_TOOLS)) expect(Object.keys(VISUAL_EFFECT_PARAMS[kind]!), kind).toEqual([...tool.params]);
  });

  it("read every parameter they declare, and leave no name unresolved", () => {
    for (const [kind, tool] of Object.entries(PICTURE_TOOLS)) {
      for (const name of tool.params) expect(tool.body, `${kind}.${name}`).toMatch(new RegExp(`\\bP_${name}\\b`));
      for (const source of [toolGlsl(tool), toolWgsl(tool)]) expect(source, kind).not.toMatch(/\bP_/);
    }
  });

  it("turn into WGSL without a GLSL type left behind", () => {
    expect(toWgsl("float f(float a, vec3 b) { vec3 q = vec3(a) + b; return q.x; }"))
      .toBe("fn f(a: f32, b: vec3<f32>) -> f32 { var q: vec3<f32> = vec3<f32>(a) + b; return q.x; }");
    for (const tool of Object.values(PICTURE_TOOLS)) expect(toolWgsl(tool)).not.toMatch(/\bfloat\b|\bvec[23] \w/);
  });
});

describe("a five-point curve", () => {
  const straight = [0, 0.25, 0.5, 0.75, 1];
  it("is the straight line at rest", () => {
    for (const x of [0, 0.1, 0.25, 0.6, 0.99, 1]) expect(curveAt(x, straight)).toBeCloseTo(x, 10);
  });
  it("passes through its points", () => {
    const bent = [0.05, 0.15, 0.55, 0.9, 0.95];
    bent.forEach((y, i) => expect(curveAt(i / 4, bent)).toBeCloseTo(y, 10));
  });
});
