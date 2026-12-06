// «Операция: Новый год» — вступление, 30 с. Стиль: Impasto · Palette Knife. Каждый кадр перерисовывается штрихами.
import { Impasto, Strokes, hex, shade, KNIFE, BRUSH, DAB, LINE } from './engine/impasto.js';
import { Ref, paintRef } from './engine/plate.js';
import { P, E as Eli, RR, lin, rad, clamp, lerp, ss, seg, eo, eio, back, hash } from './scenes/common.js';
import { buildRoom, buildSofa, RW, RH, FLOOR, CLOCK, TREE, WIN, SOFA_AT, SOFA_OX, SOFA_OY, SOFA_W, SOFA_H, MIRROR } from './scenes/room.js';
import { buildKsyusha, armStrokes, faceStrokes, FW, FH, OX, OY, NECK, SHOULDER, COL } from './scenes/ksyusha.js';
import { T, DUR } from './timeline.js';

const W = 1920, H = 1080, NEVER = 1e6;
const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const TR = (x, y) => [1, 0, 0, 1, x, y], SCxy = (sx, sy) => [sx, 0, 0, sy, 0, 0], RO = a => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0];
const about = (px, py, a) => mul(TR(px, py), mul(RO(a), TR(-px, -py)));
const app = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
const key = (t, ks) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 0; i < ks.length - 1; i++) { const [t0, v0, e] = ks[i], [t1, v1] = ks[i + 1]; if (t < t1) { const k = (e || eio)((t - t0) / (t1 - t0)); return Array.isArray(v0) ? v0.map((v, j) => lerp(v, v1[j], k)) : lerp(v0, v1, k); } } return ks[ks.length - 1][1]; };

let E, P_ = {}, dyn;
export async function setup(canvas) {
  E = new Impasto(canvas); dyn = new Strokes(8192);
  const up = (built, w, h, ox = 0, oy = 0) => ({ b: E.batch(built.strokes.data()), tex: E.texture(built.ref.ctx.canvas), w, h, ox, oy });
  P_.room = up(buildRoom(), RW, RH);
  P_.sofa = up(buildSofa(), SOFA_W, SOFA_H, SOFA_OX, SOFA_OY);
  const k = buildKsyusha();
  for (const n of ['body', 'scarf', 'head', 'hat']) P_[n] = up(k[n], FW, FH, OX, OY);
  P_.title = up(buildTitle(), 1700, 360);
  window.DUR = DUR;
  return frame;
}

function buildTitle() {
  const R = new Ref(1700, 360, 1);
  R.fill(c => { c.moveTo(20, 40); c.lineTo(1690, 20); c.lineTo(1680, 330); c.lineTo(10, 340); c.closePath(); }, lin(0, 0, 0, 360, [[0, '#2a1d4c'], [1, '#1c1438']]), { dir: -2, fallback: -2, group: 'band', maxR: 26, detail: 1.3 });
  R.text('Операция:', 850, 160, 'bold 118px "DejaVu Serif", serif', '#fff0c4', { dir: 'edge', fallback: 0, group: 'tA', maxR: 6, jit: .03, detail: .7 });
  R.text('Новый год', 850, 295, 'bold 128px "DejaVu Serif", serif', '#f6c850', { dir: 'edge', fallback: 0, group: 'tB', maxR: 6, jit: .03, detail: .7 });
  const st = paintRef(R, { R: [20, 10, 5, 2.6], T: 10, seed: 3 });
  return { strokes: st, ref: R };
}

// ---------------------------------------------------------------- plate
function plate(pl, o) {
  const M = o.M || [1, 0, 0, 1, 0, 0];
  const Mu = mul(M, TR(-pl.ox, -pl.oy));
  const inTrans = o.appear !== undefined && o.t < o.appear + (o.appDur ?? .5);
  const ua = o.appear === undefined ? 1 : seg(o.t, o.appear + (o.appDur ?? .5) * .55, o.appear + (o.appDur ?? .5));
  if (!o.noUnder && ua > 0) E.under(pl.tex, pl.w, pl.h, { ...o, M: Mu, alpha: (o.alpha ?? 1) * ua });
  E.draw(pl.b, { ...o, M, appear: inTrans ? o.appear : -1e6, appDur: .14 });
}
const flush = o => { if (dyn.n) E.drawNow(dyn.data(), o); dyn.clear(); };

// ---------------------------------------------------------------- world state
const FLK = t => (t > 15.4 && t < 15.82) ? (t > 15.55 && t < 15.65 ? .55 : 1) : 0;       // свет мигает и гаснет
const FROZEN = T.clockStop;                                                              // всё «замерло» в 23:59
const TFZ = t => Math.min(t, FROZEN);

