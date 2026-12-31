// The picture tools of the Adjust tab as one family of shaders. A tool is a
// short body over `c`, the straight display-referred colour in 0..1, written
// once in the part of GLSL that also reads as WGSL and turned into both here,
// so the two backends cannot drift apart.
//
// Names a body may use:
//   c        the colour, read and assigned
//   P_name   a parameter, as the inspector holds it (amounts are ±100)
//   place    where this pixel is in the source picture, 0..1 both ways
//   shape    the source picture's width over its height
//   seconds  time inside the clip
//   nearby(x, y)  the colour x, y source heights away
//   luma(v), toHsl(v), toRgb(v), noise(p)

import { CURVE_CHANNELS, CURVE_POINTS, HSL_HUES as HUES, WHEELS } from "../../../../shared/effects/grading";

export interface PictureTool {
  /** In the order the uniform holds them. */
  params: readonly string[];
  body: string;
}

/** Where each named hue sits on the wheel, in turns. Skin lives in orange, so
 *  red, orange and yellow stand closer together than the rest. */
const HUE_AT = [0, 0.083, 0.167, 0.333, 0.5, 0.639, 0.75, 0.861] as const;

const amount = (body: string): PictureTool => ({ params: ["amount"], body: `float a = P_amount * 0.01;\n${body}` });

/** One named hue: how much of this pixel is that hue, with its neighbours
 *  sharing what lies between them. */
const hslRow = (name: string, i: number): string => {
  const at = HUE_AT[i]!;
  const before = at - (i === 0 ? HUE_AT[7]! - 1 : HUE_AT[i - 1]!);
  const after = (i === 7 ? 1 : HUE_AT[i + 1]!) - at;
  return `d = h.x - ${at.toFixed(3)};
if (d > 0.5) { d = d - 1.0; }
if (d < -0.5) { d = d + 1.0; }
w = clamp(1.0 + d / ${before.toFixed(3)}, 0.0, 1.0);
if (d > 0.0) { w = clamp(1.0 - d / ${after.toFixed(3)}, 0.0, 1.0); }
turn = turn + w * P_${name}_hue;
rich = rich + w * P_${name}_saturation;
bright = bright + w * P_${name}_lightness;`;
};

/** Reads one five-point curve at `x`: smooth through every point, straight
 *  when the points are. */
const curveAt = (channel: string, x: string): string =>
  `curve(${x}, P_${channel}_0, P_${channel}_1, P_${channel}_2, P_${channel}_3, P_${channel}_4)`;

const wheelTint = (wheel: string): string =>
  `vec3(P_${wheel}_x, P_${wheel}_x * -0.5 + P_${wheel}_y * 0.866, P_${wheel}_x * -0.5 - P_${wheel}_y * 0.866)`;

