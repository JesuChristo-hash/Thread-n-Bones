/** What the scenes of the act cutscenes share: a WebGL program, pictures, outlines, carved words, and small sums. */
import type { Outline } from '../title/titleRig';

export interface CutsceneScene {
  /** Draws the moment `t` seconds in */
  show: (t: number) => void;
  /** The window has another shape now */
  setHalfWidth: (half: number) => void;
  destroy: () => void;
}

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const smooth = (a: number, b: number, t: number) => {
  const x = part(t, a, b);
  return x * x * (3 - 2 * x);
};
/** The same number for the same `i`, always */
export const chance = (i: number) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Stage space: x to the right, y down, the middle at 0,0, 720 to the height */
export const SHADER_HEAD = `#version 300 es
precision highp float;
uniform vec2 res, half_; uniform float time;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
vec2 world(){return vec2(gl_FragCoord.x/res.x-.5,.5-gl_FragCoord.y/res.y)*2.*half_;}
const vec3 MIST=vec3(.60,.66,.72);
`;
export const SHADER_FULL = `#version 300 es
in vec2 a; void main(){gl_Position=vec4(a,0,1);}`;

export class Program {
  readonly p: WebGLProgram;
  private readonly known: Record<string, WebGLUniformLocation | null> = {};
  constructor(private readonly gl: WebGL2RenderingContext, vertex: string, fragment: string) {
    this.p = gl.createProgram()!;
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as Array<[number, string]>) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'cutscene shader');
      gl.attachShader(this.p, shader);
    }
    for (const name of ['a', 'pos']) gl.bindAttribLocation(this.p, 0, name);
    gl.bindAttribLocation(this.p, 1, 'inf');
    gl.linkProgram(this.p);
    if (!gl.getProgramParameter(this.p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(this.p) || 'cutscene shader');
  }
  at(name: string) {
    return (this.known[name] ??= this.gl.getUniformLocation(this.p, name));
  }
  set(values: Record<string, number | number[]>) {
    for (const name in values) {
      const v = values[name];
      const at = this.at(name);
      if (typeof v === 'number') this.gl.uniform1f(at, v);
      else if (v.length === 4) this.gl.uniform4f(at, v[0], v[1], v[2], v[3]);
      else this.gl.uniform2f(at, v[0], v[1]);
    }
  }
}

/** Throws where a scene would only crawl: no WebGL 2, or a graphics card drawn in software */
export function openStage(canvas: HTMLCanvasElement): WebGL2RenderingContext {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no WebGL 2');
  const card = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(card))) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw new Error('no graphics card');
  }
  return gl;
}

export const pictureOf = (gl: WebGL2RenderingContext) => {
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const sharper = gl.getExtension('EXT_texture_filter_anisotropic');
  return (image: TexImageSource) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    if (sharper) gl.texParameteri(gl.TEXTURE_2D, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };
};

export const loadImage = async (url: string) => {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
};

/** `fillRows`: between these columns every row is solid from edge to edge (light patches in bark are bark all the same) */
export const outlineOf = (image: HTMLImageElement, w: number, fillRows?: [number, number]): Outline => {
  const h = Math.round((image.height * w) / image.width);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(image, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  const a = new Uint8Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
  if (fillRows) {
    for (let y = 0; y < h; y++) {
      let lo = -1;
      let hi = -1;
      for (let i = fillRows[0]; i < fillRows[1]; i++) if (a[y * w + i] > 127) { if (lo < 0) lo = i; hi = i; }
      if (lo >= 0) a.fill(255, y * w + lo, y * w + hi + 1);
    }
  }
  return { w, h, a };
};

/** An act's name as a mask, white on black, 1400x232, in the game's own letters under the name index.css gives them */
export const drawTitle = (text: string) => {
  const c = document.createElement('canvas');
  c.width = 1400;
  c.height = 232;
  const x = c.getContext('2d')!;
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';
  let size = 128;
  const font = () => { x.font = `${size}px Cinzel, serif`; };
  font();
  size *= Math.min(1, 1180 / x.measureText(text).width);
  font();
  const m = x.measureText(text);
  x.fillText(text, c.width / 2, 120 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  return c;
};

// ---------- rain, as it falls on the map, the duels and the events of the same act ----------

export interface RainTier {
  count: number;
  /** Stage pixels a second, and how long and wide a streak is */
  speed: number;
  long: number;
  wide: number;
  alpha: number;
  /** Where it lands */
  floor: number;
}
/** How bright rain is at a place */
export type RainLight = (x: number, y: number) => number;

/** Streaks as triangles: x, y, how far across, how bright. `slant`: how far to the left it is blown for each step down. */
export function rainStreaks(t: number, tiers: RainTier[], half: number, slant: number, light: RainLight): Float32Array {
  const out: number[] = [];
  const top = -400;
  let i = 0;
  for (const r of tiers) {
    const drops = Math.round((r.count * half) / 640);
    const run = r.floor - top + r.long;
    for (let k = 0; k < drops; k++) {
      i += 1;
      const speed = r.speed * (0.85 + 0.3 * chance(i));
      const go = (t * speed) / run + chance(i + 400);
      const round = Math.floor(go);
      const y = top + (go - round) * run;
      const x0 = (chance(i * 3 + round * 7.31) * 2.5 - 1) * (half + 60);
      const x = x0 - slant * (y - top);
      if (Math.abs(x) > half + 40) continue;
      const a = Math.min(y, r.floor);
      const b = Math.max(top, y - r.long);
      if (a <= b) continue;
      const lit = r.alpha * light(x, a) * (0.7 + 0.6 * chance(i + 900));
      if (lit < 0.01) continue;
      const xa = x + slant * (y - a);
      const xb = x + slant * (y - b);
      const w = r.wide;
      out.push(xa - w, a, -1, lit, xa + w, a, 1, lit, xb - w, b, -1, 0, xb - w, b, -1, 0, xa + w, a, 1, lit, xb + w, b, 1, 0);
    }
  }
  return new Float32Array(out);
}
export const RAIN_SHADER = {
  v: `#version 300 es
in vec4 pos; uniform vec2 half_; out vec2 k; void main(){k=pos.zw;gl_Position=vec4(pos.x/half_.x,-pos.y/half_.y,0,1);}`,
  f: SHADER_HEAD + `in vec2 k; out vec4 o; void main(){float a=(1.-k.x*k.x)*k.y;o=vec4(vec3(.74,.85,.93)*a,a*.5);}`,
};
/** Rain on flat water: the slopes of many small rings. `cell` is how far apart they fall, `rate` how often. */
export const SHADER_POCKS = `
vec2 pocks(vec2 w,float cell,float rate){
  vec2 n=vec2(0.); for(int l=0;l<2;l++){ float s=float(l)*17.3; vec2 v=w+s*31.; vec2 id=floor(v/cell); float r=h21(id+s), go=time*rate+r, turn=floor(go), ph=go-turn;
    vec2 c=(id+.32+.36*vec2(h21(id+turn*1.7),h21(id.yx+turn*3.1+s)))*cell, q=v-c; float d=length(q)+.01, k=(d-ph*cell*.30)/(cell*.035+.6); n+=q/d*exp(-k*k)*(1.-ph)*(1.-ph)*step(.35,h21(id+turn)); }
  return n;
}`;
