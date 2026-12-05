import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Ярмарка: задворки (`docs/WORLD_MAP.md` §3 (4b)). Фон `bg_fair_backyard_t23.png` + `fg_fair_backyard_t23.png`.
 * Опоры (ART_BIBLE T23): генератор — низ (438, 704) при 79%; рубильник — центр пластины (618, 535) при 49%;
 * сундук (1020, 658), средний крючок (1020, 505); Ксюша идёт по Y≈895.
 */
const spec: MapSpec = {
  levelId: 'FAIR', background: 'bg_fair_backyard', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  depthScale: { stops: [[800, 0.8], [950, 0.96], [1060, 1.02]] },
  walkable: [rect(145, 840, 1695, 220), rect(260, 780, 465, 80), rect(735, 780, 555, 80)],
  blockers: [[{ x: 130, y: 800 }, { x: 240, y: 800 }, { x: 250, y: 925 }, { x: 145, y: 970 }]],
  hotspots: [
    { id: 'shed', shape: rect(60, 180, 700, 520), approach: { x: 420, y: 880 }, facing: 'ul', cursor: 'hand' },
    { id: 'generator', shape: rect(300, 540, 280, 190), approach: { x: 460, y: 890 }, facing: 'ul', cursor: 'hand' },
    { id: 'lever', shape: rect(570, 470, 100, 130), approach: { x: 660, y: 890 }, facing: 'ul', cursor: 'eye' },
    { id: 'chest', shape: rect(890, 540, 260, 190), approach: { x: 1020, y: 890 }, facing: 'ur', cursor: 'hand' },
    { id: 'hook', shape: rect(970, 430, 100, 100), approach: { x: 1020, y: 890 }, facing: 'ur', cursor: 'hand' },
    { id: 'stage', shape: rect(1310, 260, 520, 480), approach: { x: 1560, y: 890 }, facing: 'ur', cursor: 'eye' },
    { id: 'to_entrance', shape: rect(1760, 700, 160, 320), approach: { x: 1700, y: 900 }, facing: 'ur', cursor: 'exit' },
  ],
  points: { spawn: { x: 1600, y: 920 }, spitz_spawn: { x: 1660, y: 960 } },
  sprites: [
    // Лампочка в сугробе
    { name: 'drift_bulb', texture: 'ITEM_BULB', pos: { x: 445, y: 755 }, scale: 0.45, hideIf: 'FAIR_DRIFT_BULB' },
    // Крюк на стене
    { name: 'wall_hook', texture: 'ITEM_HOOK', pos: { x: 1020, y: 530 }, scale: 0.78, hideIf: 'FAIR_HOOK_TAKEN', hideIfItem: 'ITEM_HOOK' },
    // Генератор
    { name: 'generator', texture: 'anim_generator', pos: { x: 438, y: 704 }, scale: 0.79, showIf: 'FAIR_SHED_DUG' },
    // пластина (618, 535) — центр; спрайт рубильника 80×134 при 49% стоит низом на 33 px ниже центра
    // Рубильник (опущен)
    { name: 'lever', texture: 'prop_lever_down', pos: { x: 618, y: 568 }, scale: 0.49, showIf: 'FAIR_SHED_DUG', hideIf: 'FAIR_LIT' },
    // Лопата в сугробе
    { name: 'shovel_in_drift', texture: 'prop_shovel_in_drift', pos: { x: 300, y: 900 }, showIf: 'FAIR_SHED_DUG' },
    // Рубильник (поднят)
    { name: 'lever_up', texture: 'prop_lever_up', pos: { x: 618, y: 568 }, scale: 0.49, showIf: 'FAIR_LIT' },
  ],
};
export default { file: 'fair_backyard', spec };