export const PICTURE_TOOLS = {
  // Two stops each way, in light rather than in code values.
  exposure: amount(`c = pow(clamp(pow(c, vec3(2.2)) * exp2(a * 2.0), vec3(0.0), vec3(1.0)), vec3(1.0 / 2.2));`),
  shadows: amount(`float y = luma(c);
float k = a * 0.9;
if (a > 0.0) { k = a * 2.2; }
float dark = 1.0 - y;
c = c * (1.0 + k * dark * dark * dark);`),
  whites: amount(`c = c * (1.0 + a * 0.35 * smoothstep(0.35, 1.0, luma(c)));`),
  blacks: amount(`float dark = 1.0 - luma(c);
c = c + vec3(a * 0.22 * dark * dark * dark * dark);`),
  vibrance: amount(`float high = max(c.r, max(c.g, c.b));
float low = min(c.r, min(c.g, c.b));
c = mix(vec3(luma(c)), c, 1.0 + a * (1.0 - (high - low)));`),
  // The middle tones against the mean of what surrounds them.
  clarity: amount(`vec3 around = nearby(0.012, 0.0) + nearby(-0.012, 0.0) + nearby(0.0, 0.012) + nearby(0.0, -0.012);
around = around + nearby(0.017, 0.017) + nearby(-0.017, 0.017) + nearby(0.017, -0.017) + nearby(-0.017, -0.017);
around = around + nearby(0.03, 0.0) + nearby(-0.03, 0.0) + nearby(0.0, 0.03) + nearby(0.0, -0.03);
float y = luma(c);
float middle = 4.0 * y * (1.0 - y);
c = c + vec3(a * 0.9 * middle * (y - luma(around / 12.0)));`),
  fade: amount(`c = mix(c, mix(vec3(luma(c)), c, 0.82) * 0.8 + vec3(0.13), a);`),
  vignette: {
    params: ["amount", "size", "feather"],
    body: `vec2 q = (place - vec2(0.5)) * 2.0;
float far = length(q) * 0.7071;
float edge = P_size * 0.01;
float soft = max(P_feather * 0.01, 0.01);
float w = smoothstep(edge - soft * 0.5, edge + soft * 0.5, far);
if (P_amount > 0.0) { c = c * (1.0 - w * P_amount * 0.01); }
else { c = c + (vec3(1.0) - c) * (w * P_amount * -0.01); }`,
  },
  // From edge to edge of the clip at the asked angle.
  gradient_fill: {
    params: ["red", "green", "blue", "red2", "green2", "blue2", "angle"],
    body: `float turn = P_angle * 0.017453292;
vec2 way = vec2(cos(turn), sin(turn));
vec2 q = vec2((place.x - 0.5) * shape, place.y - 0.5);
float reach = abs(way.x) * shape + abs(way.y);
float along = clamp((q.x * way.x + q.y * way.y) / reach + 0.5, 0.0, 1.0);
c = mix(vec3(P_red, P_green, P_blue), vec3(P_red2, P_green2, P_blue2), along);`,
  },
  // New grain every 24th of a second, the same on every play and export.
  grain: {
    params: ["amount", "size"],
    body: `float cell = 1.0 + P_size * 0.04;
vec2 at = floor(vec2(place.x * shape, place.y) * 1080.0 / cell);
float g = noise(at + vec2(floor(seconds * 24.0) * 17.0, floor(seconds * 24.0) * 31.0)) - 0.5;
float y = luma(c);
c = c + vec3(g * P_amount * 0.0035 * (0.35 + 2.6 * y * (1.0 - y)));`,
  },
  hsl: {
    params: HUES.flatMap((hue) => [`${hue}_hue`, `${hue}_saturation`, `${hue}_lightness`]),
    body: `vec3 h = toHsl(c);
float d = 0.0;
float w = 0.0;
float turn = 0.0;
float rich = 0.0;
float bright = 0.0;
${HUES.map(hslRow).join("\n")}
float has = clamp(h.y * 4.0, 0.0, 1.0);
h.x = fract(h.x + turn * 0.01 * 0.0833 + 1.0);
h.y = clamp(h.y * (1.0 + rich * 0.01), 0.0, 1.0);
c = toRgb(h);
c = c * (1.0 + bright * 0.01 * 0.6 * has);`,
  },
  curves: {
    params: CURVE_CHANNELS.flatMap((channel) => CURVE_POINTS.map((i) => `${channel}_${i}`)),
    body: `c = vec3(${curveAt("red", "c.r")}, ${curveAt("green", "c.g")}, ${curveAt("blue", "c.b")});
c = clamp(c, vec3(0.0), vec3(1.0));
c = vec3(${curveAt("all", "c.r")}, ${curveAt("all", "c.g")}, ${curveAt("all", "c.b")});`,
  },
  // Each wheel pushes its own part of the range: a tint by direction, and a
  // level. The parts overlap, so no edge shows between them.
  color_wheels: {
    params: WHEELS.flatMap((wheel) => [`${wheel}_x`, `${wheel}_y`, `${wheel}_level`]),
    body: `float y = luma(c);
float dark = (1.0 - y) * (1.0 - y);
float light = y * y;
float middle = 1.0 - dark - light;
c = c + (${wheelTint("shadows")} * 0.35 + vec3(P_shadows_level * 0.003)) * dark;
c = c + (${wheelTint("midtones")} * 0.5 + vec3(P_midtones_level * 0.005)) * middle;
c = c + (${wheelTint("bright")} * 0.35 + vec3(P_bright_level * 0.003)) * light;`,
  },
} as const satisfies Record<string, PictureTool>;

export type PictureToolKind = keyof typeof PICTURE_TOOLS;

/** The uniforms the parameters fill, four to each. Separate ones and not an
 *  array: pixi leaves an array of vec4 at zero. */
