// The 3D board: one camera, in plain JS, drives everything on screen.
// - The board top, its edges and the playing area are DOM layers placed with CSS matrix3d (a true perspective
//   projection), so the 64 square buttons stay real, accessible, natively hit-testable elements.
// - Pieces are pre-rendered sprites (tools/render-assets.mjs) placed at their squares' projected positions.
// - Taps are resolved by inverting the same camera, after first checking piece silhouettes front to back.
// Tunables live in look.js.
import { LOOK } from './look.js';
import { SIL } from './silhouettes.js';

export const [WX0, WX1, WY0, WY1] = LOOK.sprite.window;
export const WW = WX1 - WX0, WH = WY1 - WY0;
const RAIL = LOOK.board.rail, THICK = LOOK.board.thickness, HALF = 4 + RAIL;
const D2R = Math.PI / 180;

// Camera state. World: x right, y up, z away from the player (at spin 0). Square (vx, vy) in visual
// coordinates (vy = 0 is the far row) has its centre at (vx - 3.5, 0, 3.5 - vy).
export const cam = { view: '3d', W: 1, H: 1, e: 60 * D2R, D: 60, k: 1, cx: 0, cy: 0, spin: 0, s0: 40, zoom: 1, zx: 0, zy: 0 };
let C = [0, 0, 0], F = [0, 0, 0], U = [0, 0, 0];

