import { rect, type MapSpec } from '../mapSpec.ts';

/** Экспресс: спальное купе Брюзгина. Проход вдоль кровати и порог слева. */
const spec: MapSpec = {
  levelId: 'STATION', background: 'close_compartment', pixelArt: false, footsteps: 'floor', music: 'mus_mystery',
  backgroundIf: { flag: 'EXPRESS_BRYUZGIN_THAWED', key: 'close_compartment_thawed' },
  depthScale: { stops: [[850, 0.96], [930, 1.14], [1050, 1.27]] },
  walkable: [rect(70, 870, 1770, 180), rect(60, 827, 125, 70)],
  hotspots: [
    { id: 'tea', shape: rect(470, 340, 285, 226), approach: { x: 650, y: 911 }, facing: 'ur', cursor: 'eye' },
    { id: 'saucer', shape: rect(625, 567, 164, 111), approach: { x: 697, y: 911 }, facing: 'ur', cursor: 'eye' },
    { id: 'napkin', shape: rect(477, 574, 112, 108), approach: { x: 532, y: 911 }, facing: 'ur', cursor: 'eye' },
    { id: 'dinner_ticket', shape: rect(798, 601, 77, 66), approach: { x: 812, y: 911 }, facing: 'ul', cursor: 'eye' },
    { id: 'pillow', shape: rect(1744, 482, 101, 135), approach: { x: 1720, y: 911 }, facing: 'ur', cursor: 'hand' },
    { id: 'bryuzgin', shape: rect(1114, 450, 628, 184), approach: { x: 1035, y: 920 }, facing: 'ur', cursor: 'talk', hiddenIf: 'EXPRESS_VERDICT' },
    { id: 'watch_case', shape: rect(1587, 561, 113, 111), approach: { x: 1640, y: 910 }, facing: 'ul', cursor: 'eye' },
    { id: 'earplug_packet', shape: rect(1735, 624, 95, 92), approach: { x: 1760, y: 910 }, facing: 'ur', cursor: 'eye' },
    { id: 'slippers', shape: rect(1086, 742, 199, 128), approach: { x: 1183, y: 935 }, facing: 'ul', cursor: 'eye' },
    { id: 'stain', shape: rect(1471, 494, 105, 61), approach: { x: 1500, y: 911 }, facing: 'ur', cursor: 'eye', hiddenIf: 'EXPRESS_VERDICT' },
    { id: 'to_corridor', shape: rect(49, 200, 257, 650), approach: { x: 125, y: 854 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 357, y: 980 }, spitz_spawn: { x: 253, y: 1014 }, discovery_guide: { x: 843, y: 899 } },
  sprites: [
    // Брюзгин (лежит)
    { name: 'bryuzgin', texture: 'bryuzgin_lying', pos: { x: 1430, y: 635 }, depthY: 858, frozenUntil: 'EXPRESS_BRYUZGIN_THAWED', hideIf: 'EXPRESS_VERDICT' },
    // Салфетка
    { name: 'napkin', texture: 'train_napkin', pos: { x: 532, y: 653 }, depthY: 796 },
    // Блюдце с заказом чая
    { name: 'saucer', texture: 'train_tea_order', pos: { x: 758, y: 674 }, depthY: 802 },
    // Футляр для часов
    { name: 'watch_case', texture: 'train_watch_case', pos: { x: 1643, y: 650 }, depthY: 860 },
    // Упаковка берушей
    { name: 'earplug_packet', texture: 'train_earplug_packet', pos: { x: 1782, y: 700 }, depthY: 860 },
    // Тапочки
    { name: 'slippers', texture: 'train_slippers', pos: { x: 1181, y: 858 } },
    // Талон на ужин
    { name: 'dinner_ticket', texture: 'train_dinner_ticket', pos: { x: 830, y: 650 }, depthY: 804 },
  ],
};
export default { file: 'train_compartment', spec };
