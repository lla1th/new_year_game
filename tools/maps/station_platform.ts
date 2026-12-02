import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Вокзал: перрон (`docs/WORLD_MAP.md` §3 (6a)). Панорама 2880×1080: `bg_station_t23.png` + `fg_station_t23.png`
 * (турникет на переднем плане перекрывает персонажа при подходе с дальней стороны).
 * Опоры (ART_BIBLE T23): контролёр (960, 877) справа от турникета; урна — низ (1244, 900) при 53%;
 * дорога к фабрике слева (230, 776); нижняя ступень входа в поезд (2395, 741); Ксюша идёт по Y≈952.
 */
const spec: MapSpec = {
  levelId: 'STATION', background: 'bg_station', pixelArt: false, width: 2880, footsteps: 'floor', music: 'mus_mystery',
  depthScale: { stops: [[745, 0.74], [950, 0.96], [1060, 1.02]] },
  walkable: [rect(100, 860, 2680, 200), rect(120, 770, 130, 110), rect(2300, 735, 150, 145)],
  // Основания киоска с Вороной, турникета и урны.
  blockers: [rect(1450, 815, 490, 44), rect(700, 815, 100, 100), rect(1205, 867, 78, 42)],
  hotspots: [
    { id: 'loco', shape: rect(640, 230, 780, 420), approach: { x: 1100, y: 960 }, facing: 'ur', cursor: 'eye' },
    { id: 'turnstile', shape: rect(700, 640, 230, 260), approach: { x: 800, y: 950 }, facing: 'ur', cursor: 'hand' },
    { id: 'walrus', shape: rect(880, 620, 160, 270), approach: { x: 1000, y: 960 }, facing: 'ul', cursor: 'talk' },
    { id: 'bin', shape: rect(1190, 740, 110, 170), approach: { x: 1244, y: 960 }, facing: 'ur', cursor: 'hand' },
    { id: 'train_door', shape: rect(2330, 430, 220, 310), approach: { x: 2370, y: 800 }, facing: 'ur', cursor: 'exit' },
    { id: 'crow', shape: rect(1570, 380, 130, 170), approach: { x: 1640, y: 900 }, facing: 'ur', cursor: 'talk' },
    { id: 'to_factory', shape: rect(60, 560, 260, 280), approach: { x: 210, y: 838 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 400, y: 930 }, spitz_spawn: { x: 320, y: 970 },
    spawn_from_corridor: { x: 2370, y: 832 }, spitz_from_corridor: { x: 2350, y: 912 }, },
  sprites: [
    { name: 'bin_key', texture: 'ITEM_TURNSTILE_KEY', pos: { x: 1244, y: 789 }, depthY: 901, scale: 0.40, hideIf: 'STATION_BIN_SEARCHED', hideIfItem: 'ITEM_TURNSTILE_KEY' },
    // Ворона на снежном краю крыши киоска: лапы (1637, 551), 80%, отражена влево
    { name: 'crow', anim: 'crow', ambient: 'ambient.crow_station', texture: 'crow_body', pos: { x: 1637, y: 551 }, depthY: 551, scale: 0.8, flip: true },
    { name: 'bin', texture: 'prop_trash_bin', pos: { x: 1244, y: 900 }, depthY: 900, scale: 0.53 },
    { name: 'walrus', anim: 'walrus_tickets', ambient: 'ambient.walrus_tickets', texture: 'walrus_inspector_body', pos: { x: 960, y: 877 }, depthY: 877, frozenUntil: 'MIDNIGHT' },
  ],
};
export default { file: 'station_platform', spec };
