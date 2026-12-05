// Renders NeutroChess's 3D assets offline (dev-only; the app ships only the resulting images).
//   node tools/render-assets.mjs [--only=pieces|boards|misc] [--preview]
// A small ray marcher (GLSL, WebGL2) runs in headless Chromium's software GPU. Pieces are modelled here as
// signed-distance solids: turned profiles for pawn/rook/bishop/queen/king, an extruded and pillowed profile
// for the knight (the original 2D knight's outline). They are lit by a camera-relative studio rig and seen
// from the board camera's elevation (src/look.js), so sprites and board agree. Board materials are
// procedural wood and stone. Everything is original to this project (MIT).
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { LOOK } from '../src/look.js';

const OUT = new URL('../src/assets/', import.meta.url).pathname;
const only = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
const preview = process.argv.includes('--preview');
mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------- piece geometry (units: one square = 1)
const deg = Math.PI / 180;
// A turned profile: [r, y] points from the base outward/up to the axis, with arcs. Closed along the axis.
let PTS = [];
function profile(build) {
  const pts = (PTS = []);
  const P = (r, y) => pts.push([r, y]);
  const arc = (cx, cy, rad, a0, a1, n = 10) => { for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * deg; P(cx + rad * Math.cos(a), cy + rad * Math.sin(a)); } };
  build(P, arc);
  return pts;
}
// The base every piece shares: a foot, a rounded plinth and a (brass) bead. `R` is the foot radius.
const base = (P, arc, R) => {
  P(0, 0); P(R - 0.02, 0); arc(R - 0.02, 0.02, 0.02, -90, 0, 4); P(R, 0.034);
  arc(R - 0.026, 0.044, 0.026, 0, 85, 4); P(R - 0.045, 0.072); // plinth top
  arc(R - 0.062, 0.088, 0.018, -70, 90, 6); // bead
  P(R - 0.08, 0.112);
};
const PROFILES = {
  p: profile((P, arc) => {
    base(P, arc, 0.31);
    P(0.2, 0.128); P(0.16, 0.17); P(0.132, 0.23); P(0.116, 0.29); P(0.11, 0.33);
    arc(0.148, 0.348, 0.03, -110, 75, 6); // collar
    P(0.1, 0.382); P(0.09, 0.392);
    arc(0, 0.49, 0.125, -52, 90, 12);
  }),
  r: profile((P, arc) => {
    base(P, arc, 0.34);
    P(0.235, 0.128); P(0.205, 0.2); P(0.19, 0.3); P(0.188, 0.45);
    arc(0.205, 0.475, 0.025, -90, 90, 6); // ring
    P(0.19, 0.5); P(0.235, 0.515); P(0.254, 0.545); P(0.258, 0.76); arc(0.24, 0.762, 0.018, 0, 90, 4);
    P(0.172, 0.78); P(0.16, 0.768); P(0.16, 0.7); P(0, 0.7);
  }),
  b: profile((P, arc) => {
    base(P, arc, 0.33);
    P(0.215, 0.128); P(0.162, 0.18); P(0.132, 0.26); P(0.113, 0.34); P(0.105, 0.405);
    arc(0.15, 0.425, 0.034, -110, 75, 6); // collar
    P(0.1, 0.462); P(0.098, 0.47);
    P(0.12, 0.495); P(0.148, 0.54); P(0.161, 0.6); P(0.156, 0.66); P(0.135, 0.72); P(0.1, 0.77); P(0.062, 0.808); P(0.034, 0.828);
    arc(0, 0.872, 0.044, -50, 90, 6);
  }),
  q: profile((P, arc) => {
    base(P, arc, 0.35);
    P(0.235, 0.128); P(0.18, 0.19); P(0.145, 0.29); P(0.126, 0.4); P(0.118, 0.51);
    arc(0.165, 0.535, 0.038, -110, 75, 6); // collar
    P(0.125, 0.578); P(0.13, 0.62); P(0.155, 0.69); P(0.19, 0.765); P(0.218, 0.83); P(0.226, 0.848);
    arc(0.21, 0.858, 0.018, -20, 120, 4); // crown rim
    P(0.168, 0.87); P(0.14, 0.9);
    arc(0, 0.86, 0.125, 18, 90, 6); // inner dome
  }),
  k: profile((P, arc) => {
    base(P, arc, 0.36);
    const k0 = PTS.length; // (the stem and crown are pressed down 4.5%, so the cross stays clear of the square behind)
    P(0.245, 0.128); P(0.19, 0.2); P(0.155, 0.31); P(0.135, 0.43); P(0.128, 0.545);
    arc(0.176, 0.57, 0.04, -110, 75, 6); // collar
    P(0.135, 0.615); P(0.148, 0.67); P(0.178, 0.75); P(0.202, 0.82); P(0.21, 0.842);
    arc(0.196, 0.854, 0.02, -30, 110, 4); // crown rim
    P(0.172, 0.872); arc(0, 0.83, 0.175, 22, 90, 8); // dome
    for (let i = k0; i < PTS.length; i++) PTS[i][1] = 0.112 + (PTS[i][1] - 0.112) * 0.955;
  }),
  n: profile((P, arc) => {
    base(P, arc, 0.34);
    P(0.245, 0.128); P(0.235, 0.17); P(0, 0.17);
  }),
};