// часы: минутная стрелка идёт к 23:59, секундная тикает до остановки
function clockHands(t) {
  const m = key(t, [[0, 52, x => x], [20, 58.6, x => x]]) , min = Math.min(m, 58.9 + (t > 20 ? .1 : 0));
  const sec = Math.floor(Math.min(t, FROZEN)) % 60;
  return { min: (min % 60) / 60 * Math.PI * 2 - Math.PI / 2, hr: (11 + min / 60) / 12 * Math.PI * 2 - Math.PI / 2, sec: sec / 60 * Math.PI * 2 - Math.PI / 2 };
}
function drawClock(t) {
  const [cx, cy] = CLOCK.c, h = clockHands(t), r = CLOCK.r;
  const ink = hex('#2a1610');
  const hand = (a, len, wid, c, sd) => dyn.push({ x: cx + Math.cos(a) * len / 2, y: cy + Math.sin(a) * len / 2, ang: a, len, wid, c, c2: c, seed: sd, type: KNIFE, hgt: 1, taper: .5 });
  hand(h.hr, r * .5, 11, ink, 401); hand(h.min, r * .78, 8, ink, 402);
  hand(h.sec, r * .82, 3, hex('#b02820'), 403);
  dyn.push({ x: cx, y: cy, ang: 0, len: 14, wid: 14, c: hex('#c89438'), seed: 404, type: DAB, hgt: 1.2 });
  // маятник качается и замирает
  const ph = Math.sin(Math.min(t, FROZEN) * Math.PI * 2 / 1.0) * .32 * (t < FROZEN ? 1 : 0);
  dyn.push({ x: cx + Math.sin(ph) * 90, y: cy + 205 - (1 - Math.cos(ph)) * 10, ang: 0, len: 62, wid: 62, c: hex('#e0b048'), c2: hex('#a87820'), seed: 405, type: DAB, hgt: 1.2 });
}

function drawSnow(t) {
  const { x0, y0, x1, y1 } = WIN, tt = TFZ(t);
  for (let i = 0; i < 56; i++) {
    const r1 = hash(i * 3.1), r2 = hash(i * 7.7), sp = 36 + r2 * 40, ph = (r1 * (y1 - y0 - 80) + tt * sp) % (y1 - y0 - 80);
    const x = x0 + 22 + r2 * (x1 - x0 - 44) + Math.sin(tt * 1.3 + i) * 7, y = y0 + 20 + ph;
    const s = 5 + r1 * 8;
    dyn.push({ x, y, ang: 0, len: s, wid: s, c: [.94, .97, 1], seed: i, type: DAB, alpha: .9, hgt: .8 });
  }
}

const LIGHTS = (() => { const L = [], tx = TREE.x; for (const [y, hw, sag, n] of [[560, 130, 34, 6], [700, 190, 42, 8], [880, 250, 50, 10]]) for (let i = 0; i < n; i++) { const u = (i + .5) / n; const x = lerp(tx - hw, tx + hw, u), yy = lerp(y, y - 14, u) + Math.sin(Math.PI * u) * sag * 1.0 + sag * .5; L.push([x, yy, i * 1.7 + y]); } return L; })();
function drawLights(t) {
  const on = 1 - FLK(t), tt = TFZ(t);
  for (const [x, y, ph] of LIGHTS) {
    const a = (.5 + .5 * Math.sin(tt * 3.2 + ph)) * .5 + .45;
    const col = [hex('#ffd060'), hex('#ff7a48'), hex('#9ad0ff')][Math.floor(ph) % 3];
    dyn.push({ x, y, ang: 0, len: 52, wid: 52, c: col, seed: ph, type: DAB, alpha: .22 * a * on, hgt: .1 });
    dyn.push({ x, y, ang: 0, len: 15, wid: 15, c: shade(col, 1.08), seed: ph + 1, type: DAB, alpha: a * on, hgt: .9 });
  }
}

// ---------------------------------------------------------------- Ксюша: поза
const loc = (X, Y, p) => [(X - p.x) / p.s * (p.flip ? -1 : 1), (Y - p.y) / p.s];
const HANG1 = [1255, 735], HANG2 = [1238, 850];
const REST = [118, -545], POCKET = [92, -565];
const ladderH = t => key(t, [[T.s4, 0, eo], [19.35, 0], [19.8, 70, eo], [20.1, 70], [20.55, 140, eo], [20.85, 140], [21.3, 215, eo]]);

