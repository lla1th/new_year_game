import { rect, stretchX, type MapSpec } from '../mapSpec.ts';

/** Центральная площадь — хаб (`docs/WORLD_MAP.md` §3 (3)). Разметка — по фону bg_square; ворота — проулок за башней. */
const spec: MapSpec = {
  levelId: 'SQUARE', background: 'bg_square', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  walkable: [rect(40, 720, 1840, 340)],
  hotspots: [
    { id: 'tree', shape: rect(760, 190, 440, 500), approach: { x: 980, y: 780 }, facing: 'ur', cursor: 'eye' },
    { id: 'sveta', shape: rect(1180, 360, 170, 440), approach: { x: 1180, y: 860 }, facing: 'ur', cursor: 'eye' },
    { id: 'snowman', shape: rect(330, 520, 180, 330), approach: { x: 540, y: 880 }, facing: 'ul', cursor: 'talk' },
    { id: 'penguin', shape: rect(1400, 660, 120, 230), approach: { x: 1360, y: 930 }, facing: 'ur', cursor: 'talk' },
    { id: 'crow', shape: rect(1610, 700, 110, 170), approach: { x: 1580, y: 930 }, facing: 'ur', cursor: 'talk' },
    { id: 'bench', shape: rect(1780, 930, 140, 150), approach: { x: 1720, y: 990 }, facing: 'ur', cursor: 'hand' },
    { id: 'to_chapel', shape: rect(1310, 470, 210, 210), approach: { x: 1400, y: 740 }, facing: 'ur', cursor: 'exit' },
    { id: 'to_factory', shape: rect(580, 540, 170, 150), approach: { x: 660, y: 740 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_home', shape: rect(0, 700, 90, 330), approach: { x: 110, y: 860 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_fair', shape: rect(1840, 700, 80, 220), approach: { x: 1800, y: 800 }, facing: 'ur', cursor: 'exit' },
    { id: 'gate', shape: rect(1525, 540, 110, 150), approach: { x: 1580, y: 740 }, facing: 'ur', cursor: 'exit' },
  ],
  points: { spawn: { x: 300, y: 900 }, spitz_spawn: { x: 380, y: 940 } },
  sprites: [
    { name: 'sveta', texture: 'sveta_body', pos: { x: 1265, y: 800 }, depthY: 800, frozenUntil: 'SVETA_THAWED', flip: true, ambient: 'ambient.sveta' },
    { name: 'snowman', anim: 'snowman_sweep', ambient: 'ambient.snowman_sweep', canTurn: true, texture: 'snowman_body', pos: { x: 420, y: 850 }, depthY: 850, hideIf: 'FAIR_SNOWMAN_NOSE' },
    { name: 'snowman_cork', anim: 'snowman_cork_admire', ambient: 'ambient.snowman_cork_admire', canTurn: true, speaker: 'snowman', texture: 'snowman_body', pos: { x: 420, y: 850 }, depthY: 850, showIf: 'FAIR_SNOWMAN_NOSE' },
    { name: 'penguin', anim: 'penguin_sort', ambient: 'ambient.penguin_sort', canTurn: true, texture: 'penguin_body', pos: { x: 1460, y: 900 }, depthY: 900, flip: true },
    { name: 'crow', anim: 'crow_shout', ambient: 'ambient.crow_shout', canTurn: true, texture: 'crow_body', pos: { x: 1665, y: 790 }, depthY: 790, flip: true },
    { name: 'gate_closed', texture: 'prop_town_gate_closed', pos: { x: 1580, y: 690 }, depthY: 690, scale: 0.45, hideIf: 'GATES_OPEN' },
    { name: 'gate_open', texture: 'prop_town_gate_open', pos: { x: 1580, y: 690 }, depthY: 690, scale: 0.45, showIf: 'GATES_OPEN' },
    { name: 'tree_star', texture: 'prop_tree_star_lit', pos: { x: 967, y: 206 }, depthY: 206, scale: 0.55, showIf: 'SQUARE_STAR_LIT' },
  ],
};
export default { file: 'square', spec: stretchX(spec, 3840) };