// The original 2D knight outline (from the first release's SVG set), sampled to a polygon in piece units.
function knightPolygon() {
  const d = 'M34 80C33 71 38 64 45 58C40 58 34 60.5 28 61.5C23.5 62 19.5 59.5 18.5 55C17.5 51 19.5 48 23 45.5L39 27C41 23.5 44.5 20.5 48 19.5L49.5 10.5L57 18C68 20 77 31 78.5 47C80 61 77 72 73 80Z';
  const tok = d.match(/[MCLZ]|-?[\d.]+/g);
  const pts = []; let cur = [0, 0], i = 0, cmd = '';
  const num = () => +tok[i++];
  while (i < tok.length) {
    if (/[MCLZ]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'M') { cur = [num(), num()]; pts.push(cur); }
    else if (cmd === 'L') { const p = [num(), num()]; for (let k = 1; k <= 3; k++) pts.push([cur[0] + (p[0] - cur[0]) * k / 3, cur[1] + (p[1] - cur[1]) * k / 3]); cur = p; }
    else if (cmd === 'C') {
      const a = [num(), num()], b = [num(), num()], c = [num(), num()];
      for (let k = 1; k <= 8; k++) {
        const t = k / 8, u = 1 - t;
        pts.push([u * u * u * cur[0] + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t * t * t * c[0], u * u * u * cur[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * c[1]]);
      }
      cur = c;
    } else if (cmd === 'Z') break;
  }
  // 100-unit icon (y down, base line at 80) -> piece units (y up, base line inside the plinth).
  return pts.slice(0, -1).map(([x, y]) => [(x - 49) * 0.0102, (80 - y) * 0.0102 + 0.11]);
}

// ---------------------------------------------------------------- shaders
const VS = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const PIECE_FS = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes, uOff;          // full image size, tile offset (pixels)
uniform vec4 uFrame;              // screen-units window: x0, x1, y0, y1
uniform float uElev;              // camera elevation (radians)
uniform int uType;                // 0 p 1 n 2 b 3 r 4 q 5 k
uniform int uColor;               // 0 white 1 black
uniform int uMode;                // 0 piece, 1 shadow catcher
uniform int uFallen;              // king lying on its side
uniform vec2 uProf[72]; uniform int uProfN;
uniform vec2 uPoly[72]; uniform int uPolyN;
uniform vec3 uKey, uFill, uRim; uniform vec3 uStr; // light directions (towards light), strengths key/fill/rim
uniform float uSoft, uGloss;

float sdPoly(vec2 p, int which) {
  int n = which == 0 ? uProfN : uPolyN;
  vec2 v0 = which == 0 ? uProf[0] : uPoly[0];
  float d = dot(p - v0, p - v0), s = 1.0;
  for (int i = 0; i < 72; i++) {
    if (i >= n) break;
    int j = i == 0 ? n - 1 : i - 1;
    vec2 vi = which == 0 ? uProf[i] : uPoly[i], vj = which == 0 ? uProf[j] : uPoly[j];
    vec2 e = vj - vi, w = p - vi;
    vec2 b = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
    d = min(d, dot(b, b));
    bvec3 c = bvec3(p.y >= vi.y, p.y < vj.y, e.x * w.y > e.y * w.x);
    if (all(c) || all(not(c))) s = -s;
  }
  return s * sqrt(d);
}
float sdBox(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

// returns (distance, material: 0 body, 1 brass)
vec2 piece(vec3 p) {
  if (uFallen == 1) { // lying on its side, crown to the right, resting on the base rim and the crown
    p.y -= 0.35; p.xy = rot(1.74) * p.xy;
  }
  float r = length(p.xz);
  float d = sdPoly(vec2(r, p.y), 0) - 0.004;
  float m = 0.0;
  if (uType == 1) { // knight: pillowed extrusion of the outline, turned towards the viewer
    vec3 q = p; q.xz = rot(-0.42) * q.xz;
    float d2 = sdPoly(q.xy, 1);
    float half_ = 0.105 + 0.32 * clamp(-d2, 0.0, 0.16);
    float dk = max(d2, abs(q.z) - half_);
    dk = length(max(vec2(d2, abs(q.z) - half_) + 0.035, 0.0)) + min(max(d2, abs(q.z) - half_) + 0.035, 0.0) - 0.035;
    // eyes and nostril
    vec3 e = q - vec3(-0.087, 0.584, 0.0); e.z = abs(e.z) - (0.105 + 0.32 * 0.16);
    dk = max(dk, -(length(e * vec3(1.0, 0.85, 1.0)) - 0.04));
    vec3 nn = q - vec3(-0.255, 0.39, 0.0); nn.z = abs(nn.z) - 0.11;
    dk = max(dk, -(length(nn) - 0.022));
    // mane: a raised ridge along the back of the neck
    d = smin(d, dk, 0.05);
  }
  if (uType == 2) { // bishop's slit
    vec3 q = p - vec3(-0.02, 0.665, 0.0); q.xz = rot(0.55) * q.xz; q.xy = rot(-0.8) * q.xy;
    d = max(d, -sdBox(q - vec3(0.0, 0.0, -0.12), vec3(0.11, 0.016, 0.14), 0.006));
  }
  if (uType == 3) { // rook's battlements: six notches, one facing the viewer-left
    float a = atan(p.z, p.x) + 0.2618;
    float sec = 6.2832 / 6.0;
    a = mod(a + sec * 0.5, sec) - sec * 0.5;
    vec2 q = vec2(cos(a), sin(a)) * r;
    d = max(d, -sdBox(vec3(q.x - 0.23, p.y - 0.77, q.y), vec3(0.08, 0.075, 0.036), 0.01));
  }
  if (uType == 4) { // queen's coronet: eight balls on the rim, and a top ball
    float a = atan(p.z, p.x) + 0.1963;
    float sec = 6.2832 / 8.0;
    a = mod(a + sec * 0.5, sec) - sec * 0.5;
    vec2 q = vec2(cos(a), sin(a)) * r;
    float balls = length(vec3(q.x - 0.214, p.y - 0.888, q.y)) - 0.043;
    float top = length(p - vec3(0.0, 1.03, 0.0)) - 0.056;
    float stalk = length(p - vec3(0.0, 0.985, 0.0)) - 0.034;
    float br = min(min(balls, top), stalk);
    if (br < d) m = 1.0;
    d = min(d, br);
  }
  if (uType == 5) { // king's cross
    vec3 q = p - vec3(0.0, 1.025, 0.0); q.xz = rot(0.25) * q.xz;
    float c = min(sdBox(q, vec3(0.034, 0.1, 0.03), 0.014), sdBox(q - vec3(0.0, 0.025, 0.0), vec3(0.085, 0.032, 0.03), 0.014));
    c = smin(c, length(p - vec3(0.0, 0.94, 0.0)) - 0.045, 0.03);
    if (c < d) m = 1.0;
    d = smin(d, c, 0.012);
  }
  // a thin brass ring in the bead of every piece: the NeutroChess amber
  float rb = 0.34; if (uType == 0) rb = 0.31; if (uType == 2) rb = 0.33; if (uType == 4) rb = 0.35; if (uType == 5) rb = 0.36;
  float ring = length(vec2(r - (rb - 0.062), p.y - 0.088)) - 0.0185;
  if (ring < d + 0.0015) m = 1.0;
  return vec2(d, m);
}
float map(vec3 p) { return piece(p).x; }
float mapFloor(vec3 p) { return min(map(p), p.y); }
vec3 normal(vec3 p) {
  vec2 e = vec2(0.0012, 0.0);
  return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
}
float shadow(vec3 ro, vec3 rd) { // soft shadow (the piece only; the floor is flat)
  float res = 1.0, t = 0.01;
  for (int i = 0; i < 64; i++) {
    float h = map(ro + rd * t);
    res = min(res, h / (uSoft * t));
    t += clamp(h, 0.006, 0.08);
    if (res < -1.0 || t > 2.5) break;
  }
  res = max(res, -1.0);
  return 0.25 * (1.0 + res) * (1.0 + res) * (2.0 - res);
}
float ao(vec3 p, vec3 n) {
  float o = 0.0, s = 1.0;
  for (int i = 1; i <= 6; i++) { float h = 0.012 + 0.05 * float(i); o += (h - mapFloor(p + n * h)) * s; s *= 0.7; }
  return clamp(1.0 - 1.6 * o, 0.0, 1.0);
}
// The studio seen in reflections: a big softbox over the left shoulder, a strip light behind right, a warm dark room,
// and the board below.
vec3 env(vec3 d, float rough) {
  vec3 c = mix(vec3(0.010, 0.009, 0.008), vec3(0.028, 0.026, 0.024), smoothstep(-0.2, 0.8, d.y));
  float w = 0.06 + rough * 0.5;
  float kb = smoothstep(0.80 - w, 0.86, dot(d, uKey));
  c += vec3(1.0, 0.95, 0.86) * kb * 2.4;
  float rb = smoothstep(0.86 - w, 0.93, dot(d, uRim));
  c += vec3(0.85, 0.9, 1.0) * rb * 1.4;
  c = mix(c, vec3(0.06, 0.05, 0.04), smoothstep(0.05, -0.25, d.y)); // the board reflects warm and dim
  return c;
}
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

void main() {
  vec2 px = gl_FragCoord.xy + uOff;
  vec2 uv = px / uRes;
  float sx = mix(uFrame.x, uFrame.y, uv.x), sy = mix(uFrame.z, uFrame.w, uv.y);
  float ce = cos(uElev), se = sin(uElev);
  vec3 fwd = vec3(0.0, -se, ce), up = vec3(0.0, ce, se), right = vec3(1.0, 0.0, 0.0);
  vec3 ro = right * sx + up * sy - fwd * 6.0, rd = fwd;
  if (uMode == 1) { // shadow catcher: darkness on the floor
    float t = -ro.y / rd.y; vec3 fp = ro + rd * t;
    float sh = 1.0 - shadow(fp + vec3(0.0, 0.001, 0.0), uKey);
    float a = 1.0 - ao(fp, vec3(0.0, 1.0, 0.0));
    float dark = clamp(sh * 0.62 + a * 0.95, 0.0, 1.0);
    o = vec4(0.0, 0.0, 0.0, dark);
    return;
  }
  // bounding cylinder
  float t = 0.0; bool hit = false; vec2 res;
  for (int i = 0; i < 220; i++) {
    vec3 p = ro + rd * t;
    res = piece(p);
    if (res.x < 0.0006) { hit = true; break; }
    t += res.x * 0.9;
    if (t > 12.0) break;
  }
  if (!hit) { o = vec4(0.0); return; }
  vec3 p = ro + rd * t, n = normal(p), v = -rd;
  bool brass = res.y > 0.5;
  bool black = uColor == 1;
  vec3 alb = black ? vec3(0.032, 0.028, 0.026) : vec3(0.76, 0.67, 0.52);
  float rough = black ? 0.26 : 0.36;
  float spec0 = 0.04;
  if (brass) { alb = vec3(0.0); rough = 0.3; }
  vec3 brassF0 = vec3(0.95, 0.66, 0.26);
  float occ = ao(p, n);
  float shk = shadow(p + n * 0.004, uKey);
  // wrap diffuse: a hint of the light going through the lacquer
  float dk = clamp((dot(n, uKey) + 0.15) / 1.15, 0.0, 1.0) * shk;
  float df = clamp(dot(n, uFill), 0.0, 1.0);
  float dr = clamp(dot(n, uRim), 0.0, 1.0);
  vec3 col = alb * (vec3(1.0, 0.95, 0.88) * uStr.x * dk + vec3(0.75, 0.8, 0.9) * uStr.y * df + vec3(0.9, 0.92, 1.0) * uStr.z * 0.5 * dr);
  col += alb * (black ? vec3(0.28, 0.25, 0.22) : vec3(0.13, 0.12, 0.11)) * occ * (0.55 + 0.45 * n.y); // sky
  col += alb * vec3(0.12, 0.09, 0.06) * occ * clamp(-n.y, 0.0, 1.0); // bounce from the board
  // specular: GGX for key + rim, plus the reflected studio
  vec3 F0 = brass ? brassF0 : vec3(spec0);
  float a2 = rough * rough; a2 *= a2;
  vec3 spec = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    vec3 L = i == 0 ? uKey : uRim; float s = i == 0 ? uStr.x * shk : uStr.z * 0.9;
    vec3 h = normalize(L + v); float nh = max(dot(n, h), 0.0), nl = max(dot(n, L), 0.0);
    float D = a2 / (3.1416 * pow(nh * nh * (a2 - 1.0) + 1.0, 2.0));
    vec3 F = F0 + (1.0 - F0) * pow(1.0 - max(dot(h, v), 0.0), 5.0);
    spec += D * F * nl * s * 0.25;
  }
  float nv = max(dot(n, v), 0.0);
  vec3 Fr = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - nv, 5.0);
  vec3 refl = env(reflect(-v, n), rough) * Fr * occ;
  // clear lacquer coat over everything (not brass)
  if (!brass) {
    float Fc = 0.04 + 0.96 * pow(1.0 - nv, 5.0);
    refl += env(reflect(-v, n), 0.05) * Fc * uGloss * occ * 1.4;
    vec3 h = normalize(uKey + v);
    spec += pow(max(dot(n, h), 0.0), 220.0) * uGloss * 3.0 * shk;
  }
  col += spec + refl;
  // rim outline: keeps black pieces readable on dark squares
  col += (black ? vec3(0.10, 0.10, 0.10) : vec3(0.03)) * pow(1.0 - nv, 3.0) * occ * (0.4 + 0.6 * clamp(dot(n, uRim) + 0.4, 0.0, 1.0));
  col = aces(col * (black ? 1.0 : 0.6));
  o = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
}`;

// Board top: playing area + mitred frame, 180-degree symmetric (so a camera orbit lands on an identical image).
const BOARD_FS = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes, uOff;
uniform float uRail;
uniform int uTheme; // 0 sage, 1 walnut, 2 slate
uniform int uPart;  // 0 top, 1 edge strip, 2 table cloth
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
float pnoise(vec2 p, float per) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  vec2 i1 = mod(i + 1.0, per); i = mod(i, per);
  return mix(mix(h21(i), h21(vec2(i1.x, i.y)), f.x), mix(h21(vec2(i.x, i1.y)), h21(i1), f.x), f.y); }
// Wood with grain along x. q in squares. Colours are display (sRGB) values. Frequencies stay above ~3 px per
// noise cell at 1536 px so nothing aliases into stripes.
vec3 wood(vec2 q, float seed, vec3 early, vec3 late, float ringFreq, float pores) {
  vec2 s = q + seed * 7.13;
  float warp = fbm(vec2(s.x * 0.45, s.y * 1.4)) * 1.7 + fbm(vec2(s.x * 0.12, s.y * 0.5) + 3.0) * 1.2;
  float ring = fract(s.y * ringFreq + warp);
  float lw = smoothstep(0.0, 0.3, ring) * smoothstep(1.0, 0.5, ring);
  float fib = vnoise(vec2(s.x * 1.6, s.y * 52.0)) * 0.6 + vnoise(vec2(s.x * 3.1, s.y * 23.0)) * 0.4;
  vec3 c = mix(early, late, lw * 0.8);
  c *= 0.9 + 0.16 * fib;
  float pore = smoothstep(0.7, 0.86, vnoise(vec2(s.x * 12.0, s.y * 48.0))) * pores;
  c *= 1.0 - pore * 0.3;
  c *= 0.95 + 0.08 * fbm(s * 0.6);
  return c;
}
vec3 slate(vec2 q, float seed) {
  vec2 s = q + seed * 5.1;
  float n = fbm(s * 1.3), m = fbm(s * 5.0 + n), l = fbm(vec2(s.x * 0.6 + n, s.y * 9.0));
  vec3 c = mix(vec3(0.27, 0.33, 0.42), vec3(0.37, 0.44, 0.54), n);
  c *= 0.86 + 0.22 * m;
  c = mix(c, c * 1.18, smoothstep(0.55, 0.75, l) * 0.5);
  return c;
}
vec3 limestone(vec2 q, float seed) {
  vec2 s = q + seed * 3.7;
  float n = fbm(s * 0.9), m = fbm(s * 5.0);
  vec3 c = mix(vec3(0.80, 0.82, 0.84), vec3(0.88, 0.89, 0.90), n);
  float vein = abs(fbm(s * 1.4 + vec2(n * 2.0, 0.0)) - 0.5);
  c *= 1.0 - smoothstep(0.02, 0.0, vein) * 0.07;
  c *= 0.96 + 0.06 * m;
  return c;
}
vec3 squareMat(bool dark, vec2 q, float seed) {
  if (uTheme == 0) return dark ? wood(q, seed, vec3(0.33, 0.53, 0.33), vec3(0.25, 0.43, 0.26), 2.6, 0.3)
                               : wood(q, seed, vec3(0.90, 0.87, 0.76), vec3(0.82, 0.78, 0.65), 2.2, 0.15);
  if (uTheme == 1) return dark ? wood(q, seed, vec3(0.56, 0.36, 0.21), vec3(0.40, 0.24, 0.13), 2.6, 0.6)
                               : wood(q, seed, vec3(0.92, 0.82, 0.65), vec3(0.84, 0.72, 0.53), 2.0, 0.15);
  return dark ? slate(q, seed) : limestone(q, seed);
}
vec3 frameMat(vec2 q, float seed) {
  if (uTheme == 0) return wood(q, seed, vec3(0.46, 0.33, 0.20), vec3(0.33, 0.22, 0.12), 2.4, 0.8); // oak
  if (uTheme == 1) return wood(q, seed, vec3(0.30, 0.18, 0.10), vec3(0.19, 0.11, 0.06), 2.6, 0.6); // walnut
  return slate(q * 0.8, seed) * 0.55; // dark slate
}
vec3 srgb(vec3 c) { return clamp(c, 0.0, 1.0); } // colours are already display values
void main() {
  vec2 px = gl_FragCoord.xy + uOff;
  vec2 uv = vec2(px.x / uRes.x, 1.0 - px.y / uRes.y);
  if (uPart == 2) { // table cloth: dark warm felt, tileable
    vec2 q = uv * 64.0;
    float n = pnoise(q, 64.0) * 0.5 + pnoise(q * 2.0, 128.0) * 0.3 + pnoise(q * 4.0, 256.0) * 0.2;
    float c = 0.105 + 0.03 * n;
    o = vec4(srgb(vec3(c * 1.06, c, c * 0.92)), 1.0); return;
  }
  if (uPart == 3) { // Option A: a lacquered walnut panel for the honours board and the nameplates (grain along x)
    vec2 q = vec2(uv.x * 4.2, uv.y * 4.6);
    vec3 c = wood(q, 5.0, vec3(0.29, 0.18, 0.105), vec3(0.19, 0.11, 0.062), 2.7, 0.7) * 0.8;
    c *= mix(1.08, 0.86, uv.y); // a little lighter at the top, where the room light falls
    o = vec4(srgb(c), 1.0); return;
  }
  if (uPart == 1) { // the board's front edge: frame material, grain along the edge, a lit chamfer on top
    vec2 q = vec2(uv.x * 8.84, uv.y * 0.34);
    vec3 c = frameMat(q * vec2(1.0, 3.0), 11.0) * mix(0.82, 0.5, uv.y);
    c = mix(c, c * 1.9 + 0.06, smoothstep(0.16, 0.0, uv.y));
    o = vec4(srgb(c), 1.0); return;
  }
  float T = 8.0 + 2.0 * uRail;
  vec2 p = uv * T - uRail;           // playing area is [0,8]^2, y down (rank 8 at the top)
  // 180-degree symmetry: fold the lower half onto the upper half
  vec2 c4 = vec2(4.0);
  bool fold = p.y > 4.0 || (p.y == 4.0 && p.x > 4.0);
  vec2 f = fold ? 2.0 * c4 - p : p;
  vec3 col;
  if (p.x >= 0.0 && p.x < 8.0 && p.y >= 0.0 && p.y < 8.0) {
    vec2 cell = floor(p), loc = fract(p);
    bool dark = mod(cell.x + cell.y, 2.0) > 0.5;
    vec2 fc = floor(f), fl = fract(f);
    float k = fc.y * 8.0 + fc.x;
    float seed = h21(vec2(k, 3.0)) * 40.0;
    col = squareMat(dark, fl + vec2(h21(vec2(k, 9.0)) * 4.0, 0.0), seed);
    col *= 0.96 + 0.08 * h21(vec2(k, 5.0));
    // fine seams between squares
    vec2 e = min(loc, 1.0 - loc);
    float seam = 1.0 - smoothstep(0.0, 0.012, min(e.x, e.y));
    col *= 1.0 - seam * 0.28;
  } else {
    // frame: four mitred rails, top/bottom grain horizontal, sides vertical
    vec2 g = f;
    float dTop = -g.y, dLeft = -g.x, dRight = g.x - 8.0;
    bool side = (dLeft > dTop && dLeft >= dRight) || (dRight > dTop && dRight > dLeft);
    vec2 q = side ? vec2(g.y, g.x) : g;
    col = frameMat(q, side ? 21.0 : 31.0);
    float dist = max(max(-p.x, p.x - 8.0), max(-p.y, p.y - 8.0)); // distance out from the playing area
    // brass inlay line around the playing area
    float inl = smoothstep(0.05, 0.058, dist) * smoothstep(0.08, 0.072, dist);
    col = mix(col, vec3(0.74, 0.58, 0.32), inl * 0.85);
    // shadow line where the playing field meets the frame, and a rounded outer edge
    col *= 1.0 - smoothstep(0.03, 0.0, dist) * 0.35;
    float out_ = uRail - dist;
    col *= mix(1.0, 1.25, smoothstep(0.07, 0.015, out_)) * mix(1.0, 0.55, smoothstep(0.015, 0.0, out_));
    // mitre seams
    vec2 cc = vec2(min(abs(p.x), abs(p.x - 8.0)), min(abs(p.y), abs(p.y - 8.0)));
    bool corner = (p.x < 0.0 || p.x > 8.0) && (p.y < 0.0 || p.y > 8.0);
    if (corner) col *= 1.0 - (1.0 - smoothstep(0.0, 0.01, abs(cc.x - cc.y))) * 0.4;
  }
  o = vec4(srgb(col), 1.0);
}`;