function pose(t) {
  const p = { x: 1100, y: 1150, s: .66, flip: 0, rot: 0, bob: 0, hand: REST, held: null, headRot: 0, face: {}, hatPhase: 0 };
  // ---- положение
  if (t < T.s2) p.x = key(t, [[0, 1100], [3.0, 1100], [3.8, 1116]]);
  else if (t < T.s3) p.x = key(t, [[T.s2, 1116], [7.0, 1500], [12, 1500]]);
  else if (t < T.s4) { p.x = 1930; p.y = 1160; }
  else { p.x = 1170; p.y = 1150 - ladderH(t); }
  if (t >= T.boomAt + .2) p.flip = 1;
  // ходьба вприпрыжку (лёгкое покачивание и подскоки)
  const walking = (t > T.s2 && t < 7.1);
  if (walking) { p.rot = Math.sin(t * 13) * .045; p.bob = Math.abs(Math.sin(t * 13)) * 16; }
  const climbing = t > T.s4 && t < 21.4 && ((t % .45) < .2);
  if (climbing) p.bob = 6;
  // подскоки на ритм перед окном
  for (const th of [10.0, 11.0]) { const a = t - th; if (a > 0 && a < .5) p.bob += Math.sin(a / .5 * Math.PI) * 44; }
  if (t >= 7.9 && t < 12 && !walking) p.rot += Math.sin(t * 2.6) * .015;
  // ---- рука и предмет
  const h = (k) => loc(...k, p);
  if (t < T.s2) {
    p.hand = key(t, [[0, [170, -690]], [.7, loc(...HANG1, { ...p, x: 1100 })], [1.1, loc(...HANG1, { ...p, x: 1100 }), eio], [1.8, POCKET], [2.2, POCKET], [2.75, [235, -905], eo], [3.3, [240, -930]], [3.7, POCKET, eio], [4.0, POCKET], [4.6, loc(...HANG2, { ...p, x: 1116 }), eio], [4.9, loc(...HANG2, { ...p, x: 1116 })], [5.6, REST]]);
    p.held = t < .9 ? 'red' : (t >= 2.0 && t < 2.8) ? 'mandarin' : (t >= 3.9 && t < 4.65) ? 'blue' : null;
  } else if (t < T.s3) {
    const sill = loc(1545, 805, { ...p });
    p.hand = key(t, [[6.0, REST], [7.0, REST], [7.15, [60, -520], eio], [7.5, [60, -520]], [7.9, [40, -1060], eio], [8.3, [120, -820], eio], [8.45, [70, -790]], [9.0, [70, -790]], [9.4, [120, -560], eio], [12, [120, -560]]]);
  } else if (t < T.s4) {
    const EYE = [112, -852], MOUTH = [112, -820];
    p.hand = key(t, [[12.0, REST], [12.5, EYE, eio], [13.5, EYE], [13.9, [150, -800], eio], [14.2, MOUTH, eio], [15.1, MOUTH], [15.35, [215, -925], eo], [15.8, [200, -900]], [17.0, [150, -640], eio], [18.8, [130, -600]]]);
    p.held = (t > 12.1 && t < 13.7) ? 'wand' : (t > 13.9 && t < 15.15) ? 'lip' : null;
  } else {
    const star = loc(TREE.x, TREE.top - 8, p);
    p.hand = key(t, [[T.s4, [112, -610]], [20.9, [112, -610]], [21.45, star, eio], [21.9, star], [22.6, [125, -650], eio], [T.boomAt, [125, -650]], [T.boomAt + .25, [128, -840], eo], [T.boomAt + .5, [140, -880], eio], [30, [140, -880]]]);
    p.held = t < 21.7 ? 'star' : null;
  }
  // ---- голова/лицо
  const f = p.face;
  f.smile = .7;
  if (t < T.s2) { f.look = t > 2.7 && t < 3.3 ? [.4, -1] : [1, -.15]; f.smile = key(t, [[0, .5], [5, 1]]); p.headRot = Math.sin(t * 1.4) * .02 - (t > 2.7 && t < 3.3 ? .05 : 0); f.blink = (t > 1.4 && t < 1.5) || (t > 4.0 && t < 4.1) ? 1 : 0; }
  else if (t < T.s3) { f.look = [.6, -.1]; f.smile = 1; f.blink = (t > 9.0 && t < 9.1) ? 1 : 0; p.headRot = Math.sin(t * 2.4) * .045; if (t > 7.5 && t < 7.9) p.headRot = -.06; }
  else if (t < T.s4) {
    f.look = [1, -.1]; f.lash = ss(seg(t, 12.4, 13.6)); f.lip = ss(seg(t, 14.0, 14.9)); f.smile = t > 14.1 && t < 15.15 ? .15 : 1;
    f.blink = (t > 12.95 && t < 13.08) ? 1 : (t > 18.0 && t < 18.35) ? .95 : 0;
    p.headRot = key(t, [[12, .02], [14.5, .03], [15.5, -.07], [17.2, -.05], [18.8, .05]]);
  }
  else {
    f.look = t > 21.1 && t < 22.0 ? [1, -.6] : [1, -.1]; f.lash = 1; f.lip = 1; f.smile = 1; f.blink = (t > 22.15 && t < 22.28) ? 1 : 0;
    p.headRot = t < T.boomAt ? key(t, [[T.s4, 0], [21.3, -.08], [22.2, -.02], [23, .02]]) : 0;
    if (t >= T.boomAt) { const a = t - T.boomAt; f.wide = ss(seg(a, .25, .4)); f.open = ss(seg(a, .3, .45)); f.brow = f.wide; f.look = [1, .5]; f.smile = 0; p.headRot = -.05 * ss(seg(a, .25, .6)); }
  }
  f.lash = f.lash ?? (t > T.s3 ? 1 : 0); f.lip = f.lip ?? (t > T.s3 ? 1 : 0);
  return p;
}