export const slotNames = (tool: PictureTool): string[] =>
  Array.from({ length: toolSlots(tool) }, (_, i) => `uP${i}`);

/** vec4 slots the parameters fill. */
export const toolSlots = (tool: PictureTool): number => Math.ceil(tool.params.length / 4);

const HELPERS = `
float luma(vec3 v) { return dot(v, vec3(0.2126, 0.7152, 0.0722)); }
float noise(vec2 p) {
  vec3 q = fract(vec3(p.x, p.y, p.x) * 0.1031);
  q = q + vec3(dot(q, vec3(q.y, q.z, q.x) + vec3(33.33)));
  return fract((q.x + q.y) * q.z);
}
vec3 toHsl(vec3 v) {
  float high = max(v.r, max(v.g, v.b));
  float low = min(v.r, min(v.g, v.b));
  float span = high - low;
  float l = (high + low) * 0.5;
  if (span < 0.00001) { return vec3(0.0, 0.0, l); }
  float s = span / max(1.0 - abs(2.0 * l - 1.0), 0.00001);
  float h = (v.r - v.g) / span + 4.0;
  if (high == v.r) { h = (v.g - v.b) / span + 6.0; }
  else if (high == v.g) { h = (v.b - v.r) / span + 2.0; }
  return vec3(fract(h / 6.0), clamp(s, 0.0, 1.0), l);
}
vec3 toRgb(vec3 v) {
  vec3 k = clamp(abs(fract(vec3(v.x) + vec3(0.0, 0.66666667, 0.33333333)) * 6.0 - vec3(3.0)) - vec3(1.0), vec3(0.0), vec3(1.0));
  return vec3(v.z) + (k - vec3(0.5)) * (v.y * (1.0 - abs(2.0 * v.z - 1.0)));
}
float curve(float x, float a0, float a1, float a2, float a3, float a4) {
  float at = clamp(x, 0.0, 1.0) * 4.0;
  float p0 = 2.0 * a0 - a1;
  float p1 = a0;
  float p2 = a1;
  float p3 = a2;
  float t = at;
  if (at >= 3.0) { p0 = a2; p1 = a3; p2 = a4; p3 = 2.0 * a4 - a3; t = at - 3.0; }
  else if (at >= 2.0) { p0 = a1; p1 = a2; p2 = a3; p3 = a4; t = at - 2.0; }
  else if (at >= 1.0) { p0 = a0; p1 = a1; p2 = a2; p3 = a3; t = at - 1.0; }
  return p1 + 0.5 * t * (p2 - p0 + t * (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3 + t * (3.0 * (p1 - p2) + p3 - p0)));
}`;

const LANES = ["x", "y", "z", "w"];
const withParams = (tool: PictureTool, from: string): string =>
  tool.body.replace(/\bP_(\w+)/g, (_, name: string) => {
    const i = tool.params.indexOf(name);
    if (i < 0) throw new Error(`picture tool body names an unknown parameter: ${name}`);
    return `${from}${Math.floor(i / 4)}.${LANES[i % 4]!}`;
  });

const WGSL_TYPE: Record<string, string> = { float: "f32", vec2: "vec2<f32>", vec3: "vec3<f32>" };

