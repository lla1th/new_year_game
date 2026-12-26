import { defineScreen, sceneObject } from '../../game/scene/define';
import { encounter } from '../town';
import type { ScreenGame } from '../../game/scene/types';

/*
 * Пещера — убежище Василисы (`docs/WORLD_MAP.md` §3 (9)). Головоломок нет, только разговор.
 * `at` — подошвы в пикселях; `click`, `approach` — смещения от `at`.
 */

/** Ксюша берёт Василису на руки, слёзы размораживают, разговор, детали Часов, в Часовую башню к механизму (`docs/CASE_FILE.md` §7). */
async function hug(g: ScreenGame): Promise<void> {
  if (g.has('CAVE_PLAN_READ') && g.has('CAVE_PICTURES_READ')) await g.say('ksyusha', 'cave.promise');
  await g.say('ksyusha', 'cave_hug.1');
  await g.cutscene('vasilisa_thaw');
  g.set('CAVE_DONE');
  await g.say('ksyusha', 'cave_hug.2');
  await g.dialog('cave_talk');
  if (g.has('SQUARE_POND_INVITED')) await g.dialog('cave_invite');
  await g.run([{ givePart: 'PART_SPRING' }, { givePart: 'PART_GEAR' }, { givePart: 'PART_HANDS' }]);
  g.checkpoint();
  await g.goto('CHAPEL', 'tower');
}

export default defineScreen({
  id: 'cave', district: 'CAVE',
  background: 'bg_cave', footsteps: 'floor', music: 'mus_cave',
  depthScale: { stops: [[740, 0.7], [930, 0.96], [1060, 1.02]] },
  walkable: [[[100, 740], [280, 750], [415, 838], [1730, 838], [1720, 1060], [100, 1060]]],
  blockers: [[[790, 760], [1220, 760], [1220, 859], [790, 859]]],
  points: { spawn: [320, 900], spitz_spawn: [160, 930], hug_floor: [865, 945], vasilisa_after_hug: [1049, 945] },
  objects: {
    sack: sceneObject({
      at: [542, 754], sprite: { texture: 'prop_clock_parts_sack' },
      click: { size: [258, 224] }, approach: { at: [18, 146], face: 'ul' }, cursor: 'eye',
      onInspect: g => g.say('ksyusha', g.has('CAVE_DONE') ? 'cave.sack.empty' : 'cave.sack.inspect'),
    }),
    board: sceneObject({
      at: [1573, 610], scale: 0.72, sprite: { texture: 'prop_plan_board' },
      click: { size: [386, 340] }, approach: { at: [-173, 270], face: 'ur' }, cursor: 'eye',
      async onInspect(g) {
        await g.say('ksyusha', 'cave.board.inspect');
        if (!g.has('CAVE_DONE')) await encounter(g, 'CAVE_PLAN_READ');
      },
    }),
    drawing: sceneObject({
      at: [1557, 720], scale: 0.36, sprite: { texture: 'prop_drawing_keeper' },
      click: { size: [245, 110], offset: [63.5, 0] }, approach: { at: [-37, 200], face: 'ur' }, cursor: 'eye',
      async onInspect(g) {
        await g.say('ksyusha', 'cave.drawing.inspect');
        if (!g.has('CAVE_DONE')) await encounter(g, 'CAVE_PICTURES_READ');
      },
    }),
    kitten_drawing: sceneObject({ at: [1678, 720], scale: 0.36, sprite: { texture: 'vasilisa_kitten_drawing' } }),
    vasilisa: sceneObject({
      // Крупнее рисунка: замёрзший клубок — главная цель главы, его должно быть видно с порога. Проснувшись,
      // кошка остаётся в той же пропорции к Ксюше, что на общем кадре праздника.
      at: [1040, 777], scale: 1.35, sprite: { texture: 'vasilisa_frozen', ambient: 'ambient.vasilisa' }, frozen: { until: 'CAVE_DONE' },
      click: { size: [168, 120], offset: [4, 9] }, approach: { at: [-215, 98], face: 'ur' }, cursor: 'talk',
      async onUse(g) {
        if (g.has('CAVE_DONE')) await g.say('vasilisa', 'cave.vasilisa.after');
        else await hug(g);
      },
      onInspect: g => g.say('ksyusha', g.has('CAVE_DONE') ? 'cave.vasilisa.awake' : 'cave.vasilisa.inspect'),
    }),
    to_forest: sceneObject({
      at: [130, 810], approach: { at: [90, 50], face: 'dl' }, cursor: 'exit',
      click: { absolute: true, shape: [[0, 888], [0, 288], [140, 342], [258, 431], [325, 555], [342, 750], [362, 888]] },
      exit: { to: { district: 'FOREST' }, side: 'left' },
    }),
  },
});