// шапка: на подоконнике → в руке → на голове (хлоп вниз с «сквошем»)
const HATPIV = [35, -1000];
function hatMatrix(t, p, M, MH) {
  if (t < 7.1) return mul(TR(1545, 802), mul(SCxy(.5, .5), TR(-HATPIV[0], -HATPIV[1])));
  const headPiv = app(MH, HATPIV);
  if (t < 7.5) { const hw = app(M, p.hand); const s = lerp(.5, .66, ss(seg(t, 7.15, 7.5))); return mul(TR(hw[0] + 8, hw[1] - 30), mul(RO(-.25 * ss(seg(t, 7.15, 7.5))), mul(SCxy(s, s), TR(-HATPIV[0], -HATPIV[1])))); }
  if (t < 7.85) {
    const k = ss(seg(t, 7.5, 7.82)), hw = app(M, [40, -1060]);
    const piv = [lerp(hw[0], headPiv[0], k), lerp(hw[1], headPiv[1] - 30, k)];
    const sq = 1 - .16 * Math.sin(k * Math.PI) * (k > .6 ? 1 : 0);
    return mul(TR(piv[0], piv[1] + (k > .85 ? 0 : 0)), mul(RO(lerp(-.25, 0, k)), mul(SCxy(.66 * (2 - sq), .66 * sq), TR(-HATPIV[0], -HATPIV[1]))));
  }
  const bob = Math.sin(Math.max(0, t - 7.85) * 12) * Math.exp(-(t - 7.85) * 5) * 10;
  return mul(MH, TR(0, bob));
}

// ---------------------------------------------------------------- Ксюша: рисование
const sparkle = (out, cx, cy, t0, t, n = 16, R = 150, cols = ['#fff4c8', '#ffd870', '#ffffff', '#f6a8c8']) => {
  const a = t - t0; if (a < 0 || a > 1.0) return;
  for (let j = 0; j < n; j++) {
    const th = hash(j * 2.3 + t0) * Math.PI * 2, v = (.4 + hash(j * 5.1 + t0) * .6) * R;
    const k = Math.sqrt(a), s = 5 + hash(j) * 8;
    out.push({ x: cx + Math.cos(th) * v * k * 1.4, y: cy + Math.sin(th) * v * k * 1.4 + 70 * a * a, ang: th, len: s * 1.6, wid: s * .7, c: hex(cols[j % cols.length]), seed: j + t0 * 3, type: j % 3 ? DAB : KNIFE, alpha: 1 - a, hgt: 1.1 });
  }
};
function star(out, x, y, s = 1, glow = 0, rot = 0) {
  const c = hex('#f8d048'), c2 = hex('#fff0a0');
  if (glow > 0) out.push({ x, y, ang: 0, len: 190 * s, wid: 190 * s, c: hex('#ffe08a'), seed: 5, type: DAB, alpha: .22 * glow, hgt: .1 });
  for (let k = 0; k < 4; k++) { const a = rot + k * Math.PI / 2 - Math.PI / 2; out.push({ x: x + Math.cos(a) * 34 * s, y: y + Math.sin(a) * 34 * s, ang: a, len: 76 * s, wid: 26 * s, c, c2, seed: 600 + k, type: KNIFE, taper: .96, hgt: 1.2 }); }
  for (let k = 0; k < 4; k++) { const a = rot + k * Math.PI / 2 + Math.PI / 4 - Math.PI / 2; out.push({ x: x + Math.cos(a) * 20 * s, y: y + Math.sin(a) * 20 * s, ang: a, len: 44 * s, wid: 16 * s, c: c2, c2: c, seed: 610 + k, type: KNIFE, taper: .9, hgt: 1.1 }); }
  out.push({ x, y, ang: 0, len: 30 * s, wid: 30 * s, c: [1, .96, .72], c2: c, seed: 620, type: DAB, hgt: 1.3 });
}
function ball(out, x, y, col, r = 26, sd = 1) {
  const c = hex(col);
  out.push({ x, y: y - r - 6, ang: 0, len: 12, wid: 10, c: hex('#d8a640'), seed: sd + 1, type: DAB, hgt: 1 });
  out.push({ x, y, ang: 0, len: r * 2, wid: r * 2, c, c2: shade(c, .7), seed: sd, type: DAB, hgt: 1.3 });
  out.push({ x: x - r * .32, y: y - r * .36, ang: 0, len: r * .5, wid: r * .38, c: [1, 1, 1], seed: sd + 2, type: DAB, alpha: .85, hgt: 1 });
}

