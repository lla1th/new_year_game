import { rect, type MapSpec } from '../mapSpec.ts';

/** Ярмарка: задворки (`docs/WORLD_MAP.md` §3 (4b)). Разметка — по bg_fair_backyard. */
const spec: MapSpec = {
  levelId: 'FAIR', background: 'bg_fair_backyard', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  walkable: [rect(200, 780, 1500, 280)],
  hotspots: [
    { id: 'shed', shape: rect(60, 180, 700, 560), approach: { x: 420, y: 840 }, facing: 'ul', cursor: 'hand' },
    { id: 'generator', shape: rect(300, 560, 260, 200), approach: { x: 430, y: 860 }, facing: 'ul', cursor: 'hand' },
    { id: 'lever', shape: rect(560, 480, 120, 120), approach: { x: 620, y: 860 }, facing: 'ul', cursor: 'eye' },
    { id: 'chest', shape: rect(900, 530, 240, 200), approach: { x: 1020, y: 840 }, facing: 'ur', cursor: 'hand' },
    { id: 'hook', shape: rect(1160, 420, 90, 200), approach: { x: 1200, y: 840 }, facing: 'ur', cursor: 'hand' },
    { id: 'stage', shape: rect(1310, 260, 520, 480), approach: { x: 1560, y: 860 }, facing: 'ur', cursor: 'eye' },
    { id: 'to_entrance', shape: rect(1760, 700, 160, 300), approach: { x: 1660, y: 900 }, facing: 'ur', cursor: 'exit' },
  ],
  points: { spawn: { x: 1600, y: 900 }, spitz_spawn: { x: 1660, y: 950 } },
  sprites: [
    { name: 'generator', texture: 'anim_generator', pos: { x: 430, y: 760 }, depthY: 760, scale: 0.9, showIf: 'FAIR_SHED_DUG' },
    { name: 'lever', texture: 'prop_lever_down', pos: { x: 620, y: 600 }, depthY: 600, scale: 0.9, showIf: 'FAIR_SHED_DUG', hideIf: 'FAIR_LIT' },
    { name: 'shovel_in_drift', texture: 'prop_shovel_in_drift', pos: { x: 300, y: 900 }, depthY: 900, showIf: 'FAIR_SHED_DUG' },
    { name: 'lever_up', texture: 'prop_lever_up', pos: { x: 620, y: 600 }, depthY: 600, scale: 0.9, showIf: 'FAIR_LIT' },
  ],
};
export default { file: 'fair_backyard', spec };