/** GLSL of the shared subset as WGSL: declarations, signatures, constructors. */
export function toWgsl(glsl: string): string {
  return glsl
    .replace(/\b(float|vec2|vec3) (\w+)\(([^)]*)\) \{/g, (_, type: string, name: string, args: string) =>
      `fn ${name}(${args.split(",").map((arg) => { const [t, n] = arg.trim().split(" "); return `${n}: ${WGSL_TYPE[t!]}`; }).join(", ")}) -> ${WGSL_TYPE[type]} {`)
    .replace(/\b(float|vec2|vec3) (\w+) =/g, (_, type: string, name: string) => `var ${name}: ${WGSL_TYPE[type]} =`)
    .replace(/\b(vec[234])\(/g, "$1<f32>(");
}

export function toolGlsl(tool: PictureTool): string {
  return `#version 300 es
precision highp float;
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform vec4 uInputClamp;
uniform mat3 uPlace;
uniform vec4 uScene;
${slotNames(tool).map((name) => `uniform vec4 ${name};`).join("\n")}
vec2 gUv;
vec2 gStepX;
vec2 gStepY;
${HELPERS}
vec3 nearby(float x, float y) {
  vec4 s = textureLod(uTexture, clamp(gUv + gStepX * x + gStepY * y, uInputClamp.xy, uInputClamp.zw), 0.0);
  if (s.a < 0.0001) { return vec3(0.0); }
  return clamp(s.rgb / s.a, vec3(0.0), vec3(1.0));
}
void main() {
  vec4 src = textureLod(uTexture, vTextureCoord, 0.0);
  if (src.a < 0.0001) { finalColor = src; return; }
  gUv = vTextureCoord;
  vec2 place = (uPlace * vec3(vTextureCoord, 1.0)).xy;
  mat2 back = inverse(mat2(uPlace[0].xy, uPlace[1].xy));
  gStepX = back * vec2(1.0 / uScene.x, 0.0);
  gStepY = back * vec2(0.0, 1.0);
  float shape = uScene.x;
  float seconds = uScene.y;
  vec3 c = clamp(src.rgb / src.a, vec3(0.0), vec3(1.0));
${withParams(tool, "uP")}
  finalColor = vec4(clamp(c, vec3(0.0), vec3(1.0)) * src.a, src.a);
}
`;
}

export function toolWgsl(tool: PictureTool): string {
  return `
struct GlobalFilterUniforms {
  uInputSize: vec4<f32>, uInputPixel: vec4<f32>, uInputClamp: vec4<f32>,
  uOutputFrame: vec4<f32>, uGlobalFrame: vec4<f32>, uOutputTexture: vec4<f32>,
};
struct ToolUniforms { uPlace: mat3x3<f32>, uScene: vec4<f32>, ${slotNames(tool).map((name) => `${name}: vec4<f32>`).join(", ")} };
@group(0) @binding(0) var<uniform> gfu: GlobalFilterUniforms;
@group(0) @binding(1) var uTexture: texture_2d<f32>;
@group(0) @binding(2) var uSampler: sampler;
@group(1) @binding(0) var<uniform> tool: ToolUniforms;
var<private> gUv: vec2<f32>;
var<private> gStepX: vec2<f32>;
var<private> gStepY: vec2<f32>;
struct VSOutput { @builtin(position) position: vec4<f32>, @location(0) uv: vec2<f32> };
@vertex fn mainVertex(@location(0) aPosition: vec2<f32>) -> VSOutput {
  var p = aPosition * gfu.uOutputFrame.zw + gfu.uOutputFrame.xy;
  p.x = p.x * (2.0 / gfu.uOutputTexture.x) - 1.0;
  p.y = p.y * (2.0 * gfu.uOutputTexture.z / gfu.uOutputTexture.y) - gfu.uOutputTexture.z;
  return VSOutput(vec4<f32>(p, 0.0, 1.0), aPosition * (gfu.uOutputFrame.zw * gfu.uInputSize.zw));
}
${toWgsl(HELPERS)}
fn nearby(x: f32, y: f32) -> vec3<f32> {
  let s = textureSampleLevel(uTexture, uSampler, clamp(gUv + gStepX * x + gStepY * y, gfu.uInputClamp.xy, gfu.uInputClamp.zw), 0.0);
  if (s.a < 0.0001) { return vec3<f32>(0.0); }
  return clamp(s.rgb / s.a, vec3<f32>(0.0), vec3<f32>(1.0));
}
@fragment fn mainFragment(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
  let src = textureSampleLevel(uTexture, uSampler, uv, 0.0);
  if (src.a < 0.0001) { return src; }
  gUv = uv;
  let place = (tool.uPlace * vec3<f32>(uv, 1.0)).xy;
  let u = tool.uPlace[0].xy;
  let v = tool.uPlace[1].xy;
  let det = u.x * v.y - v.x * u.y;
  gStepX = vec2<f32>(v.y, -u.y) / (det * tool.uScene.x);
  gStepY = vec2<f32>(-v.x, u.x) / det;
  let shape = tool.uScene.x;
  let seconds = tool.uScene.y;
  var c = clamp(src.rgb / src.a, vec3<f32>(0.0), vec3<f32>(1.0));
${toWgsl(withParams(tool, "tool.uP"))}
  return vec4<f32>(clamp(c, vec3<f32>(0.0), vec3<f32>(1.0)) * src.a, src.a);
}
`;
}
