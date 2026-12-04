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
    { id: 'tea', shape: rect(600, 480, 300, 180), approach: { x: 790, y: 960 }, facing: 'ul', cursor: 'eye' },
    { id: 'bryuzgin_thawed', shape: rect(1360, 620, 183, 290), approach: { x: 1410, y: 970 }, facing: 'ur', cursor: 'talk', enabledIf: 'EXPRESS_BRYUZGIN_THAWED' },
    { id: 'pillow', shape: rect(1460, 520, 220, 200), approach: { x: 1580, y: 970 }, facing: 'ur', cursor: 'hand' },
    { id: 'bryuzgin', shape: rect(950, 565, 137, 340), approach: { x: 960, y: 980 }, facing: 'ur', cursor: 'talk', hiddenIf: 'EXPRESS_BRYUZGIN_THAWED' },
    { id: 'stain', shape: rect(1031, 650, 54, 65), approach: { x: 960, y: 980 }, facing: 'ur', cursor: 'eye', hiddenIf: 'EXPRESS_BRYUZGIN_THAWED' },
    { id: 'boots', shape: rect(620, 747, 200, 153), approach: { x: 740, y: 985 }, facing: 'ul', cursor: 'eye' },
    { id: 'to_corridor', shape: rect(250, 380, 240, 520), approach: { x: 426, y: 915 }, facing: 'ul', cursor: 'exit' },
    { id: 'samovarova_guest', shape: rect(795, 670, 145, 242), approach: { x: 784, y: 984 }, facing: 'ur', cursor: 'talk', enabledIf: 'EXPRESS_SOLVED', hiddenIf: 'EXPRESS_GUESTS_LEFT' },
    { id: 'fifa_guest', shape: rect(1105, 725, 155, 227), approach: { x: 1200, y: 993 }, facing: 'ul', cursor: 'talk', enabledIf: 'EXPRESS_SOLVED', hiddenIf: 'EXPRESS_GUESTS_LEFT' },
  ],
  points: { spawn: { x: 500, y: 995 }, spitz_spawn: { x: 400, y: 1020 }, gifts_lookout: { x: 740, y: 985 } },
  sprites: [
    { name: 'bryuzgin', anim: 'bryuzgin_gifts_sit', ambient: 'ambient.bryuzgin_gifts_sit', texture: 'bryuzgin_body', pos: { x: 1015, y: 899 }, depthY: 899, frozenUntil: 'EXPRESS_BRYUZGIN_THAWED', hideIf: 'EXPRESS_BRYUZGIN_THAWED' },
    { name: 'bryuzgin_thawed', anim: 'bryuzgin_gifts_sit', ambient: 'ambient.bryuzgin_gifts_sit', speaker: 'bryuzgin', texture: 'bryuzgin_body_gifts', pos: { x: 1482, y: 890 }, depthY: 890, showIf: 'EXPRESS_BRYUZGIN_THAWED' },
    { name: 'samovarova_guest', anim: 'samovarova_pour', ambient: 'ambient.samovarova_guest', speaker: 'samovarova', texture: 'samovarova_body', pos: { x: 872, y: 919 }, depthY: 919, scale: 0.84, showIf: 'EXPRESS_VERDICT', hideIf: 'EXPRESS_GUESTS_LEFT' },
    { name: 'fifa_guest', anim: 'fifa_sit', ambient: 'ambient.fifa_guest', speaker: 'fifa', texture: 'fifa_body', pos: { x: 1215, y: 948 }, depthY: 948, scale: 0.9, showIf: 'EXPRESS_VERDICT', hideIf: 'EXPRESS_GUESTS_LEFT' },
  ],
};
export default { file: 'train_compartment', spec };
