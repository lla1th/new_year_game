// Ксюша: плиты (тело, шарф, голова, шапка) + динамические штрихи (рука, лицо).
// Локальные координаты: начало = ступни, рост ≈ 1000, смотрит вправо. Плиты рисуются со сдвигом (OX,OY) и затем смещаются обратно.
import { Ref, paintRef } from '../engine/plate.js';
import { KNIFE, BRUSH, DAB, hex } from '../engine/impasto.js';
import { P, E, lin, lerp, clamp } from './common.js';

export const OX = 520, OY = 1120, FW = 1040, FH = 1200;
export const NECK = [10, -780];
export const SHOULDER = [55, -745];
const L1 = 175, L2 = 170;

export const COL = {
  skin: '#f3c19f', skinD: '#d89a78', jac: '#5c3b35', jacL: '#80564a', jacD: '#3a2420',
  jeans: '#6f7086', jeansD: '#4c4c62', jeansL: '#8b8ca2', cuff: '#a8a4ae', shoe: '#eadfcb', shoeD: '#b8a88a',
  scarf: '#cc6470', scarfL: '#e88e96', scarfD: '#a04858', hair: '#c4581c', hairL: '#ea8440', hairD: '#7a3012',
  hat: '#4e3029', hatL: '#6e473c', hatD: '#34201b',
};

const inK = (c, f) => { c.save(); c.translate(OX, OY); f(c); c.restore(); };
const mk = (draw, seed, rf) => {
  const R = new Ref(FW, FH, 1); draw(R);
  const st = paintRef(R, { R: [26, 13, 7, 3.5, 2], T: 11, seed, rev: rf });
  const a = st.a; for (let i = 0; i < st.n; i++) { a[i * 20] -= OX; a[i * 20 + 1] -= OY; }
  return { strokes: st, ref: R };
};

function drawBody(R) {
  const L = (path, fill, props) => R.fill(c => inK(c, path), fill, props);
  // волосы сзади (длинные волны)
  L(c => { c.moveTo(-40, -990); c.bezierCurveTo(-190, -960, -230, -830, -205, -720); c.bezierCurveTo(-225, -650, -170, -560, -120, -575); c.bezierCurveTo(-95, -600, -70, -640, -40, -650); c.bezierCurveTo(-20, -760, 20, -860, 40, -950); c.closePath(); },
    lin(-230, 0, 40, 0, [[0, COL.hairD], [.5, COL.hair], [1, COL.hairL]]), { dir: 90, fallback: 90, group: 'hairBack', maxR: 12, detail: .8 });
  // ноги
  L(P([[-88, -450], [2, -450], [10, -100], [-104, -100]]), lin(-100, 0, 10, 0, [[0, COL.jeansD], [1, '#5a5a70']]), { dir: 90, group: 'legF', maxR: 10 });
  L(P([[2, -450], [104, -450], [126, -100], [-6, -100]]), lin(-6, 0, 126, 0, [[0, COL.jeans], [1, COL.jeansL]]), { dir: 90, group: 'legN', maxR: 10 });
  L(P([[-108, -130], [14, -130], [14, -72], [-108, -72]]), COL.cuff, { dir: 0, group: 'cuffF', maxR: 6 });
  L(P([[-10, -132], [130, -132], [132, -70], [-10, -70]]), '#bab6c0', { dir: 0, group: 'cuffN', maxR: 6 });
  L(P([[-98, -72], [14, -72], [22, -42], [104, -28], [112, 0], [-102, 0]]), COL.shoeD, { dir: 0, group: 'shoeF', maxR: 6 });
  L(P([[-4, -72], [126, -72], [134, -42], [214, -28], [224, 0], [-8, 0]]), lin(0, -70, 0, 0, [[0, '#f4ead8'], [1, COL.shoe]]), { dir: 0, group: 'shoeN', maxR: 6 });
  L(P([[-4, -22], [224, -22], [224, 0], [-8, 0]]), '#f8f2e6', { dir: 0, group: 'sole', maxR: 3 });
  // рука дальняя (вдоль тела)
  L(P([[-125, -735], [-90, -740], [-96, -560], [-150, -560]]), COL.jacD, { dir: 90, group: 'armF', maxR: 9 });
  L(E(-122, -535, 24, 30), COL.skinD, { maxR: 5, group: 'handF' });
  // пуховик
  L(c => { c.moveTo(-105, -775); c.bezierCurveTo(-50, -810, 90, -810, 130, -770); c.bezierCurveTo(158, -650, 158, -530, 142, -432); c.lineTo(-142, -432); c.bezierCurveTo(-158, -530, -148, -660, -105, -775); c.closePath(); },
    lin(-150, 0, 150, 0, [[0, COL.jacL], [.35, COL.jac], [1, COL.jacD]]), { dir: 90, fallback: 90, group: 'jacket', maxR: 18, hgt: 1.2 });
  for (const y of [-690, -600, -520]) R.tint(c => inK(c, k => { k.beginPath(); k.moveTo(-148, y); k.quadraticCurveTo(0, y + 26, 150, y); k.lineTo(150, y + 8); k.quadraticCurveTo(0, y + 34, -148, y + 8); k.closePath(); }), 'rgba(30,14,12,.35)');
  L(P([[-146, -462], [146, -462], [142, -428], [-142, -428]]), COL.jacD, { dir: 0, group: 'hem', maxR: 5 });
  // молния
  L(P([[78, -690], [86, -690], [88, -460], [80, -460]]), '#c8a85a', { dir: 90, group: 'zip', maxR: 2 });
  // шея
  L(P([[-8, -810], [52, -810], [46, -765], [-4, -765]]), COL.skinD, { dir: 90, group: 'neck', maxR: 6 });
}

