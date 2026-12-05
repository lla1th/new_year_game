// Комната Ксюши (одна плита 2560×1440) и диван (отдельная плита, чтобы подпрыгивал).
import { Ref, paintRef } from '../engine/plate.js';
import { P, E, RR, lin, rad } from './common.js';

export const RW = 2560, RH = 1440, FLOOR = 1135;
export const CLOCK = { c: [610, 400], r: 80 };
export const TREE = { x: 1320, top: 380 };
export const WIN = { x0: 1590, y0: 270, x1: 1950, y1: 790 };
export const SOFA_AT = [340, FLOOR], GAP = { x0: 420, x1: 990, y: 1112 };
export const MIRROR = { c: [2270, 520], rx: 150, ry: 200 };

export function drawRoom(R) {
  // стена: тёплая, в тени по краям
  R.fill(P([[0, 0], [RW, 0], [RW, FLOOR], [0, FLOOR]]), rad(1300, 640, 80, 1700, [[0, '#d98f58'], [.4, '#b2623f'], [.78, '#753a34'], [1, '#3e2230']]), { dir: -8, fallback: -8, group: 'wall', maxR: 36, detail: 1.7 });
  // потолок и балки
  R.fill(P([[0, 0], [RW, 0], [RW, 150], [0, 160]]), lin(0, 0, 0, 160, [[0, '#2e1a14'], [1, '#5a3220']]), { dir: 0, group: 'ceil', maxR: 22, detail: 1.4 });
  for (const x of [220, 880, 1540, 2200]) R.fill(P([[x, 150], [x + 90, 150], [x + 70, 235], [x + 20, 235]]), '#4a2a1c', { dir: 90, group: 'bk' + x, maxR: 8 });
  R.fill(P([[0, 150], [RW, 150], [RW, 182], [0, 190]]), '#6a3c24', { dir: 0, group: 'beam', maxR: 8 });
  // деревянные панели внизу стены
  R.fill(P([[0, 930], [RW, 930], [RW, FLOOR], [0, FLOOR]]), lin(0, 930, 0, FLOOR, [[0, '#7a4228'], [1, '#4a281c']]), { dir: 90, group: 'wain', maxR: 14, detail: 1.2 });
  R.fill(P([[0, 925], [RW, 925], [RW, 945], [0, 945]]), '#9a5c36', { dir: 0, group: 'rail', maxR: 5 });
  // пол
  R.fill(P([[0, FLOOR], [RW, FLOOR], [RW, RH], [0, RH]]), lin(0, FLOOR, 0, RH, [[0, '#7a4a2c'], [.4, '#5e3622'], [1, '#2e1a14']]), { dir: 0, fallback: 0, group: 'floor', maxR: 26, detail: 1.4 });
  for (const y of [1190, 1255, 1330, 1415]) R.line(c => { c.moveTo(0, y); c.lineTo(RW, y - 6); }, 'rgba(24,12,10,.5)', 4, { dir: 0, group: 'pl' + y, maxR: 4 });
  // ковёр
  R.fill(P([[640, 1195], [1960, 1195], [2080, 1370], [520, 1370]]), lin(0, 1195, 0, 1370, [[0, '#a8342e'], [1, '#7c2424']]), { dir: 0, group: 'rug', maxR: 14 });
  for (let i = 0; i < 9; i++) { const x = 760 + i * 150; R.fill(P([[x, 1230], [x + 36, 1260], [x, 1290], [x - 36, 1260]]), '#e8d4a8', { dir: 45, group: 'rd' + i, maxR: 5 }); }
  R.fill(P([[600, 1212], [2000, 1212], [2010, 1224], [590, 1224]]), '#e8d4a8', { dir: 0, group: 'rb1', maxR: 3 });
  // тёмная щель под диваном
  R.fill(P([[360, 1078], [1010, 1078], [1010, FLOOR + 14], [360, FLOOR + 14]]), lin(0, 1078, 0, FLOOR + 14, [[0, '#0e0710'], [1, '#1a0f14']]), { dir: 0, group: 'gap', maxR: 18 });

  // ---- окно (холодное синее пятно)
  const { x0, y0, x1, y1 } = WIN;
  R.fill(RR(x0 - 26, y0 - 26, x1 - x0 + 52, y1 - y0 + 52, 14), lin(0, y0, 0, y1, [[0, '#7a4a2c'], [1, '#4c2a1c']]), { dir: 0, group: 'wfr', maxR: 8 });
  R.fill(RR(x0, y0, x1 - x0, y1 - y0, 6), lin(0, y0, 0, y1, [[0, '#10215a'], [.55, '#27509e'], [1, '#6a8fd0']]), { dir: -10, fallback: -10, group: 'glass', maxR: 22, detail: 1.5 });
  // крыши снаружи, башня с огоньками
  R.fill(P([[x0, y1], [x0, y1 - 150], [x0 + 70, y1 - 190], [x0 + 140, y1 - 150], [x0 + 150, y1 - 120], [x0 + 230, y1 - 175], [x0 + 300, y1 - 130], [x1, y1 - 150], [x1, y1]]), '#dbe6f6', { dir: 0, group: 'roofs', maxR: 12 });
  R.fill(P([[x0 + 230, y1 - 175], [x0 + 262, y1 - 330], [x0 + 294, y1 - 175]]), '#3a4a86', { dir: 90, group: 'tower', maxR: 6 });
  R.fill(P([[x0 + 252, y1 - 300], [x0 + 272, y1 - 300], [x0 + 272, y1 - 280], [x0 + 252, y1 - 280]]), '#ffd878', { dir: 0, group: 'tw1', maxR: 3 });
  for (const [dx, dy] of [[60, 130], [190, 100], [330, 100]]) R.fill(P([[x0 + dx, y1 - dy], [x0 + dx + 22, y1 - dy], [x0 + dx + 22, y1 - dy + 20], [x0 + dx, y1 - dy + 20]]), '#ffd070', { dir: 0, group: 'ww' + dx, maxR: 3 });
  for (let i = 0; i < 16; i++) { const sx = x0 + 20 + ((i * 97) % 320), sy = y0 + 20 + ((i * 53) % 260); R.fill(E(sx, sy, 4, 4), '#fff6d8', { maxR: 2, group: 'st' + i }); }
  // переплёт
  R.fill(P([[x0 + 170, y0], [x0 + 190, y0], [x0 + 190, y1], [x0 + 170, y1]]), '#5a3220', { dir: 90, group: 'mv', maxR: 5 });
  R.fill(P([[x0, y0 + 240], [x1, y0 + 240], [x1, y0 + 260], [x0, y0 + 260]]), '#5a3220', { dir: 0, group: 'mh', maxR: 5 });
  // иней по углам
  for (const [cx, cy] of [[x0 + 10, y0 + 10], [x1 - 10, y0 + 10]]) R.tint(E(cx, cy, 110, 90), rad(cx, cy, 5, 110, [[0, 'rgba(230,242,255,.85)'], [1, 'rgba(230,242,255,0)']]));
  // шторы
  R.fill(c => { c.moveTo(x0 - 70, y0 - 40); c.lineTo(x0 + 30, y0 - 40); c.bezierCurveTo(x0 + 70, y0 + 200, x0 + 10, y1 - 90, x0 + 50, y1 + 40); c.lineTo(x0 - 70, y1 + 40); c.closePath(); }, lin(x0 - 70, 0, x0 + 50, 0, [[0, '#a8783e'], [1, '#e0b878']]), { dir: 90, group: 'curL', maxR: 12 });
  R.fill(c => { c.moveTo(x1 + 70, y0 - 40); c.lineTo(x1 - 30, y0 - 40); c.bezierCurveTo(x1 - 70, y0 + 200, x1 - 10, y1 - 90, x1 - 50, y1 + 40); c.lineTo(x1 + 70, y1 + 40); c.closePath(); }, lin(x1 + 70, 0, x1 - 50, 0, [[0, '#8a5e2e'], [1, '#d4a868']]), { dir: 90, group: 'curR', maxR: 12 });
  // гирлянда над окном
  R.line(c => { c.moveTo(x0 - 80, y0 - 20); c.bezierCurveTo(x0 + 80, y0 + 50, x1 - 80, y0 + 50, x1 + 80, y0 - 20); }, '#2a6a38', 26, { dir: 0, group: 'garW', maxR: 8 });
  for (let i = 0; i < 9; i++) { const u = (i + .5) / 9, gx = x0 - 80 + u * (x1 - x0 + 160), gy = y0 - 20 + Math.sin(Math.PI * u) * 38; R.fill(E(gx, gy, 12, 12), i % 2 ? '#e0382c' : '#f0c040', { maxR: 3, group: 'gb' + i }); }
  // подоконник
  R.fill(P([[x0 - 50, y1 + 26], [x1 + 50, y1 + 26], [x1 + 40, y1 + 52], [x0 - 40, y1 + 52]]), '#8a5a34', { dir: 0, group: 'sill', maxR: 6 });

  // ---- часы
  const [cx, cy] = CLOCK.c;
  R.fill(c => { c.moveTo(cx - 100, cy + 280); c.lineTo(cx - 100, cy - 60); c.bezierCurveTo(cx - 100, cy - 180, cx + 100, cy - 180, cx + 100, cy - 60); c.lineTo(cx + 100, cy + 280); c.closePath(); }, lin(cx - 100, 0, cx + 100, 0, [[0, '#8a4a28'], [.5, '#a86036'], [1, '#6a3820']]), { dir: 90, group: 'clkCase', maxR: 9 });
  R.fill(E(cx, cy, CLOCK.r + 14, CLOCK.r + 14), '#c89438', { maxR: 5, group: 'clkRim' });
  R.fill(E(cx, cy, CLOCK.r, CLOCK.r), rad(cx - 20, cy - 20, 5, 100, [[0, '#fff8e4'], [1, '#e8d8b0']]), { dir: 'edge', fallback: 0, group: 'clkFace', maxR: 8, detail: .8 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 - Math.PI / 2, r1 = CLOCK.r - 12, r2 = CLOCK.r - (i % 3 ? 22 : 30); R.line(c => { c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); }, '#3a2018', i % 3 ? 4 : 7, { maxR: 3, group: 'tk' + i }); }
  R.fill(RR(cx - 62, cy + 120, 124, 130, 10), '#4a2a1a', { dir: 90, group: 'clkWin', maxR: 6 });
  R.fill(E(cx, cy + 205, 36, 36), '#d8a640', { maxR: 4, group: 'pend' });
  R.line(c => { c.moveTo(cx, cy + 122); c.lineTo(cx, cy + 190); }, '#c89438', 6, { dir: 90, maxR: 3, group: 'pendRod' });

  // ---- бра рядом с часами
  R.fill(P([[790, 410], [850, 410], [840, 500], [800, 500]]), '#ffe2a0', { dir: 90, group: 'sconce', maxR: 5 });
  R.fill(P([[770, 400], [870, 400], [850, 380], [790, 380]]), '#3a2418', { dir: 0, group: 'scTop', maxR: 4 });
  R.tint(E(820, 450, 300, 300), rad(820, 450, 10, 300, [[0, 'rgba(255,208,130,.7)'], [1, 'rgba(255,208,130,0)']]));

  // ---- полка с книгами над ёлкой
  R.fill(P([[880, 262], [1520, 262], [1520, 290], [880, 290]]), '#7a4a2a', { dir: 0, group: 'shelf', maxR: 5 });
  const bk = ['#a8322c', '#2e5a78', '#d8a030', '#4a7a4c', '#7a3a6a', '#c8582a', '#2a4a8a'];
  for (let i = 0; i < 14; i++) { const x = 910 + i * 42, h = 70 + (i * 37) % 46; R.fill(P([[x, 262 - h], [x + 34, 262 - h], [x + 34, 262], [x, 262]]), bk[i % bk.length], { dir: 90, group: 'bk' + i, maxR: 5 }); }
  R.line(c => { c.moveTo(880, 296); c.bezierCurveTo(1100, 340, 1300, 340, 1520, 296); }, '#2a6a38', 18, { dir: 0, group: 'garS', maxR: 6 });

  // ---- картина над диваном справа от часов
  R.fill(RR(300, 270, 150, 190, 8), '#d8a640', { dir: 0, group: 'frame', maxR: 5 });
  R.fill(RR(318, 288, 114, 154, 4), lin(0, 288, 0, 442, [[0, '#2a4a8a'], [1, '#e8c890']]), { dir: 0, group: 'pic', maxR: 8 });

  // ---- ёлка
  const tx = TREE.x;
  R.fill(c => { c.moveTo(tx - 150, FLOOR - 15); c.lineTo(tx + 150, FLOOR - 15); c.lineTo(tx + 125, FLOOR - 105); c.lineTo(tx - 125, FLOOR - 105); c.closePath(); }, lin(tx - 150, 0, tx + 150, 0, [[0, '#a05e2c'], [1, '#6a3a1c']]), { dir: 90, group: 'tub', maxR: 8 });
  const tier = (apexY, baseY, hw, k, c1, c2) => R.fill(c => { c.moveTo(tx, apexY); c.bezierCurveTo(tx - hw * .35, apexY + (baseY - apexY) * .5, tx - hw * .85, baseY - 30, tx - hw, baseY); c.quadraticCurveTo(tx, baseY + 30, tx + hw, baseY); c.bezierCurveTo(tx + hw * .85, baseY - 30, tx + hw * .35, apexY + (baseY - apexY) * .5, tx, apexY); c.closePath(); }, lin(tx - hw, 0, tx + hw, 0, [[0, c1], [.5, c2], [1, '#143a24']]), { dir: { radial: [tx, apexY - 60], off: 90 }, group: 'tier' + k, maxR: 16, hgt: 1.3, detail: .9 });
  tier(780, 1010, 280, 3, '#2a7a46', '#1c5a34'); tier(600, 820, 215, 2, '#34894e', '#206a3c'); tier(TREE.top, 650, 150, 1, '#3e9a58', '#26763f');
  // гирлянда золотая и статические шарики
  for (const [y, hw, sag] of [[560, 130, 34], [700, 190, 42], [880, 250, 50]]) R.line(c => { c.moveTo(tx - hw, y); c.quadraticCurveTo(tx, y + sag * 2, tx + hw, y - 14); }, '#e8c050', 9, { dir: 0, group: 'gl' + y, maxR: 5 });
  const balls = [[tx - 70, 520, '#d8302a'], [tx + 60, 590, '#f0c040'], [tx - 120, 740, '#2e62c0'], [tx + 130, 730, '#d8302a'], [tx - 40, 820, '#f0c040'], [tx + 190, 900, '#2e62c0'], [tx - 210, 940, '#d8302a'], [tx + 40, 960, '#e8a8c0'], [tx - 140, 600, '#f0c040'], [tx + 100, 470, '#2e62c0']];
  balls.forEach(([x, y, c], i) => { R.fill(E(x, y, 22, 22), c, { maxR: 4, group: 'ba' + i }); R.fill(E(x - 7, y - 8, 6, 6), 'rgba(255,255,255,.8)', { maxR: 2, group: 'bh' + i }); });
  // подарки под ёлкой
  R.fill(RR(tx + 200, FLOOR - 70, 100, 70, 4), '#c8302c', { dir: 0, group: 'g1', maxR: 5 }); R.fill(P([[tx + 244, FLOOR - 70], [tx + 256, FLOOR - 70], [tx + 256, FLOOR], [tx + 244, FLOOR]]), '#f0d070', { dir: 90, group: 'g1r', maxR: 3 });
  R.fill(RR(tx + 290, FLOOR - 50, 80, 50, 4), '#2e62c0', { dir: 0, group: 'g2', maxR: 5 });

  // ---- комод и зеркало
  R.fill(RR(2060, 860, 460, 275, 10), lin(0, 860, 0, FLOOR, [[0, '#8a5230'], [1, '#5a301c']]), { dir: 90, group: 'dresser', maxR: 12 });
  for (const y of [905, 990, 1070]) R.fill(RR(2090, y, 400, 68, 8), '#6a3a22', { dir: 0, group: 'dr' + y, maxR: 6 });
  for (const y of [938, 1022, 1102]) R.fill(E(2290, y, 12, 12), '#e0b050', { maxR: 3, group: 'kn' + y });
  const [mx, my] = MIRROR.c;
  R.fill(E(mx, my, MIRROR.rx + 26, MIRROR.ry + 26), lin(mx - 170, 0, mx + 170, 0, [[0, '#e8c050'], [1, '#a8782c']]), { dir: 'edge', fallback: 90, group: 'mrim', maxR: 8 });
  R.fill(E(mx, my, MIRROR.rx, MIRROR.ry), rad(mx - 40, my - 60, 10, 240, [[0, '#f2ecd8'], [.6, '#c8b4a4'], [1, '#8a7a88']]), { dir: -20, fallback: -20, group: 'mglass', maxR: 18, detail: 1.5 });
  // лампа на комоде
  R.fill(P([[2112, 800], [2172, 800], [2190, 740], [2094, 740]]), '#ffd890', { dir: 90, group: 'lampShade', maxR: 5 });
  R.fill(P([[2136, 800], [2148, 800], [2148, 860], [2136, 860]]), '#3a2418', { dir: 90, group: 'lampStem', maxR: 3 });
  R.tint(E(2142, 760, 340, 300), rad(2142, 760, 10, 340, [[0, 'rgba(255,200,120,.65)'], [1, 'rgba(255,200,120,0)']]));
  // косметика на комоде
  R.fill(RR(2220, 828, 34, 32, 4), '#d8a0b8', { maxR: 4, group: 'cos1' }); R.fill(RR(2270, 818, 22, 42, 4), '#2a1a20', { maxR: 4, group: 'cos2' }); R.fill(RR(2310, 832, 54, 28, 8), '#f0e0c8', { maxR: 4, group: 'cos3' });
}

