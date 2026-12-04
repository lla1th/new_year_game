import { rect, type MapSpec } from '../mapSpec.ts';

/** Экспресс: спальное купе Брюзгина. Проход вдоль кровати и порог слева. */
const spec: MapSpec = {
  levelId: 'STATION', background: 'close_compartment', pixelArt: false, footsteps: 'floor', music: 'mus_mystery',
  backgroundIf: { flag: 'EXPRESS_BRYUZGIN_THAWED', key: 'close_compartment_thawed' },
  depthScale: { stops: [[850, 0.96], [930, 1.14], [1050, 1.27]] },
  walkable: [rect(70, 870, 1770, 180), rect(60, 827, 125, 70)],
  hotspots: [
    { id: 'tea', shape: rect(465, 355, 310, 302), approach: { x: 650, y: 911 }, facing: 'ur', cursor: 'eye' },
    { id: 'pillow', shape: rect(1744, 482, 101, 135), approach: { x: 1720, y: 911 }, facing: 'ur', cursor: 'hand' },
    { id: 'bryuzgin', shape: rect(1114, 450, 628, 184), approach: { x: 1410, y: 911 }, facing: 'ur', cursor: 'eye', hiddenIf: 'EXPRESS_VERDICT' },
    { id: 'stain', shape: rect(1471, 494, 105, 61), approach: { x: 1500, y: 911 }, facing: 'ur', cursor: 'eye', hiddenIf: 'EXPRESS_VERDICT' },
    { id: 'boots', shape: rect(930, 739, 155, 124), approach: { x: 1015, y: 913 }, facing: 'ul', cursor: 'eye' },
    { id: 'to_corridor', shape: rect(49, 200, 257, 650), approach: { x: 125, y: 854 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 357, y: 980 }, spitz_spawn: { x: 253, y: 1014 }, discovery_guide: { x: 843, y: 899 } },
  sprites: [
    { name: 'bryuzgin', texture: 'bryuzgin_lying', pos: { x: 1430, y: 635 }, depthY: 858, frozenUntil: 'EXPRESS_BRYUZGIN_THAWED', hideIf: 'EXPRESS_VERDICT' },
  ],
};
export default { file: 'train_compartment', spec };