// ---------------------------------------------------------------- page side
const PAGE = `<!doctype html><canvas id=c></canvas><canvas id=out></canvas><script>
const gl = document.getElementById('c').getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false });
function prog(fs) {
  const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); return sh; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, window.VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}
const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
const progs = {};
// Renders W x H with tiles, returns Float32 linear RGBA after box-downsampling by ss.
window.render = (which, W, H, ss, uniforms) => {
  const p = progs[which] || (progs[which] = prog(window[which]));
  gl.useProgram(p);
  const loc = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(p, n);
  for (const [k, v] of Object.entries(uniforms)) {
    const l = U(k); if (!l) continue;
    if (k.endsWith('N') || ['uType','uColor','uMode','uFallen','uTheme','uPart'].includes(k)) gl.uniform1i(l, v);
    else if (Array.isArray(v) && Array.isArray(v[0])) gl.uniform2fv(l, v.flat());
    else if (Array.isArray(v)) gl['uniform' + v.length + 'fv'](l, v);
    else gl.uniform1f(l, v);
  }
  const FW = W * ss, FH = H * ss, T = 128;
  const c = gl.canvas; c.width = T; c.height = T; gl.viewport(0, 0, T, T);
  gl.uniform2f(U('uRes'), FW, FH);
  const full = new Uint8Array(FW * FH * 4), tile = new Uint8Array(T * T * 4);
  for (let ty = 0; ty < FH; ty += T) for (let tx = 0; tx < FW; tx += T) {
    gl.uniform2f(U('uOff'), tx, ty);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.readPixels(0, 0, T, T, gl.RGBA, gl.UNSIGNED_BYTE, tile);
    for (let y = 0; y < T && ty + y < FH; y++) for (let x = 0; x < T && tx + x < FW; x++) {
      const si = (y * T + x) * 4, di = ((FH - 1 - (ty + y)) * FW + tx + x) * 4; // flip: GL is bottom-up
      full[di] = tile[si]; full[di+1] = tile[si+1]; full[di+2] = tile[si+2]; full[di+3] = tile[si+3];
    }
  }
  // downsample in linear light, premultiplied
  const outc = document.getElementById('out'); outc.width = W; outc.height = H;
  const ctx = outc.getContext('2d'); const img = ctx.createImageData(W, H);
  const lin = (v) => Math.pow(v / 255, 2.2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) {
      const k = ((y * ss + j) * FW + x * ss + i) * 4, al = full[k+3] / 255;
      r += lin(full[k]) * al; g += lin(full[k+1]) * al; b += lin(full[k+2]) * al; a += al;
    }
    const n = ss * ss, o = (y * W + x) * 4;
    a /= n;
    const un = (v) => a > 0 ? Math.round(255 * Math.pow(Math.min(1, v / n / a), 1 / 2.2)) : 0;
    img.data[o] = un(r); img.data[o+1] = un(g); img.data[o+2] = un(b); img.data[o+3] = Math.round(a * 255);
  }
  ctx.putImageData(img, 0, 0);
  const url = outc.toDataURL(uniforms.__type || 'image/webp', uniforms.__q || 0.9);
  if (!uniforms.__mask) return url;
  // 32x32 silhouette: bit x of row y is set when that cell is mostly opaque (for tap hit-testing).
  const mask = [];
  for (let my = 0; my < 32; my++) {
    let row = 0;
    for (let mx = 0; mx < 32; mx++) {
      let a = 0, n = 0;
      for (let y = Math.floor(my * H / 32); y < Math.floor((my + 1) * H / 32); y++) for (let x = Math.floor(mx * W / 32); x < Math.floor((mx + 1) * W / 32); x++) { a += img.data[(y * W + x) * 4 + 3]; n++; }
      if (a / n > 128) row |= 1 << mx;
    }
    mask.push(row >>> 0);
  }
  return { url, mask };
};
</script>`;

