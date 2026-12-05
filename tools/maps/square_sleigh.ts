import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Площадь: переулок с санями (отдельный экран, ART_BIBLE T23). Фон `bg_square_sleigh_t23.png`, 1920×1080.
 * Витрина и спуск к площади слева, фабричная арка в глубине, карман для парковки справа.
 * Сани — два слоя 784×405 с общей привязкой: поперёк колеи (угол PNG (735, 642), 67%), припаркованные (1315, 528), 59%.
 * Низ по центру считается от угла: x + ширина·масштаб/2, y + высота·масштаб.
 */
const spec: MapSpec = {
  levelId: 'SQUARE', background: 'bg_square_sleigh', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  depthScale: { stops: [[560, 0.4], [760, 0.7], [917, 0.96], [1060, 1.04]] },
  walkable: [[
    { x: 100, y: 1060 }, { x: 100, y: 900 }, { x: 650, y: 780 }, { x: 1000, y: 600 }, { x: 1300, y: 560 },
    { x: 1500, y: 700 }, { x: 1800, y: 800 }, { x: 1880, y: 1060 },
  ]],
  closedBlockers: [rect(820, 858, 360, 57)],
  blockersUntil: 'SLEIGH_MOVED',
  hotspots: [
    { id: 'sleigh', shape: rect(735, 560, 530, 360), approach: { x: 640, y: 917 }, facing: 'ur', cursor: 'hand', hiddenIf: 'SLEIGH_MOVED' },
    { id: 'sleigh_parked', shape: rect(1340, 540, 410, 225), approach: { x: 1300, y: 840 }, facing: 'ur', cursor: 'eye', enabledIf: 'SLEIGH_MOVED' },
    { id: 'to_factory', shape: rect(1170, 330, 250, 220), approach: { x: 1250, y: 590 }, facing: 'ur', cursor: 'exit' },
    { id: 'to_square', shape: rect(0, 600, 180, 460), approach: { x: 220, y: 940 }, facing: 'ul', cursor: 'exit' },
  ],
  points: {
    spawn: { x: 330, y: 960 }, spitz_spawn: { x: 590, y: 917 },
    spawn_from_hall: { x: 1120, y: 680 }, spitz_from_hall: { x: 1070, y: 725 },
    sleigh_disembark: { x: 1300, y: 840 },
    sleigh_lookout: { x: 1100, y: 876 }, spitz_lookout: { x: 1015, y: 909 },
    konditer_sleigh_wait: { x: 1242, y: 813 },
    pryanya_sleigh_step: { x: 1354, y: 799 },
    pryanya_sleigh_board: { x: 1442, y: 735 },
    pryanya_sleigh_bump: { x: 1638, y: 842 },
  },
  sprites: [
    // Сани Ники — задний слой
    { name: 'sleigh_back', texture: 'prop_nika_sleigh_back', pos: { x: 997, y: 913 }, depthY: 905, scale: 0.67, hideIf: 'SLEIGH_MOVED' },
    // Сани Ники — передний слой
    { name: 'sleigh_front', texture: 'prop_nika_sleigh_front', pos: { x: 997, y: 913 }, depthY: 915, scale: 0.67, hideIf: 'SLEIGH_MOVED' },
    // Припаркованные сани — задний слой
    { name: 'sleigh_parked_back', texture: 'prop_nika_sleigh_back', pos: { x: 1546, y: 767 }, depthY: 760, scale: 0.59, showIf: 'SLEIGH_MOVED' },
    // Припаркованные сани — передний слой
    { name: 'sleigh_parked_front', texture: 'prop_nika_sleigh_front', pos: { x: 1546, y: 767 }, depthY: 770, scale: 0.59, showIf: 'SLEIGH_MOVED' },
  ],
};
export default { file: 'square_sleigh', spec };