function drawKsyusha(t, o, opts = {}) {
  const p = pose(t);
  const sx = p.flip ? -p.s : p.s;
  const M = mul(TR(p.x, p.y - p.bob), mul(RO(p.rot), SCxy(sx, p.s)));
  const MH = mul(M, about(NECK[0], NECK[1], p.headRot));
  const oo = { ...o, M };
  plate(P_.body, oo);
  if (t >= T.scarfAt - .01) plate(P_.scarf, { ...oo, appear: T.scarfAt, appDur: .55, noUnder: false });
  // рука + предметы в руке
  const hnd = armStrokes(dyn, p.hand);
  if (p.held === 'red') ball(dyn, hnd[0] + 4, hnd[1] - 8, '#d8302a', 30, 41);
  if (p.held === 'blue') ball(dyn, hnd[0] + 4, hnd[1] - 8, '#2e62c0', 30, 43);
  if (p.held === 'mandarin') dyn.push({ x: hnd[0] + 4, y: hnd[1] - 16, ang: 0, len: 52, wid: 48, c: hex('#f6902a'), c2: hex('#d86a10'), seed: 44, type: DAB, hgt: 1.3 });
  if (p.held === 'star') star(dyn, hnd[0] + 12, hnd[1] - 40, .7, 0, .2);
  if (p.held === 'wand') { dyn.push({ x: hnd[0] - 20, y: hnd[1] - 26, ang: -2.2, len: 64, wid: 9, c: hex('#2a1a1e'), seed: 45, type: KNIFE, hgt: 1 }); dyn.push({ x: hnd[0] - 46, y: hnd[1] - 54, ang: -2.2, len: 24, wid: 12, c: hex('#140a0c'), seed: 46, type: BRUSH, hgt: 1 }); }
  if (p.held === 'lip') { dyn.push({ x: hnd[0] - 14, y: hnd[1] - 24, ang: -2.0, len: 38, wid: 18, c: hex('#d8a640'), seed: 47, type: KNIFE, hgt: 1.1 }); dyn.push({ x: hnd[0] - 28, y: hnd[1] - 44, ang: -2.0, len: 22, wid: 16, c: hex('#d4162e'), seed: 48, type: KNIFE, taper: .5, hgt: 1.1 }); }
  flush({ ...oo, run: .1 });
  // голова
  plate(P_.head, { ...o, M: MH });
  faceStrokes(dyn, p.face); flush({ ...o, M: MH, run: .15 });
  // шапка
  if (t < T.s3 || !opts.noHat) { const MHat = hatMatrix(t, p, M, MH); if (t >= 0 && (t >= 7.9 || t < T.s3 || true) && (t < T.s3 || t >= T.s3)) plate(P_.hat, { ...o, M: MHat }); }
  if (opts.after) opts.after(p, M, MH);
  return { p, M, MH };
}

// ---------------------------------------------------------------- мир вокруг: мандарин, глаза, хвост, взрыв
function mandarin(t) {
  const rel = loc(1100, 1150, { x: 1100, y: 1150, s: .66, flip: 0 });
  if (t < 2.0) return null;
  const hand = pose(2.75).hand, x0 = 1100 + hand[0] * .66 + 4, y0 = 1150 + hand[1] * .66 - 16;
  if (t < 2.8) return null;                        // в руке (рисуется с рукой)
  const a = t - 2.8, g = 2400, v0 = 790, vx = (960 - x0) / 1.09;
  if (a < 1.09) return { x: x0 + vx * a, y: y0 - v0 * a + .5 * g * a * a, al: 1, rot: a * 9 };
  const b = t - 3.89;
  if (b < .32) return { x: 960 - b * 60, y: 1126 - 46 * Math.sin(b / .32 * Math.PI), al: 1, rot: 10 + b * 12 };
  const r = Math.min(b - .32, 2.1);
  const x = 940 - (270 * r - 62 * r * r);
  return { x, y: 1126, al: clamp((x - 800) / 120 + .35, .35, 1), rot: 14 + r * 6 };
}
function drawMandarin(t) {
  const m = mandarin(t); if (!m) return;
  dyn.push({ x: m.x, y: m.y, ang: 0, len: 46, wid: 42, c: shade(hex('#f6902a'), .5 + .5 * m.al), c2: shade(hex('#d86a10'), .5 + .5 * m.al), seed: 44, type: DAB, alpha: 1, hgt: 1.3 });
  dyn.push({ x: m.x - 9, y: m.y - 9, ang: 0, len: 12, wid: 9, c: [1, .85, .6], seed: 45, type: DAB, alpha: m.al * .8, hgt: .8 });
}
const EYES = [[868, 1098], [913, 1098]];
function drawEyes(t) {
  const a = ss(seg(t, 5.2, 5.5)) * (1 - ss(seg(t, T.boomAt - .05, T.boomAt + .02)));
  if (a <= 0) return;
  const blink = (t > 5.9 && t < 6.0) || (t > 9.1 && t < 9.2) || (t > 14.9 && t < 15.0) ? 1 : 0;
  const peek = t > T.s3 && t < 24 ? 1 : 1;
  for (const [x, y] of EYES) {
    dyn.push({ x, y, ang: 0, len: 22, wid: 26 * (1 - blink * .85), c: hex('#ffcf5a'), c2: hex('#ff9a2a'), seed: x, type: DAB, alpha: a, hgt: .5 });
    dyn.push({ x: x + 2, y, ang: 0, len: 10, wid: 14 * (1 - blink * .85), c: hex('#2a1408'), seed: x + 1, type: DAB, alpha: a, hgt: .6 });
    dyn.push({ x: x + 6, y: y - 5, ang: 0, len: 5, wid: 5, c: [1, 1, 1], seed: x + 2, type: DAB, alpha: a, hgt: .8 });
  }
}
function drawTail(t) {
  const a = ss(seg(t, 8.3, 8.6)) * (1 - ss(seg(t, T.boomAt - .05, T.boomAt + .02))); if (a <= 0) return;
  const wag = Math.sin(t * 9) * .35 * (t > 9.2 ? 1 : .4) * (1 + (t > 10.6 ? .6 : 0));
  const bx = 1000, by = 1128;
  for (let k = 0; k < 6; k++) {
    const u = k / 5, ang = -Math.PI / 2 + wag * (.4 + u) + (u - .2) * .6;
    const x = bx + Math.cos(-Math.PI / 2 + wag * u * .9) * u * 52 + u * u * 24, y = by - Math.abs(Math.sin(u * 2.2)) * u * 40 - 4;
    dyn.push({ x, y, ang, len: 34 - u * 10, wid: 26 - u * 5, c: hex(u > .6 ? '#f6d9a0' : '#f0a850'), c2: hex('#e8903a'), seed: 900 + k, type: KNIFE, alpha: a, hgt: 1 });
  }
}
function drawSpitzFace(t) {
  const a = ss(seg(t, T.boomAt + .55, T.boomAt + 1.0)); if (a <= 0) return;
  const x = 866, y = 1058 - 8 * a, Or = hex('#ee9a40'), Or2 = hex('#f6b668'), Cr = hex('#fbe0b0');
  dyn.push({ x, y, ang: 0, len: 128, wid: 112, c: Or, c2: Or2, seed: 950, type: DAB, alpha: a, hgt: 1.2 });
  dyn.push({ x: x - 56, y: y - 50, ang: -2.1, len: 52, wid: 38, c: Or, c2: Or2, seed: 951, type: KNIFE, taper: .9, alpha: a, hgt: 1.1 });
  dyn.push({ x: x + 56, y: y - 50, ang: -1.0, len: 52, wid: 38, c: Or, c2: Or2, seed: 952, type: KNIFE, taper: .9, alpha: a, hgt: 1.1 });
  dyn.push({ x: x + 4, y: y + 22, ang: 0, len: 76, wid: 52, c: Cr, c2: Cr, seed: 953, type: DAB, alpha: a, hgt: 1.1 });
  dyn.push({ x: x + 6, y: y + 8, ang: 0, len: 18, wid: 14, c: hex('#2a1810'), seed: 954, type: DAB, alpha: a, hgt: 1 });
  for (const dx of [-26, 30]) { dyn.push({ x: x + dx, y: y - 12, ang: 0, len: 26, wid: 30, c: [1, .96, .9], seed: 955 + dx, type: DAB, alpha: a, hgt: .6 }); dyn.push({ x: x + dx + 3, y: y - 10, ang: 0, len: 15, wid: 18, c: hex('#4a2410'), seed: 956 + dx, type: DAB, alpha: a, hgt: .6 }); dyn.push({ x: x + dx + 5, y: y - 15, ang: 0, len: 5, wid: 5, c: [1, 1, 1], seed: 957 + dx, type: DAB, alpha: a, hgt: .8 }); }
  dyn.push({ x: x - 8, y: y - 66, ang: -.4, len: 70, wid: 44, c: hex('#c0282a'), c2: hex('#e04030'), seed: 958, type: KNIFE, alpha: a, hgt: 1.2 });
  dyn.push({ x: x + 26, y: y - 70, ang: 0, len: 18, wid: 18, c: hex('#f0c040'), seed: 959, type: DAB, alpha: a, hgt: 1.3 });
}