function drawScarf(R) {
  const L = (path, fill, props) => R.fill(c => inK(c, path), fill, props);
  L(c => { c.moveTo(-70, -790); c.bezierCurveTo(-60, -835, 90, -840, 112, -790); c.bezierCurveTo(125, -750, 100, -715, 40, -712); c.bezierCurveTo(-30, -710, -80, -745, -70, -790); c.closePath(); },
    lin(-70, 0, 120, 0, [[0, COL.scarfL], [.5, COL.scarf], [1, COL.scarfD]]), { dir: 15, fallback: 15, group: 'scarfW', maxR: 9 });
  L(P([[44, -735], [120, -738], [132, -520], [58, -512]]), lin(40, 0, 130, 0, [[0, COL.scarf], [1, COL.scarfD]]), { dir: 90, group: 'scarfT', maxR: 8 });
  for (const x of [66, 84, 102, 120]) L(P([[x, -520], [x + 12, -520], [x + 10, -472], [x - 2, -472]]), COL.scarfD, { dir: 90, group: 'fr' + x, maxR: 3 });
  for (const y of [-690, -640, -590]) R.tint(c => inK(c, k => { k.beginPath(); k.moveTo(48, y); k.lineTo(126, y + 4); k.lineTo(126, y + 14); k.lineTo(46, y + 10); k.closePath(); }), 'rgba(240,160,170,.45)');
}

function drawHead(R) {
  const L = (path, fill, props) => R.fill(c => inK(c, path), fill, props);
  // затылок/боковые локоны (под лицом)
  L(c => { c.ellipse(20, -945, 112, 100, 0, 0, 7); }, lin(-100, 0, 130, 0, [[0, COL.hairD], [.6, COL.hair], [1, COL.hairL]]), { dir: 'edge', fallback: 70, group: 'crown', maxR: 9 });
  // лицо 3/4
  L(c => { c.moveTo(-5, -985); c.bezierCurveTo(95, -1000, 135, -940, 130, -880); c.bezierCurveTo(128, -830, 100, -795, 52, -790); c.bezierCurveTo(5, -792, -30, -830, -34, -890); c.bezierCurveTo(-36, -940, -30, -975, -5, -985); c.closePath(); },
    lin(-30, 0, 135, 0, [[0, COL.skinD], [.35, COL.skin], [1, '#f8d2b2']]), { dir: 'edge', fallback: 90, group: 'face', maxR: 7, detail: .75 });
  R.tint(c => inK(c, k => k.ellipse(98, -842, 26, 16, 0, 0, 7)), 'rgba(236,110,108,.5)');
  // нос
  L(E(133, -858, 10, 11), '#eaa88a', { maxR: 2.5, group: 'nose' });
  // ухо + жемчужная серьга
  L(E(-26, -880, 15, 24), '#e8a888', { maxR: 4, group: 'ear' });
  L(E(-26, -846, 9, 9), '#fff4e6', { maxR: 3, group: 'pearl' });
  // чёлка, локон у уха, локон на плечо
  L(c => { c.moveTo(-36, -935); c.bezierCurveTo(0, -1040, 120, -1040, 140, -935); c.bezierCurveTo(112, -950, 70, -955, 30, -938); c.bezierCurveTo(8, -925, -10, -915, -30, -840); c.bezierCurveTo(-48, -870, -52, -900, -36, -935); c.closePath(); },
    lin(-40, 0, 140, 0, [[0, COL.hairD], [.5, COL.hair], [1, COL.hairL]]), { dir: 'edge', fallback: 30, group: 'bangs', maxR: 8 });
  L(c => { c.moveTo(-34, -840); c.bezierCurveTo(-60, -780, -45, -700, -10, -650); c.bezierCurveTo(-15, -720, 0, -790, 8, -835); c.closePath(); }, COL.hair, { dir: 90, group: 'lockL', maxR: 6 });
}