// ---------------------------------------------------------------- orchestration
const dir = (az, el) => { const a = az * deg, e = el * deg; return [-Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a)]; };
const L = LOOK.light;
const lights = { uKey: dir(L.key.azimuth, L.key.elevation), uFill: dir(L.fill.azimuth, L.fill.elevation), uRim: dir(L.rim.azimuth, L.rim.elevation), uStr: [L.key.strength, L.fill.strength, L.rim.strength], uSoft: L.softness, uGloss: LOOK.material.gloss };
const TYPES = ['p', 'n', 'b', 'r', 'q', 'k'];
// Sprite window in screen units (1 = one square at the sprite's depth): the base centre is at (0, 0).
const [WX0, WX1, WY0, WY1] = LOOK.sprite.window;
const SPRITE = { x0: WX0, x1: WX1, y0: WY0, y1: WY1, px: 256 };
const FALLEN = { x0: WX0, x1: WX0 + 2.0, y0: WY0, y1: WY1, px: [394, 256] };

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('console', (m) => console.log('[page]', m.text()));
await page.setContent(PAGE);
await page.evaluate(([vs, pfs, bfs]) => { window.VS = vs; window.PIECE_FS = pfs; window.BOARD_FS = bfs; }, [VS, PIECE_FS, BOARD_FS]);
const save = (name, dataUrl) => { const b = Buffer.from(dataUrl.split(',')[1], 'base64'); writeFileSync(OUT + name, b); console.log(name, (b.length / 1024).toFixed(1) + ' KB'); };
const elev = LOOK.sprite.elevation * deg, camElev = LOOK.camera.elevation * deg;
const ss = preview ? 2 : 4;

