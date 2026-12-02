import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Экспресс: вагон-ресторан (`docs/WORLD_MAP.md` §3 (6c)). Панорама 2880×1080: `bg_train_dining_t23.png` + `fg_train_dining_t23.png`
 * (нижняя правая столешница на переднем плане, проход по ковру свободен).
 * Опоры (ART_BIBLE T23; в ячейке 384×384 центр = левый верх + 192): Фифа (669, 767), Пломбир (1407, 693) отражён,
 * Белопер (1759, 768), Леденчик (2332, 814) отражён к залу, Самоварова ходит по Y=936, доска улик (2692, 380),
 * дверь в коридор — порог (205, 753).
 */
const spec: MapSpec = {
  levelId: 'STATION', background: 'bg_train_dining', pixelArt: false, width: 2880, footsteps: 'floor', music: 'mus_mystery',
  depthScale: { stops: [[750, 0.76], [940, 0.96], [1060, 1.02]] },
  walkable: [rect(120, 860, 2640, 200), rect(120, 740, 200, 150)],
  // Столик переднего плана у доски улик.
  blockers: [[{ x: 2640, y: 952 }, { x: 2880, y: 905 }, { x: 2880, y: 1080 }, { x: 2530, y: 1080 }]],
  hotspots: [
    { id: 'to_corridor', shape: rect(60, 260, 260, 500), approach: { x: 220, y: 900 }, facing: 'ul', cursor: 'exit' },
    { id: 'board', shape: rect(2560, 240, 260, 280), approach: { x: 2692, y: 930 }, facing: 'ur', cursor: 'hand' },
    { id: 'samovarova', shape: rect(320, 640, 220, 300), approach: { x: 480, y: 990 }, facing: 'ur', cursor: 'talk' },
    { id: 'fifa', shape: rect(570, 430, 210, 340), approach: { x: 690, y: 930 }, facing: 'ur', cursor: 'talk' },
    { id: 'plombir', shape: rect(1290, 330, 230, 370), approach: { x: 1410, y: 930 }, facing: 'ur', cursor: 'talk' },
    { id: 'peacock', shape: rect(1660, 430, 200, 350), approach: { x: 1760, y: 930 }, facing: 'ur', cursor: 'talk' },
    { id: 'ledenchik', shape: rect(2230, 480, 200, 340), approach: { x: 2330, y: 930 }, facing: 'ul', cursor: 'talk' },
  ],
  points: { spawn: { x: 300, y: 938 }, spitz_spawn: { x: 220, y: 960 }, samovarova_a: { x: 420, y: 936 }, samovarova_b: { x: 1232, y: 936 } },
  sprites: [
    { name: 'samovarova', anim: 'samovarova_pour', ambient: 'ambient.samovarova_pour', route: ['samovarova_a', 'samovarova_b'], texture: 'samovarova_body', pos: { x: 420, y: 936 }, depthY: 936 },
    { name: 'fifa', anim: 'fifa_sit', ambient: 'ambient.fifa_sit', canTurn: true, texture: 'fifa_body', pos: { x: 669, y: 767 }, depthY: 767 },
    { name: 'plombir', anim: 'plombir_fan', ambient: 'ambient.plombir_fan', texture: 'plombir_body', pos: { x: 1407, y: 693 }, depthY: 693, flip: true },
    { name: 'peacock', anim: 'beloper_tea', ambient: 'ambient.beloper_tea', texture: 'beloper_body', pos: { x: 1759, y: 768 }, depthY: 768 },
    { name: 'ledenchik', anim: 'ledenchik_sleep', ambient: 'ambient.ledenchik_sleep', texture: 'ledenchik_body', pos: { x: 2332, y: 814 }, depthY: 814, flip: true },
  ],
};
export default { file: 'train_dining', spec };