function drawHat(R) {
  const L = (path, fill, props) => R.fill(c => inK(c, path), fill, props);
  // кошачьи ушки
  L(P([[-78, -1000], [-72, -1118], [-8, -1040]]), COL.hatD, { dir: 70, group: 'earL', maxR: 7 });
  L(P([[-62, -1015], [-58, -1090], [-24, -1040]]), '#7c4a42', { dir: 70, group: 'earLi', maxR: 4 });
  L(P([[88, -1030], [140, -1122], [150, -1010]]), COL.hat, { dir: 110, group: 'earR', maxR: 7 });
  L(P([[102, -1030], [136, -1090], [140, -1022]]), '#7c4a42', { dir: 110, group: 'earRi', maxR: 4 });
  // купол
  L(c => { c.moveTo(-96, -985); c.bezierCurveTo(-110, -1090, 160, -1100, 152, -985); c.closePath(); }, lin(-100, 0, 150, 0, [[0, COL.hatD], [.45, COL.hat], [1, COL.hatL]]), { dir: 'edge', fallback: 90, group: 'dome', maxR: 10 });
  // отворот с рёбрами вязки
  L(c => { c.roundRect(-104, -990, 266, 62, 20); }, lin(0, -990, 0, -928, [[0, COL.hatL], [1, COL.hatD]]), { dir: 90, group: 'brim', maxR: 7 });
  for (let x = -92; x < 150; x += 18) R.tint(c => inK(c, k => { k.beginPath(); k.rect(x, -985, 5, 52); }), 'rgba(20,8,6,.28)');
}

export function buildKsyusha(seed = 21) {
  return {
    body: mk(drawBody, seed, y => 0),
    scarf: mk(drawScarf, seed + 1, y => 0),
    head: mk(drawHead, seed + 2, y => 0),
    hat: mk(drawHat, seed + 3, y => 0),
  };
}

// ---- IK: рука от плеча к точке (локальные координаты)
export function solveArm(h) {
  const [sx, sy] = SHOULDER;
  let dx = h[0] - sx, dy = h[1] - sy, d = Math.hypot(dx, dy);
  const dm = Math.min(d, L1 + L2 - 2), k = dm / (d || 1);
  const hx = sx + dx * k, hy = sy + dy * k; dx *= k; dy *= k; d = dm;
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const ux = dx / d, uy = dy / d, px = -uy, py = ux;
  const e1 = [sx + ux * a + px * hh, sy + uy * a + py * hh], e2 = [sx + ux * a - px * hh, sy + uy * a - py * hh];
  return { e: e1[1] > e2[1] ? e1 : e2, h: [hx, hy] };
}

