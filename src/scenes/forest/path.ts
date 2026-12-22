import { defineScreen, sceneObject } from '../../game/scene/define';
import type { ScreenGame } from '../../game/scene/types';

/*
 * Тёмный лес (`docs/WORLD_MAP.md` §3 (8)): три развилки. Верная дорога — справа, слева, прямо; её находят по следам
 * на снегу после зова «Василиса!» (`call`). Неверная — «мы тут уже были», без сброса развилки.
 * `at` — подошвы в пикселях; `click`, `approach` — смещения от `at`.
 */

/** Верная дорога: затемнение (перезаход на экран), следующая развилка, нужен новый зов. */
async function advance(g: ScreenGame, flag: 'FOREST_FORK_1' | 'FOREST_FORK_2'): Promise<void> {
  g.clear('FOREST_HEARD');
  g.set(flag);
  await g.goto('FOREST', 'path');
}

/** Третий зов: мяуканье из пещеры, записка М4, тропа открыта (`docs/GAMEPLAY.md` §12б). */
async function thirdCall(g: ScreenGame): Promise<void> {
  g.sfx('sfx_meow');
  await g.say('spitz', 'forest.call.3b');
  g.set('CAVE_FOUND');
  await g.note('NOTE_M4');
  await g.say('ksyusha', 'forest.call.found');
  g.checkpoint();
}

/** Дорога: нужен зов (`FOREST_HEARD`); верная ветка двигает развилку, неверная — «мы тут уже были». */
const road = (right: (g: ScreenGame) => Promise<void>) => async (g: ScreenGame) => {
  if (g.has('CAVE_DONE')) return g.say('ksyusha', 'forest.call.rescued');
  if (g.has('CAVE_FOUND')) return g.say('ksyusha', 'forest.call.after');
  if (!g.has('FOREST_HEARD')) return g.say('ksyusha', 'forest.echo.first');
  await right(g);
};

/** Зов: эхо отвечает со всех сторон. Дорогу показывают следы под снегом (P-ECHO-n), дальше Ксюша идёт сама. */
async function follow(g: ScreenGame, n: 1 | 2 | 3, side: 'left' | 'ahead' | 'right', go: (g: ScreenGame) => Promise<void>): Promise<void> {
  if (!g.has('FOREST_HEARD')) {   // уже найденная тропа — из старого сохранения
    await g.say('ksyusha', `forest.call.${n}`);
    g.sfx('sfx_meow');
    if (n === 1) await g.say('ksyusha', 'forest.call.everywhere');
    if (!await g.openPuzzle(`P-ECHO-${n}`)) return;
    g.set('FOREST_HEARD');
  }
  await g.play(`snow_${side}`);
  await g.say('ksyusha', `forest.echo.${n}`);
  await go(g);
}

const wrong = (g: ScreenGame) => g.say('ksyusha', 'forest.echo.wrong');
// Нет зова — стрелка вниз по центру зоны, как раньше у зон без контура на фоне.
const downArrow = (h: number) => ({ mode: { arrow: [0, -h / 2] as [number, number], dir: 'down' as const } });

export default defineScreen({
  id: 'path', district: 'FOREST',
  background: 'bg_forest', footsteps: 'snow', music: 'mus_forest',
  depthScale: { stops: [[650, 0.48], [900, 0.86], [1060, 1.02]] },
  walkable: [
    [[100, 880], [1810, 880], [1810, 932], [1580, 1060], [100, 1060]],
    [[60, 740], [260, 740], [260, 900], [60, 900]],
    [[380, 680], [540, 680], [640, 900], [260, 900]],
    [[880, 650], [1020, 650], [1100, 900], [800, 900]],
    [[1400, 680], [1550, 680], [1620, 900], [1260, 900]],
  ],
  blockers: [[[55, 805], [122, 805], [122, 938], [55, 938]]],
  points: { spawn: [260, 920], spitz_spawn: [190, 950], snow_left: [300, 260], snow_ahead: [950, 257], snow_right: [1660, 280] },
  arrivals: { cave: { ksyusha: [1750, 918], spitz: [1680, 932] } },
  async onEnter(g) {
    if (!g.has('FOREST_FORK_1')) await g.dialog('forest_enter');
  },
  objects: {
    call: sceneObject({
      at: [900, 960], click: { size: [400, 200] }, approach: { at: [-1, 0], face: 'ur' }, cursor: 'talk',
      highlight: downArrow(200),
      async onUse(g) {
        if (g.has('CAVE_DONE')) await g.say('ksyusha', 'forest.call.rescued');
        else if (g.has('CAVE_FOUND')) await g.say('ksyusha', 'forest.call.after');
        else if (g.has('FOREST_FORK_2')) await follow(g, 3, 'ahead', thirdCall);
        else if (g.has('FOREST_FORK_1')) await follow(g, 2, 'left', g => advance(g, 'FOREST_FORK_2'));
        else await follow(g, 1, 'right', g => advance(g, 'FOREST_FORK_1'));
      },
    }),
    path_left: sceneObject({
      at: [460, 700], click: { size: [450, 470], offset: [3, 54] }, approach: { at: [0, -10], face: 'ul' }, cursor: 'hand', highlight: downArrow(400),
      onUse: road(async g => {
        if (!g.has('FOREST_FORK_1') || g.has('FOREST_FORK_2')) await wrong(g);
        else await advance(g, 'FOREST_FORK_2');
      }),
    }),
    path_ahead: sceneObject({
      at: [950, 650], click: { size: [380, 520], offset: [0, 104] }, approach: { at: [0, 20], face: 'ur' }, cursor: 'hand', highlight: downArrow(400),
      onUse: road(async g => { if (g.has('FOREST_FORK_2')) await thirdCall(g); else await wrong(g); }),
    }),
    path_right: sceneObject({
      at: [1470, 680], click: { size: [430, 500], offset: [10, 78] }, approach: { at: [-30, 10], face: 'ur' }, cursor: 'hand', highlight: downArrow(400),
      onUse: road(async g => { if (g.has('FOREST_FORK_1')) await wrong(g); else await advance(g, 'FOREST_FORK_1'); }),
    }),
    to_cave: sceneObject({
      at: [1850, 1020], approach: { at: [-90, -100], face: 'ur' }, cursor: 'exit',
      click: { absolute: true, shape: [[1730, 1020], [1720, 830], [1760, 627], [1710, 501], [1920, 474], [1920, 1020]] },
      exit: { to: { district: 'CAVE' }, side: 'right', when: 'CAVE_FOUND' },
      async onUse(g) {
        if (g.has('CAVE_FOUND')) await g.goto('CAVE');
        else await g.say('ksyusha', 'forest.cave.locked');
      },
    }),
    to_square: sceneObject({
      at: [100, 980], click: { size: [229, 556], offset: [14.5, 16] }, approach: { at: [40, -180], face: 'ul' }, cursor: 'exit',
      exit: { to: { district: 'SQUARE', screen: 'gate' }, side: 'left' },
    }),
  },
});