const BO = [880, 1096];
function drawBoom(t) {
  const a = t - T.boomAt; if (a < 0) return;
  const cols = ['#e03028', '#f6c040', '#26aab4', '#f08ac0', '#ffffff', '#6e4cc0', '#f08a28'];
  // вспышка
  if (a < .5) { const f = Math.exp(-a * 7); dyn.push({ x: BO[0], y: BO[1] - 20, ang: 0, len: 900 * (.5 + a), wid: 640 * (.5 + a), c: [1, .96, .8], seed: 1, type: DAB, alpha: f * .9, hgt: .1 }); }
  // снежная пыль
  for (let j = 0; j < 14; j++) {
    const r = hash(j * 1.7), th = -Math.PI * (.05 + .9 * hash(j * 3.1)), d = 60 + 300 * Math.sqrt(a) * (.3 + r);
    const al = Math.max(0, .62 - a * .22) * clamp(a * 6);
    dyn.push({ x: BO[0] + Math.cos(th) * d * 1.3, y: BO[1] + Math.sin(th) * d * .7 - a * 30, ang: 0, len: 70 + 160 * Math.sqrt(a) * (.4 + r), wid: 60 + 130 * Math.sqrt(a) * (.4 + r), c: [.88, .93, 1], c2: [.98, .96, .92], seed: j, type: DAB, alpha: al, hgt: .15 });
  }
  // конфетти
  if (a < 4) for (let j = 0; j < 90; j++) {
    const th = -Math.PI * (.04 + .92 * hash(j * 1.9)), v = 380 + hash(j * 5.3) * 1100, g = 1500, s = 10 + hash(j * 2.2) * 18;
    const kk = Math.min(a, 1.15 + hash(j) * .6), x = BO[0] + Math.cos(th) * v * (1 - Math.exp(-kk * 2.2)) / 2.2 * 2.2, y = BO[1] + Math.sin(th) * v * (1 - Math.exp(-kk * 2.2)) / 2.2 * 2.2 + .5 * g * kk * kk * .45;
    const settle = a > 1.15 + hash(j) * .6 ? (a - (1.15 + hash(j) * .6)) : 0;
    const yy = Math.min(y + settle * 70, FLOOR + 120 + hash(j * 4) * 90);
    dyn.push({ x: x + Math.sin(a * 6 + j) * 6 * settle, y: yy, ang: a * (3 + hash(j) * 6) + j, len: s * 1.8, wid: s * .8, c: hex(cols[j % cols.length]), c2: hex(cols[(j + 2) % cols.length]), seed: j, type: j % 4 ? KNIFE : DAB, alpha: 1 - clamp((a - 3) / 1), hgt: 1.1 });
  }
  // подушка улетает
  if (a < 1.3) { const x = 600 + a * 420 + 40, y = 960 - 520 * a + 1400 * a * a * .5; dyn.push({ x, y, ang: a * 7, len: 150, wid: 112, c: hex('#f0bc40'), c2: hex('#c88820'), seed: 77, type: KNIFE, hgt: 1.3, alpha: 1 - clamp((a - 1) / .3) }); }
}

