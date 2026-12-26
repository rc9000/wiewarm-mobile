import type { WaterKind } from './water-kind.util';

/** One character of the big number: where it starts, relative to the canvas, in CSS pixels. */
export interface ReflectedGlyph { char: string; x: number }
export interface Reflection {
  glyphs: ReflectedGlyph[];
  font: string;
  fontSize: number;
  /** True when the number itself is light (dark mode), so its reflection is light too. */
  light: boolean;
}

export interface WaterRenderer {
  /** Shows another number or water, warmth from 0 to 1. The reflection ripples unless this is the first call. */
  show(kind: WaterKind, warmth: number, reflection: Reflection): void;
  /** Redraws the same content after a size change, without a ripple. */
  resize(reflection: Reflection): void;
  destroy(): void;
}

const kindIndex: Record<WaterKind, number> = { river: 0, lake: 1, pool: 2 };
/** Part of the font size the reflection covers below the baseline: the digits plus a little room for the waves. */
const TEXTURE_HEIGHT = 0.8;
const RIPPLE_SECONDS = 1.3;
const FRAME_MS = 1000 / 30;

const vertexSource = `#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }`;

// Water seen at a shallow angle, printed: long fine streaks, broken highlights and grain.
const fragmentSource = `#version 300 es
precision highp float;
uniform vec2 uSize;      // canvas in device pixels
uniform float uRatio;    // device pixels per CSS pixel
uniform float uTime;
uniform float uRipple;   // 1 right after a change, 0 when calm
uniform float uFrom, uTo, uBlend;
uniform float uWarmth;    // 0 cold: dark and calm, 1 warm: bright and lively
uniform float uLight;     // 1 for a light number on a dark page
uniform float uTextHeight; // height of the number's texture relative to the canvas height
uniform sampler2D uText;
out vec4 outColor;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 17.17)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// A hard edge that stays smooth at any pixel density.
float edge(float level, float value) { float w = max(fwidth(value), 1e-4) * .75; return smoothstep(level - w, level + w, value); }
float waves(vec2 p, float t) {
  return noise(p + vec2(t, 0.0)) * .5
    + noise(mat2(.8, .6, -.6, .8) * p * 2.1 - vec2(t * .7, t * .3)) * .32
    + noise(mat2(.8, -.6, .6, .8) * p * 4.3 + vec2(t * .5, -t * .6)) * .18;
}
// Short bright dashes that gather in a few drifting patches.
float dashes(vec2 p, float t) {
  float dash = noise(p + vec2(t, 0.0)) * .6 + noise(p * vec2(2.7, 1.9) + vec2(t * 1.6, 5.0)) * .4;
  return dash * smoothstep(.36, .80, noise(p * vec2(.16, .13) + vec2(t * .15, 3.0)));
}
// Distance to the border between moving cells: the net of light on a pool floor.
float lightNet(vec2 p, float t) {
  vec2 cell = floor(p), f = fract(p);
  float first = 8.0, second = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y);
    vec2 h = hash2(cell + o);
    float d = length(o + .5 + .4 * sin(t + 6.283 * h) - f);
    if (d < first) { second = first; first = d; } else if (d < second) second = d;
  }
  return second - first;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 q = vec2((px.x - uSize.x * .5) / uSize.y, px.y / uSize.y); // q.y: 0 at the number, 1 at the bottom
  float far = 1.0 / (.42 + q.y);
  vec2 plane = vec2(q.x * far, far * 2.4) * 3.0;
  float t = uTime;
  // Open water is flatter than the pool floor, its streaks stay thin down to the bottom edge.
  float near = 1.0 / (.75 + q.y);
  vec2 open = vec2(q.x * near, near);
  // The grain belongs to the paper: it never moves.
  float grain = hash(floor(px / uRatio)) - .5;

  // The new water takes over in patches.
  float kind = uBlend >= 1.0 || noise(q * 7.0) < uBlend * 1.1 - .05 ? uTo : uFrom;

  vec3 color, ink;
  float glint = 0.0;
  if (kind < .5) {
    vec2 p = open + vec2(0.0, noise(open * vec2(1.6, 5.0) - vec2(t * .12, 0)) * .05);
    float w = waves(p * vec2(2.6, 17.0), -t * .5) * .62 + waves(p * vec2(8.0, 44.0), -t * .9) * .38 + grain * .17;
    color = mix(vec3(.03, .42, .43), vec3(.12, .60, .59), smoothstep(.34, .52, w));
    color = mix(color, vec3(.31, .75, .72), smoothstep(.54, .70, w));
    glint = smoothstep(.55, .59, dashes(p * vec2(9.0, 80.0), -t * 1.1) + grain * .14);
    color = mix(color, vec3(.94, .99, .97), glint);
    ink = vec3(.02, .07, .08);
  } else if (kind < 1.5) {
    vec2 p = open + vec2(0.0, noise(open * vec2(1.1, 4.0) + vec2(t * .05, 0)) * .07);
    float w = waves(p * vec2(1.7, 15.0), t * .16) * .7 + waves(p * vec2(5.0, 38.0), t * .3) * .3 + grain * .15;
    color = mix(vec3(.02, .19, .47), vec3(.05, .33, .70), smoothstep(.34, .54, w));
    color = mix(color, vec3(.20, .50, .84), smoothstep(.56, .74, w));
    glint = smoothstep(.60, .64, dashes(p * vec2(8.0, 80.0), t * .35) + grain * .14);
    color = mix(color, vec3(.86, .94, 1.0), glint);
    ink = vec3(.01, .04, .11);
  } else {
    vec2 bend = vec2(noise(plane * 1.3 + t * .3), noise(plane * 1.3 + 9.0 - t * .25)) - .5;
    vec2 floorPos = plane + bend * .55;
    color = mix(vec3(.05, .64, .77), vec3(.22, .78, .87), smoothstep(.32, .66, waves(plane * .7, t * .2) + grain * .2));
    vec2 tile = (plane + bend * .3) * .95;
    vec2 grid = abs(fract(tile) - .5);
    vec2 gw = fwidth(tile);
    float joints = max(smoothstep(.485 - gw.x, .485 + gw.x, grid.x), smoothstep(.485 - gw.y, .485 + gw.y, grid.y));
    color = mix(color, vec3(.02, .38, .50), joints * .8);
    float net = lightNet(floorPos * .8 + bend, t * .55);
    color = mix(color, vec3(.55, .92, .95), (1.0 - smoothstep(.02, .20, net + grain * .07)) * .85);
    glint = 1.0 - edge(.030, net + grain * .02);
    color = mix(color, vec3(.95, 1.0, 1.0), glint);
    ink = vec3(.0, .10, .15);
  }

  color *= mix(mix(.74, 1.08, uWarmth), 1.0, glint);

  // The number, mirrored at the waterline: sharp where it touches, sliced by the waves further down.
  float speed = kind < .5 ? .9 : .4;
  float strength = (kind < .5 ? .15 : kind < 1.5 ? .085 : .10) + uRipple * .22;
  strength *= mix(.7, 1.15, uWarmth);
  vec2 slice = vec2(q.x * 2.2, far * 18.0);
  float sway = noise(slice + vec2(t * speed, t * speed * .6 + uRipple * 5.0)) - .5
    + (noise(slice * vec2(1.7, 2.3) - vec2(0, t * speed)) - .5) * .6;
  float reach = smoothstep(.0, .5, q.y);
  vec2 at = vec2(q.x + sway * strength * (.12 + reach), q.y * 1.3 + sway * .05 * reach);
  vec2 uv = vec2(at.x * uSize.y / uSize.x + .5, at.y / uTextHeight);
  float number = uv.y < 1.0 && uv.x > 0.0 && uv.x < 1.0 ? textureLod(uText, uv, 0.0).a : 0.0;
  number = smoothstep(.35, .65, number);
  float gaps = edge(.18 + smoothstep(.08, .83, q.y) * .54 + uRipple * .12, noise(vec2(q.x * 5.0, far * 17.0) + vec2(t * speed * .5, -t * speed)));
  number *= mix(1.0, gaps, smoothstep(.03, .14, q.y));
  number *= 1.0 - .87 * smoothstep(.17, .94, q.y);
  ink = mix(ink, color * .25 + .72, uLight);
  outColor = vec4(mix(color, ink, number * (1.0 - glint * .8) * (.93 + grain * .12)), 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

/** Draws the water below the big number. Returns null without WebGL 2; the caller then keeps its flat colour. */
export function createWaterRenderer(canvas: HTMLCanvasElement, options: { still: boolean }): WaterRenderer | null {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  const program = gl?.createProgram();
  if (!gl || !program) return null;
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertex || !fragment) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.warn('Water shader failed', gl.getShaderInfoLog(fragment) || gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const [name, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ]) gl.texParameteri(gl.TEXTURE_2D, name, value);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    size: uniform('uSize'), time: uniform('uTime'), ripple: uniform('uRipple'), from: uniform('uFrom'),
    to: uniform('uTo'), blend: uniform('uBlend'), textHeight: uniform('uTextHeight'), light: uniform('uLight'),
    ratio: uniform('uRatio'), warmth: uniform('uWarmth'),
  };
  const ink = document.createElement('canvas');

  let from = 0;
  let to = 0;
  let fromWarmth = 0;
  let toWarmth = 0;
  let clock = 0;
  let shown = false;
  let changedAt = -Infinity;
  let frame = 0;
  let lastDraw = 0;
  let visible = true;

  function draw(now: number) {
    if (!gl) return;
    const age = (now - changedAt) / 1000;
    const calm = Math.min(1, Math.max(0, age / RIPPLE_SECONDS));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniforms.size, canvas.width, canvas.height);
    const blend = options.still ? 1 : Math.min(1, age / 0.5);
    const warmth = fromWarmth + (toWarmth - fromWarmth) * blend;
    gl.uniform1f(uniforms.warmth, warmth);
    // Warm water moves faster. Counted per frame, so a new speed never makes the waves jump.
    // Wrapped, so the noise keeps its precision on tabs that stay open for days.
    clock = (clock + Math.min(0.1, Math.max(0, now - lastDraw) / 1000) * (0.45 + 0.7 * warmth)) % 3600;
    lastDraw = now;
    gl.uniform1f(uniforms.time, options.still ? 4 : clock);
    gl.uniform1f(uniforms.ripple, options.still ? 0 : (1 - calm) ** 2);
    gl.uniform1f(uniforms.from, from);
    gl.uniform1f(uniforms.to, to);
    gl.uniform1f(uniforms.blend, blend);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (now - lastDraw < FRAME_MS - 2) return;
    draw(now);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    if (!shown) return;
    if (options.still) draw(performance.now());
    else if (visible) frame = requestAnimationFrame(tick);
  }

  function upload({ glyphs, font, fontSize, light }: Reflection) {
    if (!gl) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    ink.width = canvas.width;
    ink.height = Math.max(1, Math.round(fontSize * TEXTURE_HEIGHT * ratio));
    const context = ink.getContext('2d');
    if (!context) return;
    // Mirrored: the baseline sits on the top edge and the digits hang down from it.
    context.setTransform(ratio, 0, 0, -ratio, 0, 0);
    context.font = font;
    for (const { char, x } of glyphs) context.fillText(char, x, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ink);
    gl.uniform1f(uniforms.textHeight, ink.height / canvas.height);
    gl.uniform1f(uniforms.light, light ? 1 : 0);
    gl.uniform1f(uniforms.ratio, ratio);
  }

  // No work while the number is scrolled out of view; hidden tabs already pause requestAnimationFrame.
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); });
  observer.observe(canvas);

  return {
    show(kind, warmth, reflection) {
      upload(reflection);
      from = shown ? to : kindIndex[kind];
      to = kindIndex[kind];
      fromWarmth = shown ? toWarmth : warmth;
      toWarmth = warmth;
      if (shown) changedAt = performance.now();
      shown = true;
      refresh();
    },
    resize(reflection) {
      if (!shown) return;
      upload(reflection);
      // Setting the size clears the canvas; draw at once instead of flashing until the next frame.
      draw(performance.now());
    },
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    },
  };
}
