import { rect, stretchX, type MapSpec } from '../mapSpec.ts';

/** Ярмарка: вход (`docs/WORLD_MAP.md` §3 (4a)). Разметка — по bg_fair_entrance; после FAIR_LIT — bg_fair_entrance_lit. */
const spec: MapSpec = {
  levelId: 'FAIR', background: 'bg_fair_entrance', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  backgroundIf: { flag: 'FAIR_LIT', key: 'bg_fair_entrance_lit' },
  walkable: [rect(160, 790, 1720, 270), rect(1560, 650, 300, 160)],
  hotspots: [
    { id: 'cocoa_bar', shape: rect(200, 330, 220, 450), approach: { x: 430, y: 880 }, facing: 'ur', cursor: 'eye' },
    { id: 'nika', shape: rect(420, 520, 160, 330), approach: { x: 640, y: 880 }, facing: 'ul', cursor: 'talk' },
    { id: 'gallery', shape: rect(680, 380, 400, 400), approach: { x: 880, y: 880 }, facing: 'ur', cursor: 'eye' },
    { id: 'vendor', shape: rect(1000, 520, 120, 300), approach: { x: 1000, y: 880 }, facing: 'ur', cursor: 'talk' },
    { id: 'blesk', shape: rect(760, 640, 120, 160), approach: { x: 820, y: 880 }, facing: 'ur', cursor: 'talk' },
    { id: 'carousel', shape: rect(1120, 200, 470, 560), approach: { x: 1350, y: 860 }, facing: 'ur', cursor: 'eye' },
    { id: 'to_square', shape: rect(160, 760, 100, 300), approach: { x: 240, y: 920 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_backyard', shape: rect(1620, 360, 260, 330), approach: { x: 1720, y: 700 }, facing: 'ur', cursor: 'exit' },
  ],
  points: { spawn: { x: 360, y: 920 }, spitz_spawn: { x: 300, y: 960 } },
  sprites: [
    { name: 'nika', anim: 'nika_pour', ambient: 'ambient.nika_pour', texture: 'nika_body', pos: { x: 500, y: 850 }, depthY: 850, frozenUntil: 'FAIR_LIT' },
    { name: 'vendor', anim: 'fair_barker_polish', ambient: 'ambient.fair_barker_polish', canTurn: true, texture: 'fair_barker_body', pos: { x: 1060, y: 820 }, depthY: 820, flip: true },
    { name: 'blesk', speaker: 'ball', anim: 'blesk_sulk', ambient: 'ambient.blesk_sulk', canTurn: true, texture: 'blesk_body', pos: { x: 820, y: 800 }, depthY: 800, hideIf: 'FAIR_BLESK_HUNG' },
    { name: 'blesk_hung', speaker: 'ball', anim: 'blesk_hung', ambient: 'ambient.blesk_hung', texture: 'blesk_body', pos: { x: 870, y: 330 }, depthY: 330, showIf: 'FAIR_BLESK_HUNG' },
    { name: 'guest1', anim: 'fair_guest_1_cocoa', texture: 'fair_guest_1_body', pos: { x: 1300, y: 900 }, depthY: 900, showIf: 'FAIR_LIT' },
    { name: 'guest2', anim: 'fair_guest_2_dance', texture: 'fair_guest_2_body', pos: { x: 1480, y: 960 }, depthY: 960, showIf: 'FAIR_LIT', flip: true },
  ],
};
export default { file: 'fair_entrance', spec: stretchX(spec, 2880) };