export function drawSofa(R) {
  const L = (path, fill, props) => R.fill(c => { c.save(); c.translate(40, 380); path(c); c.restore(); }, fill, props);
  // ножки
  for (const [x, k] of [[40, 1], [140, 2], [560, 3], [650, 4]]) L(P([[x, -60], [x + 36, -60], [x + 28, 0], [x + 6, 0]]), '#6a3a1c', { dir: 90, group: 'lg' + k, maxR: 4 });
  // сиденье + низ
  L(RR(0, -190, 690, 132, 20), lin(0, -190, 0, -58, [[0, '#3c8080'], [1, '#235454']]), { dir: 0, group: 'seat', maxR: 16, hgt: 1.2 });
  // спинка
  L(RR(30, -350, 630, 190, 36), lin(0, -350, 0, -160, [[0, '#4a9690'], [1, '#2c6a68']]), { dir: 0, fallback: 0, group: 'back', maxR: 16, hgt: 1.2 });
  // подлокотники
  L(RR(-20, -270, 96, 214, 40), lin(-20, 0, 76, 0, [[0, '#3c8582'], [1, '#235a58']]), { dir: 90, group: 'armL', maxR: 12, hgt: 1.2 });
  L(RR(614, -270, 96, 214, 40), lin(614, 0, 710, 0, [[0, '#2f7270'], [1, '#1f4c4c']]), { dir: 90, group: 'armR', maxR: 12, hgt: 1.2 });
  // подушка и плед
  L(c => { c.save(); c.translate(250, -250); c.rotate(-.12); c.roundRect(-80, -62, 160, 124, 22); c.restore(); }, lin(170, -310, 330, -190, [[0, '#f0bc40'], [1, '#c88820']]), { dir: 30, group: 'pillow', maxR: 9 });
  L(c => { c.moveTo(-14, -300); c.lineTo(190, -290); c.bezierCurveTo(230, -200, 190, -120, 200, -64); c.lineTo(-10, -80); c.closePath(); }, '#b43a32', { dir: 80, group: 'plaid', maxR: 11 });
  for (const x of [20, 70, 120, 170]) R.tint(c => { c.save(); c.translate(40, 380); c.beginPath(); c.rect(x, -300, 14, 240); c.restore(); }, 'rgba(240,220,170,.65)');
  for (const y of [-260, -200, -140]) R.tint(c => { c.save(); c.translate(40, 380); c.beginPath(); c.rect(-14, y, 214, 12); c.restore(); }, 'rgba(240,220,170,.55)');
  // заплатка
  L(RR(480, -170, 60, 50, 4), '#c8783a', { dir: 20, group: 'patch', maxR: 5 });
}

export function buildRoom(seed = 5) {
  const R = new Ref(RW, RH, .5); drawRoom(R);
  const st = paintRef(R, { R: [44, 22, 11, 5.5, 3], T: 12, seed });
  return { strokes: st, ref: R };
}
export function buildSofa(seed = 9) {
  const R = new Ref(800, 460, 1); drawSofa(R);
  const st = paintRef(R, { R: [30, 15, 8, 4, 2.4], T: 11, seed });
  const a = st.a; for (let i = 0; i < st.n; i++) { a[i * 20] -= 40; a[i * 20 + 1] -= 380; }   // локальные координаты: начало = левый низ дивана
  return { strokes: st, ref: R };
}
export const SOFA_W = 800, SOFA_H = 460, SOFA_OX = 40, SOFA_OY = 380;
