import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Пряничная фабрика: склад (`docs/WORLD_MAP.md` §3 (5b)). Фон `bg_factory_storage_t23.png` + `fg_factory_storage_t23.png` (бочка слева).
 * Опоры (ART_BIBLE T23): порог морозилки (585, 742), ручка (690, 492); следы от (813, 931) до подоконника (1153, 622);
 * основания мешков (1468, 756), (1634, 762), (1811, 765); проход Ксюши Y≈915; выход в цех — по нижнему краю.
 */
const spec: MapSpec = {
  levelId: 'FACTORY', background: 'bg_factory_storage', pixelArt: false, footsteps: 'floor', music: 'mus_town',
  depthScale: { stops: [[760, 0.8], [930, 0.96], [1060, 1.02]] },
  walkable: [rect(150, 800, 1730, 260), rect(440, 766, 290, 65), rect(870, 770, 340, 60)],
  blockers: [rect(0, 760, 172, 125), rect(1370, 750, 520, 66)],
  hotspots: [
    { id: 'freezer', shape: rect(440, 220, 330, 520), approach: { x: 585, y: 790 }, facing: 'ul', cursor: 'eye' },
    { id: 'window', shape: rect(1040, 470, 230, 190), approach: { x: 1153, y: 800 }, facing: 'ur', cursor: 'eye' },
    { id: 'paws', shape: rect(790, 640, 380, 320), approach: { x: 860, y: 930 }, facing: 'ur', cursor: 'eye' },
    { id: 'shelves', shape: rect(1300, 180, 580, 360), approach: { x: 1500, y: 830 }, facing: 'ur', cursor: 'eye' },
    { id: 'sacks', shape: rect(1380, 560, 520, 230), approach: { x: 1640, y: 880 }, facing: 'ur', cursor: 'hand' },
    { id: 'to_hall', shape: rect(300, 1010, 600, 70), approach: { x: 600, y: 1040 }, facing: 'dl', cursor: 'exit' },
  ],
  points: { spawn: { x: 509, y: 915 }, spitz_spawn: { x: 420, y: 945 } },
  sprites: [],
};
export default { file: 'factory_storage', spec };
