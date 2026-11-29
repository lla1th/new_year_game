import { rect, type MapSpec } from '../mapSpec.ts';

/** Центральная площадь — хаб (`docs/WORLD_MAP.md` §3 (3)); ворота — край площади (WM-1). */
const spec: MapSpec = {
  levelId: 'SQUARE', background: 'bg_square', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  walkable: [rect(40, 640, 1840, 400)],
  blockers: [rect(840, 640, 260, 60)],   // основание ёлки
  hotspots: [
    { id: 'tree', shape: rect(800, 120, 340, 560), approach: { x: 760, y: 780 }, facing: 'ur', cursor: 'eye' },
    { id: 'sveta', shape: rect(1140, 480, 120, 240), approach: { x: 1200, y: 800 }, facing: 'ul', cursor: 'eye' },
    { id: 'snowman', shape: rect(380, 480, 160, 240), approach: { x: 460, y: 800 }, facing: 'ul', cursor: 'talk' },
    { id: 'bench', shape: rect(560, 600, 220, 100), approach: { x: 670, y: 780 }, facing: 'ur', cursor: 'hand' },
    { id: 'penguin', shape: rect(1320, 520, 110, 200), approach: { x: 1375, y: 800 }, facing: 'ur', cursor: 'talk' },
    { id: 'crow', shape: rect(1480, 500, 110, 200), approach: { x: 1535, y: 800 }, facing: 'ur', cursor: 'talk' },
    { id: 'to_home', shape: rect(40, 360, 140, 320), approach: { x: 140, y: 820 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_chapel', shape: rect(220, 160, 220, 300), approach: { x: 330, y: 760 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_fair', shape: rect(1760, 360, 160, 320), approach: { x: 1780, y: 820 }, facing: 'ur', cursor: 'exit' },
    { id: 'to_factory', shape: rect(1620, 760, 260, 260), approach: { x: 1700, y: 920 }, facing: 'ur', cursor: 'exit' },
    { id: 'gate', shape: rect(1160, 120, 240, 300), approach: { x: 1280, y: 740 }, facing: 'ur', cursor: 'exit' },
  ],
  points: { spawn: { x: 300, y: 860 }, spitz_spawn: { x: 380, y: 900 } },
  sprites: [
    { name: 'sveta', texture: 'sveta_idle', pos: { x: 1200, y: 720 }, depthY: 721, frozenUntil: 'SVETA_THAWED' },
    { name: 'snowman', texture: 'snowman_idle', pos: { x: 460, y: 720 }, depthY: 721 },
    { name: 'penguin', texture: 'penguin_idle', pos: { x: 1375, y: 720 }, depthY: 721 },
    { name: 'crow', texture: 'crow_idle', pos: { x: 1535, y: 700 }, depthY: 701 },
  ],
};
export default { file: 'square', spec };
