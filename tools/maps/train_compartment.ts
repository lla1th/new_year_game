import { rect, type MapSpec } from '../mapSpec.ts';

/** Экспресс: купе Брюзгина (`docs/WORLD_MAP.md` §3 (6b)). Разметка — по close_compartment. */
const spec: MapSpec = {
  levelId: 'STATION', background: 'close_compartment', pixelArt: false, footsteps: 'floor', music: 'mus_mystery',
  walkable: [rect(150, 930, 1650, 120)],
  hotspots: [
    { id: 'tea', shape: rect(240, 130, 600, 520), approach: { x: 560, y: 980 }, facing: 'ul', cursor: 'eye' },
    { id: 'pillow', shape: rect(1330, 590, 560, 330), approach: { x: 1560, y: 990 }, facing: 'ur', cursor: 'hand' },
    { id: 'bryuzgin', shape: rect(950, 270, 400, 770), approach: { x: 1000, y: 1000 }, facing: 'ur', cursor: 'talk' },
    { id: 'stain', shape: rect(1100, 520, 110, 100), approach: { x: 1000, y: 1000 }, facing: 'ur', cursor: 'eye' },
    { id: 'boots', shape: rect(1020, 980, 260, 70), approach: { x: 1000, y: 1020 }, facing: 'ur', cursor: 'eye' },
    { id: 'to_corridor', shape: rect(0, 700, 130, 350), approach: { x: 200, y: 990 }, facing: 'dl', cursor: 'exit' },
  ],
  points: { spawn: { x: 300, y: 990 }, spitz_spawn: { x: 230, y: 1010 } },
  sprites: [
    { name: 'bryuzgin', anim: 'bryuzgin_gifts_sit', ambient: 'ambient.bryuzgin_gifts_sit', texture: 'bryuzgin_body', pos: { x: 1150, y: 1040 }, depthY: 1040, scale: 2.3, frozenUntil: 'EXPRESS_BRYUZGIN_THAWED', hideIf: 'EXPRESS_BRYUZGIN_THAWED' },
    { name: 'bryuzgin_thawed', anim: 'bryuzgin_gifts_sit', ambient: 'ambient.bryuzgin_gifts_sit', speaker: 'bryuzgin', texture: 'bryuzgin_body_gifts', pos: { x: 1150, y: 1040 }, depthY: 1040, scale: 2.3, showIf: 'EXPRESS_BRYUZGIN_THAWED' },
  ],
};
export default { file: 'train_compartment', spec };
