import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Экспресс: купе Брюзгина (`docs/WORLD_MAP.md` §3 (6b)). Фон `close_compartment_t23.png`.
 * Опоры (ART_BIBLE T23): Брюзгин у окна — подошвы (1015, 899); с подарками на откидном сиденье — подошвы (1482, 890);
 * чашка (770, 588), ботинки (704, 882), подушка (1569, 625); порог двери в коридор (426, 885); Ксюша идёт по Y≈995.
 */
const spec: MapSpec = {
  levelId: 'STATION', background: 'close_compartment', pixelArt: false, footsteps: 'floor', music: 'mus_mystery',
  depthScale: { stops: [[880, 0.84], [995, 0.96], [1060, 1]] },
  walkable: [rect(250, 930, 1550, 130), rect(320, 885, 170, 65)],
  blockers: [rect(495, 910, 230, 43), rect(1635, 900, 225, 75)],
  hotspots: [
    { id: 'tea', shape: rect(640, 480, 260, 230), approach: { x: 790, y: 960 }, facing: 'ul', cursor: 'eye' },
    { id: 'pillow', shape: rect(1460, 520, 220, 200), approach: { x: 1580, y: 970 }, facing: 'ur', cursor: 'hand' },
    { id: 'bryuzgin', shape: rect(900, 520, 240, 390), approach: { x: 1050, y: 980 }, facing: 'ur', cursor: 'talk' },
    { id: 'stain', shape: rect(1160, 700, 110, 100), approach: { x: 1050, y: 980 }, facing: 'ur', cursor: 'eye' },
    { id: 'boots', shape: rect(620, 840, 200, 90), approach: { x: 700, y: 985 }, facing: 'ul', cursor: 'eye' },
    { id: 'to_corridor', shape: rect(250, 380, 240, 520), approach: { x: 426, y: 915 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 500, y: 995 }, spitz_spawn: { x: 400, y: 1020 } },
  sprites: [
    { name: 'bryuzgin', anim: 'bryuzgin_gifts_sit', ambient: 'ambient.bryuzgin_gifts_sit', texture: 'bryuzgin_body', pos: { x: 1015, y: 899 }, depthY: 899, frozenUntil: 'EXPRESS_BRYUZGIN_THAWED', hideIf: 'EXPRESS_BRYUZGIN_THAWED' },
    { name: 'bryuzgin_thawed', anim: 'bryuzgin_gifts_sit', ambient: 'ambient.bryuzgin_gifts_sit', speaker: 'bryuzgin', texture: 'bryuzgin_body_gifts', pos: { x: 1482, y: 890 }, depthY: 890, showIf: 'EXPRESS_BRYUZGIN_THAWED' },
  ],
};
export default { file: 'train_compartment', spec };