// ---- рука (рукав — пуховик, кисть — кожа) + возвращает координаты кисти
export function armStrokes(out, hand, { alpha = 1 } = {}) {
  const { e, h } = solveArm(hand), [sx, sy] = SHOULDER;
  const J = hex(COL.jac), Jd = hex(COL.jacD), Jl = hex(COL.jacL), S = hex(COL.skin), Sd = hex(COL.skinD);
  const seg = (x0, y0, x1, y1, w, c, c2, sd, over = 1.15, type = KNIFE) => out.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, ang: Math.atan2(y1 - y0, x1 - x0), len: Math.hypot(x1 - x0, y1 - y0) * over, wid: w, c, c2, seed: sd, type, alpha, hgt: 1.1, bend: 0 });
  seg(sx, sy, e[0], e[1], 104, J, Jd, 201); seg(sx, sy, e[0], e[1], 44, Jl, J, 202, 1.0);
  const ex = e[0] + (h[0] - e[0]) * .78, ey = e[1] + (h[1] - e[1]) * .78;
  seg(e[0], e[1], ex, ey, 92, J, Jd, 203); seg(e[0], e[1], ex, ey, 36, Jl, J, 204, 1.0);
  const cx = e[0] + (h[0] - e[0]) * .82, cy = e[1] + (h[1] - e[1]) * .82;
  seg(ex, ey, cx, cy, 80, Jd, Jd, 205, 1.1);              // манжета
  seg(cx, cy, h[0], h[1], 46, S, Sd, 206, 1.4);            // запястье/ладонь
  out.push({ x: h[0], y: h[1], ang: 0, len: 52, wid: 46, c: S, c2: Sd, seed: 207, type: DAB, alpha, hgt: 1 });
  return h;
}

// ---- лицо: глаз, ресницы, бровь, рот. wink 0..1 (глаз закрыт), lash 0..1 (тушь), lip 0..1 (помада), smile -.. +, open (рот «О»)
export function faceStrokes(out, { blink = 0, lash = 0, lip = 0, smile = .6, open = 0, look = [0, 0], brow = 0, wide = 0 } = {}) {
  const ink = hex('#2a1410'), iris = hex('#5a2c18');
  const ex = 70 + look[0] * 7, ey = -888 + look[1] * 5, ew = 24 + wide * 5, eh = (34 + wide * 8) * (1 - blink * .9);
  out.push({ x: ex, y: ey, ang: 0, len: ew * 1.1, wid: Math.max(3, eh * 1.15), c: [1, .97, .93], seed: 301, type: DAB, hgt: .5 });
  out.push({ x: ex + look[0] * 4, y: ey + look[1] * 3, ang: 0, len: ew * .75, wid: Math.max(2, eh * .8), c: iris, c2: hex('#8a4a22'), seed: 302, type: DAB, hgt: .6 });
  if (blink < .5) out.push({ x: ex + look[0] * 5 + 5, y: ey - 7 + look[1] * 3, ang: 0, len: 7, wid: 7, c: [1, 1, 1], seed: 303, type: DAB, hgt: .8 });
  // верхнее веко/ресницы
  const lw = 7 + lash * 5, ll = 44 + lash * 18;
  out.push({ x: ex + 4, y: ey - eh * .5 - 2 + blink * eh * .45, ang: -.08, len: ll, wid: lw, c: ink, seed: 304, type: BRUSH, bend: -.25, hgt: .7 });
  if (lash > 0) for (let k = 0; k < 3; k++) out.push({ x: ex + 18 + k * 6, y: ey - eh * .55 - 8 - k * 3, ang: -.7 - k * .22, len: 16 + lash * 14, wid: 3.5, c: ink, seed: 310 + k, type: BRUSH, hgt: .6 });
  // бровь
  out.push({ x: ex + 2, y: ey - 50 - brow * 10 - wide * 4, ang: -.12 - brow * .1, len: 44, wid: 8, c: hex(COL.hairD), seed: 320, type: KNIFE, hgt: .7 });
  // рот: улыбка или «О»
  const mc = mixCol(hex('#b86050'), hex('#d4162e'), lip);
  if (open > .3) out.push({ x: 106, y: -822, ang: 0, len: 26 + open * 8, wid: 30 + open * 14, c: hex('#5a1418'), c2: mc, seed: 330, type: DAB, hgt: .7 });
  else {
    out.push({ x: 104, y: -826 - smile * 2, ang: .12, len: 42 + smile * 8, wid: 10 + lip * 4, c: mc, c2: mc, seed: 331, type: BRUSH, bend: .55 * smile, hgt: .8 });
    if (lip > 0) out.push({ x: 106, y: -832, ang: .1, len: 24, wid: 5, c: [1, .75, .78], seed: 332, type: BRUSH, bend: .5 * smile, alpha: .8, hgt: .9 });
  }
}
const mixCol = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
