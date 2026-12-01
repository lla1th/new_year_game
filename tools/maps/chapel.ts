import { gridPoint } from '../../src/puzzles/logic/cage.ts';
import { rect, type MapSpec } from '../mapSpec.ts';

/** Сетка коробок для эпизода за шпица: 4 ряда × 6 колонок (точки `box_r<ряд>_c<колонка>`). */
const gridPoints = Object.fromEntries(
  [0, 1, 2, 3].flatMap(r => [0, 1, 2, 3, 4, 5].map(c => [`box_r${r}_c${c}`, gridPoint(r, c)])),
);
const start = (row: number, col: number) => gridPoint(row, col);

/**
 * Часовня у подножия Часовой башни (`docs/WORLD_MAP.md` §3 (2)). Фон `bg_chapel_t23.png` + `fg_chapel_t23.png`.
 * Опоры (ART_BIBLE T23): Тик и Так — кромка полки Y=557, подошвы Y=600, центры X=1460 и 1576; Маятник — подвес под
 * крюком (816, 626); Улитка — низ подушки (1130, 875), масштаб 86%; дверь слева (143, 805), лестница справа (1783, 804).
 */
const spec: MapSpec = {
  levelId: 'CHAPEL', background: 'bg_chapel', pixelArt: false, footsteps: 'floor', music: 'mus_town',
  walkable: [rect(40, 810, 1840, 250)],
  hotspots: [
    { id: 'door', shape: rect(20, 350, 270, 450), approach: { x: 170, y: 870 }, facing: 'ul', cursor: 'exit' },
    { id: 'clock', shape: rect(860, 100, 540, 530), approach: { x: 1130, y: 900 }, facing: 'ur', cursor: 'eye' },
    { id: 'bench', shape: rect(560, 650, 200, 160), approach: { x: 660, y: 900 }, facing: 'ur', cursor: 'eye' },
    { id: 'snail', shape: rect(1020, 700, 220, 190), approach: { x: 960, y: 950 }, facing: 'ur', cursor: 'talk' },
    { id: 'cage', shape: rect(250, 560, 300, 360), approach: { x: 560, y: 950 }, facing: 'ul', cursor: 'eye' },
    { id: 'tik', shape: rect(1400, 450, 120, 150), approach: { x: 1480, y: 900 }, facing: 'ur', cursor: 'talk' },
    { id: 'tak', shape: rect(1520, 450, 120, 150), approach: { x: 1620, y: 900 }, facing: 'ur', cursor: 'talk' },
    { id: 'stairs', shape: rect(1690, 180, 210, 630), approach: { x: 1783, y: 860 }, facing: 'ur', cursor: 'exit' },
    { id: 'stopper', shape: rect(360, 500, 90, 70), approach: { x: 560, y: 950 }, facing: 'ul', cursor: 'hand' },
    { id: 'pendulum', shape: rect(740, 620, 150, 260), approach: { x: 800, y: 940 }, facing: 'ul', cursor: 'talk' },
  ],
  points: { spawn: { x: 300, y: 920 }, spitz_spawn: { x: 380, y: 960 }, ...gridPoints },
  sprites: [
    { name: 'snail', ambient: 'ambient.snail', texture: 'snail_body', pos: { x: 1130, y: 875 }, depthY: 875, flip: true, scale: 0.86 },
    { name: 'tik', anim: 'tik_shelf', ambient: 'ambient.tik_shelf', texture: 'tik', pos: { x: 1460, y: 600 }, depthY: 600 },
    { name: 'tak', anim: 'tak_shelf', ambient: 'ambient.tak_shelf', texture: 'tak', pos: { x: 1576, y: 600 }, depthY: 600 },
    // подвес маятника — (192, 135) в ячейке 384×384, подошвы ячейки на 243 px ниже: y = 626 + 243
    { name: 'pendulum', anim: 'pendulum_swing', ambient: 'ambient.pendulum_swing', texture: 'pendulum', pos: { x: 816, y: 869 }, depthY: 869 },
    { name: 'cage', texture: 'prop_golden_cage_closed', pos: { x: 400, y: 920 }, depthY: 920, scale: 0.55 },
    // Эпизод за шпица: Ксюша в клетке, Тик и Так на крыше, стопор в петле, три коробки из-под часов.
    { name: 'ksyusha_caged', texture: 'ksyusha_caged', pos: { x: 400, y: 900 }, depthY: 905, showIf: 'CHAPEL_CAGED', hideIf: 'CAGE_DONE', speaker: 'ksyusha' },
    { name: 'tik_cage', anim: 'tik_shelf', ambient: 'ambient.tik_shelf', texture: 'tik', pos: { x: 350, y: 520 }, depthY: 930, showIf: 'CHAPEL_CAGED', hideIf: 'CAGE_DONE', speaker: 'tik' },
    { name: 'tak_cage', anim: 'tak_shelf', ambient: 'ambient.tak_shelf', texture: 'tak', pos: { x: 450, y: 520 }, depthY: 930, showIf: 'CHAPEL_CAGED', hideIf: 'CAGE_DONE', speaker: 'tak' },
    { name: 'stopper', texture: 'prop_stopper', pos: { x: 400, y: 560 }, depthY: 560, showIf: 'CHAPEL_CAGED', hideIf: 'CAGE_DONE' },
    { name: 'box_l', texture: 'prop_box_l', pos: start(1, 1), depthY: start(1, 1).y, showIf: 'CHAPEL_CAGED', hideIf: 'CAGE_DONE' },
    { name: 'box_m', texture: 'prop_box_m', pos: start(1, 2), depthY: start(1, 2).y, showIf: 'CHAPEL_CAGED', hideIf: 'CAGE_DONE' },
    { name: 'box_s', texture: 'prop_box_s', pos: start(1, 3), depthY: start(1, 3).y, showIf: 'CHAPEL_CAGED', hideIf: 'CAGE_DONE' },
  ],
};
export default { file: 'chapel', spec };
