import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Пряничная фабрика: цех (`docs/WORLD_MAP.md` §3 (5a)). Панорама 2880×1080: `bg_factory_hall_t23.png` + `fg_factory_hall_t23.png`
 * (передняя часть конвейера закрывает Мармеладыча в позе пряток).
 * Опоры (ART_BIBLE T23): Кондитер ходит от (742, 870) до (997, 853); Мармеладыч (1312, 728); Лёха (1611, 855) у бака;
 * Пряня (2292, 797) отражён влево; склад (165, 737), ворота к вокзалу (2696, 733), выход на площадь (1440, 1040).
 */
const spec: MapSpec = {
  levelId: 'FACTORY', background: 'bg_factory_hall', pixelArt: false, width: 2880, footsteps: 'floor', music: 'mus_town',
  depthScale: { stops: [[735, 0.76], [950, 0.96], [1060, 1.02]] },
  walkable: [rect(100, 800, 2680, 260), rect(100, 725, 140, 110), rect(2610, 725, 170, 110)],
  hotspots: [
    { id: 'marmeladych', shape: rect(1210, 480, 220, 270), approach: { x: 1330, y: 880 }, facing: 'ul', cursor: 'talk' },
    { id: 'konditer', shape: rect(700, 560, 210, 320), approach: { x: 880, y: 940 }, facing: 'ul', cursor: 'talk' },
    { id: 'lekha', shape: rect(1530, 560, 170, 300), approach: { x: 1520, y: 940 }, facing: 'ur', cursor: 'talk' },
    { id: 'pryanya', shape: rect(2190, 520, 190, 290), approach: { x: 2240, y: 900 }, facing: 'ur', cursor: 'talk' },
    { id: 'ovens', shape: rect(420, 300, 480, 380), approach: { x: 740, y: 900 }, facing: 'ul', cursor: 'eye' },
    { id: 'vat', shape: rect(1600, 200, 420, 380), approach: { x: 1800, y: 900 }, facing: 'ur', cursor: 'hand' },
    { id: 'conveyor', shape: rect(1700, 610, 420, 140), approach: { x: 1900, y: 900 }, facing: 'ur', cursor: 'eye' },
    { id: 'to_station', shape: rect(2580, 420, 250, 360), approach: { x: 2700, y: 779 }, facing: 'ur', cursor: 'exit' },
    { id: 'to_storage', shape: rect(60, 520, 220, 280), approach: { x: 175, y: 786 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_square', shape: rect(1190, 1010, 500, 70), approach: { x: 1440, y: 1040 }, facing: 'dl', cursor: 'exit' },
  ],
  points: { spawn: { x: 1440, y: 960 }, spitz_spawn: { x: 1360, y: 990 },
    spawn_from_platform: { x: 2680, y: 797 }, spitz_from_platform: { x: 2650, y: 862 },
    spawn_from_storage: { x: 175, y: 822 }, spitz_from_storage: { x: 240, y: 878 }, konditer_oven: { x: 742, y: 870 }, konditer_desk: { x: 997, y: 853 } },
  sprites: [
    { name: 'marmeladych', anim: 'marmeladych_hide', ambient: 'ambient.marmeladych_hide', texture: 'marmeladych_body', pos: { x: 1312, y: 728 }, depthY: 728 },
    { name: 'konditer', anim: 'konditer_papers', ambient: 'ambient.konditer_papers', route: ['konditer_oven', 'konditer_desk'], texture: 'konditer_body', pos: { x: 742, y: 870 }, depthY: 870 },
    { name: 'lekha', ambient: 'ambient.lekha', texture: 'lekha_body', pos: { x: 1611, y: 855 }, depthY: 855, frozenUntil: 'FACTORY_DONE' },
    { name: 'pryanya', anim: 'pryanya_strike', ambient: 'ambient.pryanya_strike', canTurn: true, texture: 'pryanya_body_strike', pos: { x: 2292, y: 797 }, depthY: 797, flip: true, hideIf: 'FACTORY_RECONCILED' },
    { name: 'pryanya_happy', anim: 'pryanya_sleigh', ambient: 'ambient.pryanya_sleigh', canTurn: true, speaker: 'pryanya', texture: 'pryanya_body_happy', pos: { x: 2332, y: 936 }, depthY: 936, flip: true, showIf: 'FACTORY_RECONCILED' },
  ],
};
export default { file: 'factory_hall', spec };