function setAngles(e) {
  cam.e = e;
  C = [0, cam.D * Math.sin(e), -cam.D * Math.cos(e)];
  F = [0, -Math.sin(e), Math.cos(e)];
  U = [0, Math.cos(e), Math.sin(e)];
}
const rot = (p) => { const c = Math.cos(cam.spin), s = Math.sin(cam.spin); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// World point -> screen px (relative to the board element), and px per world unit at that depth.
export function proj(p) {
  const d = sub(rot(p), C), zc = dot(d, F), s = cam.k / zc;
  return { x: cam.cx + d[0] * s, y: cam.cy - dot(d, U) * s, s };
}
const baseOffset = () => (cam.view === 'flat' ? 0.26 : 0); // flat view: standing sprites sit low in their square
export const squarePoint = (vx, vy, h = 0) => proj([vx - 3.5, h, 3.5 - vy - baseOffset()]);

// Fit the camera to a W x H area: the near rank spans the width (less the margin); if the whole board
// (with the back-rank pieces standing above it) is too tall, shrink to fit the height. Centred vertically.
export function fit(W, H, view) {
  cam.view = view; cam.W = W; cam.H = H; cam.spin = 0;
  cam.D = LOOK.camera.distance;
  setAngles((view === 'flat' ? LOOK.flat.elevation : LOOK.camera.elevation) * D2R);
  const m = LOOK.camera.nearMargin;
  const zcNear = dot(sub([0, 0, -4], C), F);
  cam.cx = W / 2; cam.cy = 0;
  cam.k = (W - 2 * m) * zcNear / 8;
  const extent = () => {
    const far = proj([0, 0, HALF]), farPiece = squarePoint(0, 0), near = proj([0, -THICK, -HALF]);
    return { top: Math.min(far.y, farPiece.y - WY1 * farPiece.s * 0.92), bottom: near.y };
  };
  let { top, bottom } = extent();
  const pad = 6;
  if (bottom - top > H - 2 * pad) { cam.k *= (H - 2 * pad) / (bottom - top); ({ top, bottom } = extent()); }
  cam.cy = (H - (bottom - top)) / 2 - top;
  cam.s0 = cam.k / zcNear;
  return cam;
}

// Placement of an Lu x Lv px element (transform-origin 0 0) on the world rectangle O + U*u + V*v.
// The projection is split the way every engine composites reliably: the scene element carries a CSS
// perspective equal to the camera's focal length (perspective-origin = camera centre), and each layer gets a
// plain affine matrix3d into that space. (A single collapsed projective matrix is mathematically the same, but
// WebKit's Linux compositor ignores its x/y perspective terms.) `h` is the equivalent 3x3 screen homography.
export function layerMatrix(O, Uw, Vw, Lu, Lv) {
  const A = rot(Uw).map((x) => x / Lu), B = rot(Vw).map((x) => x / Lv), Cc = sub(rot(O), C);
  const xA = A[0], xB = B[0], xC = Cc[0];
  const yA = dot(A, U), yB = dot(B, U), yC = dot(Cc, U);
  const zA = dot(A, F), zB = dot(B, F), zC = dot(Cc, F);
  const { k, cx, cy } = cam, sg = k / cam.D;
  const h = [cx * zA + k * xA, cx * zB + k * xB, cx * zC + k * xC, cy * zA - k * yA, cy * zB - k * yB, cy * zC - k * yC, zA, zB, zC].map((x) => x / zC);
  // CSS space: x = cx + sg*xc, y = cy - sg*yc, z = k - sg*zc (towards the viewer); seen from k px away.
  const c0 = [sg * xA, -sg * yA, -sg * zA], c1 = [sg * xB, -sg * yB, -sg * zB];
  const n = [c0[1] * c1[2] - c0[2] * c1[1], c0[2] * c1[0] - c0[0] * c1[2], c0[0] * c1[1] - c0[1] * c1[0]], nl = Math.hypot(...n) || 1;
  const m = [...c0, 0, ...c1, 0, n[0] / nl, n[1] / nl, n[2] / nl, 0, cx + sg * xC, cy - sg * yC, k - sg * zC, 1];
  return { h, css: `matrix3d(${m.map((x) => +x.toFixed(6)).join(',')})` };
}
// The scene's perspective, matching layerMatrix.
export const scenePerspective = () => ({ perspective: cam.k + 'px', perspectiveOrigin: `${cam.cx}px ${cam.cy}px` });

// Board geometry (world rectangles). Sides: [origin, along, normal].
export const TOP = { O: [-HALF, 0, HALF], U: [2 * HALF, 0, 0], V: [0, 0, -2 * HALF] };
export const PLAY = { O: [-4, 0, 4], U: [8, 0, 0], V: [0, 0, -8] };
export const SIDES = [
  { O: [-HALF, 0, -HALF], U: [2 * HALF, 0, 0], n: [0, 0, -1] }, // near
  { O: [HALF, 0, -HALF], U: [0, 0, 2 * HALF], n: [1, 0, 0] }, // right
  { O: [HALF, 0, HALF], U: [-2 * HALF, 0, 0], n: [0, 0, 1] }, // far
  { O: [-HALF, 0, HALF], U: [0, 0, -2 * HALF], n: [-1, 0, 0] }, // left
];
export const sideVisible = (sd) => {
  const mid = [sd.O[0] + sd.U[0] / 2, -THICK / 2, sd.O[2] + sd.U[2] / 2];
  return dot(rot(sd.n), sub(C, rot(mid))) > 0.01;
};
export const sideLight = (sd) => 0.42 + 0.35 * Math.max(0, -rot(sd.n)[2]) - 0.12 * rot(sd.n)[0]; // lit from the front-left
export { THICK, HALF, RAIL };

let playInv = null;
export function setPlayMatrix(h) {
  // inverse of the 3x3 homography, for hit-testing taps on the board plane
  const [a, b, c, d, e, f, g, i, j] = h;
  const A = e * j - f * i, B = -(d * j - f * g), Cc = d * i - e * g;
  const det = a * A + b * B + c * Cc;
  playInv = [A / det, -(b * j - c * i) / det, (b * f - c * e) / det, B / det, (a * j - c * g) / det, -(a * f - c * d) / det, Cc / det, -(a * i - b * g) / det, (a * e - b * d) / det];
}
// Screen point (board-local px) -> the point on the board plane under it, in visual square units
// (fx, fy: 0..8 across the playing area), and the visual square index v (-1 off the playing area). Ignores pieces.
export function floorPoint(x, y) {
  if (!playInv) return null;
  const m = playInv, w = m[6] * x + m[7] * y + m[8];
  const u = (m[0] * x + m[1] * y + m[2]) / w, v = (m[3] * x + m[4] * y + m[5]) / w;
  const L = cam.s0 * 8, fx = u / L * 8, fy = v / L * 8;
  const vx = Math.floor(fx), vy = Math.floor(fy);
  return { fx, fy, v: vx < 0 || vx > 7 || vy < 0 || vy > 7 ? -1 : vy * 8 + vx };
}

// Where a sprite goes: transform for a piece standing (or lifted by h) on visual square (vx, vy).
// Sprites are WW x WH squares at s0 px per square, with transform-origin at the piece's base point.
export function spriteAt(vx, vy, h = 0, grow = 1) {
  const p = squarePoint(vx, vy, h), q = (p.s / cam.s0) * grow;
  return { x: p.x, y: p.y, s: p.s * grow, t: `translate(${(p.x + WX0 * cam.s0).toFixed(2)}px,${(p.y - WY1 * cam.s0).toFixed(2)}px) scale(${q.toFixed(4)})` };
}
export const spriteTransform = (x, y, s, extra = '') => `translate(${(x + WX0 * cam.s0).toFixed(2)}px,${(y - WY1 * cam.s0).toFixed(2)}px)${extra} scale(${(s / cam.s0).toFixed(4)})`;

// Is board-local point (x, y) on the visible body of a sprite drawn with its base at (bx, by), scale s?
export function onSilhouette(code, bx, by, s, x, y) {
  const mask = SIL[code];
  if (!mask) return false;
  const lx = (x - (bx + WX0 * s)) / (WW * s), ly = (y - (by - WY1 * s)) / (WH * s);
  if (lx < 0 || lx >= 1 || ly < 0 || ly >= 1) return false;
  return ((mask[Math.floor(ly * 32)] >>> Math.floor(lx * 32)) & 1) === 1;
}

// Where a player aims at a piece: the centre of its silhouette, as an offset from the base point in squares.
export const AIM = Object.fromEntries(Object.entries(SIL).map(([code, mask]) => {
  let sx = 0, sy = 0, n = 0;
  mask.forEach((row, y) => { for (let x = 0; x < 32; x++) if ((row >>> x) & 1) { sx += x + 0.5; sy += y + 0.5; n++; } });
  return [code, { dx: WX0 + (sx / n / 32) * WW, dy: WY1 - (sy / n / 32) * WH }];
}));

// Spin and elevation for camera moves (flip). Returns a restore function.
export function setSpin(a, elevDeg) {
  cam.spin = a;
  if (elevDeg) setAngles(elevDeg * D2R);
}
export function resetAngles() { cam.spin = 0; setAngles((cam.view === 'flat' ? LOOK.flat.elevation : LOOK.camera.elevation) * D2R); }