// ---------------------------------------------------------------- композиция кадра (общий мир)
function ladder(t, p) {
  if (t < T.s4 - .01) return;
  const x = 1170, by = 1150;
  const rail = (x0, x1, sd) => dyn.push({ x: (x0 + x1) / 2, y: by - 215, ang: Math.PI / 2 + (x1 - x0) / 520 * .6 * (x1 > x0 ? 1 : -1) * .0, len: 470, wid: 22, c: hex('#a87238'), c2: hex('#7a4a22'), seed: sd, type: KNIFE, hgt: 1.2 });
  rail(x - 100, x - 80, 701); rail(x + 100, x + 80, 702);
  for (let k = 0; k < 5; k++) dyn.push({ x, y: by - 50 - k * 100, ang: 0, len: 210, wid: 18, c: hex('#c08a48'), c2: hex('#8a5a28'), seed: 710 + k, type: KNIFE, hgt: 1.1 });
}
function ornaments(t) {
  for (const [t0, [x, y], col, sd] of [[.9, HANG1, '#d8302a', 51], [4.6, HANG2, '#2e62c0', 52]]) {
    if (t < t0) continue; const a = t - t0, sw = Math.sin(a * 10) * 7 * Math.exp(-a * 1.8);
    ball(dyn, x + sw, y + 34, col, 26, sd);
  }
  if (t >= 21.6) star(dyn, TREE.x, TREE.top + 6, 1, 1, 0);
}

function room(t, o, k = {}) {
  plate(P_.room, o);
  drawClock(t); drawSnow(t); drawLights(t); ornaments(t);
  if (t > T.s4 || t > 7) { }
  drawMandarin(t); drawEyes(t); drawTail(t);
  flush({ ...o, grey: 0, run: .15 });
}
function sofa(t, o) {
  const a = t - T.boomAt;
  const hop = a > 0 && a < .9 ? Math.abs(Math.sin(a * 11)) * 64 * Math.exp(-a * 3.2) : 0;
  const shake = (t > 15.9 && t < 17.1) ? Math.sin(t * 46) * 4 : 0;
  const rot = (a > 0 && a < .9 ? Math.sin(a * 16) * .016 * Math.exp(-a * 3) : 0) + (shake ? shake * .0012 : 0);
  const M = mul(TR(SOFA_AT[0] + shake, SOFA_AT[1] - hop), RO(rot));
  plate(P_.sofa, { ...o, M });
}

// ---------------------------------------------------------------- кадры
const POST = { warm: { expo: 1.02, sat: 1.06, contrast: 1.04, vig: .26, spec: .26, shin: 26 } };