const masks = {};
if (!only || only === 'pieces') {
  const poly = knightPolygon();
  for (const t of (process.env.TYPES || TYPES.join('')).split('')) {
    const prof = PROFILES[t];
    if (prof.length > 72 || poly.length > 72) throw new Error(`profile too long: ${t} ${prof.length}`);
    const u = { ...lights, uElev: elev, uType: TYPES.indexOf(t), uProf: prof, uProfN: prof.length, uPoly: poly, uPolyN: poly.length, uFallen: 0 };
    const fr = [SPRITE.x0, SPRITE.x1, SPRITE.y0, SPRITE.y1];
    for (const c of ['w', 'b']) {
      const t0 = Date.now();
      const r = await page.evaluate(([W, H, s, uu]) => window.render('PIECE_FS', W, H, s, uu), [SPRITE.px, SPRITE.px, ss, { ...u, uFrame: fr, uColor: c === 'w' ? 0 : 1, uMode: 0, __q: 0.9, __mask: true }]);
      save(`${c}${t}.webp`, r.url);
      masks[c + t] = r.mask;
      console.log('  ', ((Date.now() - t0) / 1000).toFixed(1) + 's');
    }
    save(`sh-${t}.webp`, await page.evaluate(([W, H, s, uu]) => window.render('PIECE_FS', W, H, s, uu), [128, 128, 2, { ...u, uFrame: fr, uColor: 0, uMode: 1, uElev: camElev, __q: 0.85 }]));
    if (t === 'k') for (const c of ['w', 'b']) {
      save(`${c}k-fallen.webp`, await page.evaluate(([W, H, s, uu]) => window.render('PIECE_FS', W, H, s, uu), [FALLEN.px[0], FALLEN.px[1], ss, { ...u, uFrame: [FALLEN.x0, FALLEN.x1, FALLEN.y0, FALLEN.y1], uColor: c === 'w' ? 0 : 1, uMode: 0, uFallen: 1, __q: 0.9 }]));
      if (c === 'w') save(`sh-k-fallen.webp`, await page.evaluate(([W, H, s, uu]) => window.render('PIECE_FS', W, H, s, uu), [197, 128, 2, { ...u, uFrame: [FALLEN.x0, FALLEN.x1, FALLEN.y0, FALLEN.y1], uColor: 0, uMode: 1, uFallen: 1, uElev: camElev, __q: 0.85 }]));
    }
  }
}
if (Object.keys(masks).length === 12) {
  writeFileSync(new URL('../src/silhouettes.js', import.meta.url), `// Generated by tools/render-assets.mjs: 32x32 silhouette of each piece sprite (bit x of row y = opaque),
// over LOOK.sprite.window. Used to hit-test taps on a piece's visible body.
export const SIL = ${JSON.stringify(masks)};\n`);
  console.log('silhouettes.js written');
}
if (!only || only === 'boards') {
  const size = preview ? 768 : 1536;
  for (const [i, th] of ['sage', 'walnut', 'slate'].entries()) {
    const t0 = Date.now();
    save(`board-${th}.webp`, await page.evaluate(([W, s, uu]) => window.render('BOARD_FS', W, W, s, uu), [size, 1, { uRail: LOOK.board.rail, uTheme: i, uPart: 0, __q: 0.86 }]));
    save(`edge-${th}.webp`, await page.evaluate(([s, uu]) => window.render('BOARD_FS', 1024, 40, s, uu), [2, { uRail: LOOK.board.rail, uTheme: i, uPart: 1, __q: 0.85 }]));
    console.log('  ', ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
}
if (only === 'icon') { // dev-only: a large white knight for tools/make-icons.mjs (not shipped)
  const poly = knightPolygon(), prof = PROFILES.n;
  const r = await page.evaluate(([W, H, s, uu]) => window.render('PIECE_FS', W, H, s, uu), [640, 640, 3, { ...lights, uElev: elev, uType: 1, uProf: prof, uProfN: prof.length, uPoly: poly, uPolyN: poly.length, uFallen: 0, uFrame: [SPRITE.x0, SPRITE.x1, SPRITE.y0, SPRITE.y1], uColor: 0, uMode: 0, __type: 'image/png' }]);
  writeFileSync(new URL('./icon-knight.png', import.meta.url), Buffer.from(r.split(',')[1], 'base64'));
  console.log('tools/icon-knight.png written');
}
if (only === 'panel') { // Option A: the walnut panel (src/assets/panel-walnut.webp)
  save('panel-walnut.webp', await page.evaluate(([s, uu]) => window.render('BOARD_FS', 768, 512, s, uu), [2, { uTheme: 1, uPart: 3, __q: 0.82 }]));
}
if (!only || only === 'misc') {
  save('table.webp', await page.evaluate(([s, uu]) => window.render('BOARD_FS', 256, 256, s, uu), [1, { uTheme: 0, uPart: 2, __q: 0.8 }]));
}
await browser.close();