function shotTree(t, tr) {            // 0–6
  const cam = { x: key(t, [[0, 1170], [6, 1215]]), y: 735, zoom: key(t, [[0, 1.22], [6, 1.3]]) };
  const o = { t, cam, grey: 0, ...tr };
  room(t, o); sofa(t, o);
  drawKsyusha(t, o); flush({ ...o, run: .1 });
}
function shotWide(t, tr) {            // 6–12
  const cam = { x: key(t, [[T.s2, 1290], [T.s3, 1400]]), y: 700, zoom: .95 };
  const o = { t, cam, grey: 0, ...tr };
  room(t, o); sofa(t, o);
  drawKsyusha(t, o, { after: (p, M, MH) => { sparkle(dyn, ...app(MH, [35, -1060]), 7.82, t, 18, 160); flush({ ...o, run: 0 }); } });
}
function mirrorShot(t, tr, zoom = 1.72) {   // 12–15.8, 17–18.8
  const cam = { x: 1990, y: key(t, [[T.s3, 720], [18.8, 700]]), zoom: key(t, [[T.s3, zoom], [15.8, zoom + .06], [17.0, zoom], [18.8, zoom + .08]]) };
  const o = { t, cam, grey: 0, ...tr };
  room(t, o);
  const r = drawKsyusha(t, o, { after: (p, M, MH) => {
    sparkle(dyn, ...app(MH, [118, -880]), 15.4, t, 26, 130, ['#ffffff', '#ffd870', '#f6a8c8', '#9ad0ff']); flush({ ...o, run: 0 });
  } });
  // отражение в зеркале: голова, перевёрнутая
  const [mx, my] = MIRROR.c, p = r.p, ms = .5;
  const MR = mul(TR(mx + 20, my + 190), mul(SCxy(-ms, ms), TR(-35, 820)));
  const MRH = mul(MR, about(NECK[0], NECK[1], p.headRot));
  plate(P_.head, { ...o, M: MRH, alpha: .92 });
  faceStrokes(dyn, { ...p.face, look: [-.4, 0] }); flush({ ...o, M: MRH, alpha: .92, run: .1 });
  plate(P_.hat, { ...o, M: MRH, alpha: .92 });
}
function shotSofaInsert(t, tr) {      // 15.8–17.0
  const cam = { x: key(t, [[15.8, 760], [17.0, 740]]), y: 1030, zoom: key(t, [[15.8, 1.55], [17.0, 1.7]]) };
  const o = { t, cam, grey: 0, ...tr };
  room(t, o); sofa(t, o);
  // плед сползает: ещё один красный мазок падает
  const a = ss(seg(t, 16.0, 16.9)); if (a > 0) { dyn.push({ x: 390, y: 960 + a * 80, ang: 1.5, len: 120 - a * 30, wid: 60, c: hex('#b43a32'), c2: hex('#8a2a24'), seed: 71, type: KNIFE, hgt: 1.1 }); flush({ ...o, run: .1 }); }
}
function shotStar(t, tr) {            // 18.8–23.0
  const cam = { x: key(t, [[T.s4, 1230], [T.s5, 1260]]), y: key(t, [[T.s4, 790], [T.s5, 700]]), zoom: key(t, [[T.s4, 1.2], [T.s5, 1.34]]) };
  const o = { t, cam, grey: 0, ...tr };
  room(t, o); sofa(t, o);
  ladder(t); flush({ ...o, run: .1 });
  drawKsyusha(t, o);
  if (t > 21.6) { sparkle(dyn, TREE.x, TREE.top, 21.6, t, 20, 150); flush({ ...o, run: 0 }); }
}
function shotWideLocked(t, tr) {      // 23.0–25.2 (тишина)
  const cam = { x: 1280, y: 705, zoom: .98 };
  const o = { t, cam, grey: 0, ...tr };
  room(t, o); sofa(t, o);
  ladder(t); flush({ ...o, run: .1 });
  drawKsyusha(t, o);
}
function shotBoom(t, tr) {            // 25.2–26.6
  const a = t - T.boomAt;
  const cam = { x: 790 + (a > 0 ? Math.sin(a * 40) * 6 * Math.exp(-a * 5) : 0), y: 1000 + (a > 0 ? Math.cos(a * 33) * 6 * Math.exp(-a * 5) : 0), zoom: key(t, [[T.boomAt - .15, 1.6], [26.6, 1.5]]) };
  const o = { t, cam, grey: 0, ...tr };
  room(t, o); drawBoom(t); flush({ ...o, run: .1 });
  sofa(t, o);
  ladder(t); flush({ ...o, run: .1 });
  drawKsyusha(t, o);
  drawSpitzFace(t); flush({ ...o, run: .1 });
}
function shotReact(t, tr) {           // 26.6–30
  const cam = { x: key(t, [[T.s7, 1130], [30, 1120]]), y: key(t, [[T.s7, 640], [30, 625]]), zoom: key(t, [[T.s7, 1.5], [30, 1.68]]) };
  const o = { t, cam, grey: 0, ...tr };
  room(t, o); drawBoom(t); flush({ ...o, run: .1 });
  sofa(t, o);
  ladder(t); flush({ ...o, run: .1 });
  drawKsyusha(t, o);
  // титр: кладётся ножом поверх
  plate(P_.title, { t, cam: { x: W / 2, y: H / 2, zoom: 1 }, M: TR(110, 640 + (1 - ss(seg(t, T.title, T.title + .8))) * 10), grey: 0, appear: T.title, appDur: 1.0, noUnder: false });
}

const EDIT = [
  [0, shotTree], [T.s2, shotWide], [T.s3, (t, tr) => mirrorShot(t, tr)], [T.ins, shotSofaInsert], [T.s3b, (t, tr) => mirrorShot(t, tr)],
  [T.s4, shotStar], [T.s5, shotWideLocked], [T.boomCut, shotBoom], [T.s7, shotReact],
];
function frame(t) {
  let i = 0; while (i < EDIT.length - 1 && t >= EDIT[i + 1][0]) i++;
  E.begin();
  EDIT[i][1](t, {});
  const post = { ...POST.warm };
  // мигание гирлянды: свет проседает
  post.expo = 1.02 * (1 - .5 * FLK(t));
  // взрыв: вспышка и скользящий свет, который успокаивается
  const a = t - T.boomAt;
  if (a > 0) {
    const k = seg(a, 0, 2.4);
    post.light = [lerp(-.95, -.55, ss(k)), lerp(-.15, -.6, ss(k)), lerp(.22, .7, ss(k))];
    post.norm = lerp(7.5, 3.4, ss(k)); post.expo = lerp(1.2, 1.04, ss(k)); post.lightCol = [1, .92, .78]; post.spec = .3;
    if (a < .18) post.expo += (1 - a / .18) * .45;
  }
  E.finish(post);
}
