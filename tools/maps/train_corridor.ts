import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Экспресс: коридор (`docs/WORLD_MAP.md` §3 (6b)). Фон `bg_train_corridor_t23.png`.
 * Опоры (ART_BIBLE T23): пороги купе (528, 760), (925, 760), (1346, 760) — средняя к Брюзгину;
 * мокрые следы от (950, 983) до (914, 763); выход на перрон (105, 760), в ресторан (1760, 758); Ксюша идёт по Y≈930.
 */
const spec: MapSpec = {
  levelId: 'STATION', background: 'bg_train_corridor', pixelArt: false, footsteps: 'floor', music: 'mus_mystery',
  depthScale: { stops: [[765, 0.77], [935, 0.96], [1060, 1.03]] },
  // Нижняя кромка деревянной стены под дверьми и свободные торцевые проёмы.
  walkable: [[
    { x: 65, y: 775 }, { x: 180, y: 775 }, { x: 200, y: 838 }, { x: 1680, y: 838 },
    { x: 1720, y: 765 }, { x: 1850, y: 765 }, { x: 1890, y: 1060 }, { x: 65, y: 1060 },
  ]],
  blockers: [rect(25, 790, 48, 105), rect(1850, 770, 55, 87)],
  hotspots: [
    { id: 'door_left', shape: rect(430, 260, 200, 500), approach: { x: 528, y: 900 }, facing: 'ul', cursor: 'exit' },
    { id: 'door_bryuzgin', shape: rect(830, 260, 200, 500), approach: { x: 925, y: 900 }, facing: 'ul', cursor: 'exit' },
    { id: 'door_third', shape: rect(1250, 260, 200, 500), approach: { x: 1346, y: 900 }, facing: 'ul', cursor: 'exit' },
    { id: 'wet_tracks', shape: rect(880, 770, 140, 220), approach: { x: 950, y: 960 }, facing: 'ul', cursor: 'eye' },
    { id: 'to_platform', shape: rect(0, 480, 170, 380), approach: { x: 190, y: 880 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_dining', shape: rect(1700, 380, 220, 400), approach: { x: 1800, y: 880 }, facing: 'ur', cursor: 'exit' },
  ],
  points: { spawn: { x: 300, y: 930 }, spitz_spawn: { x: 220, y: 960 }, spawn_from_dining: { x: 1760, y: 865 }, spitz_from_dining: { x: 1740, y: 930 },
    spawn_from_samovarova: { x: 528, y: 900 }, spitz_from_samovarova: { x: 468, y: 945 },
    spawn_from_fifa: { x: 1346, y: 900 }, spitz_from_fifa: { x: 1286, y: 945 },
    spawn_from_corridor_rear: { x: 1760, y: 865 }, spitz_from_corridor_rear: { x: 1740, y: 930 },
    spawn_from_compartment: { x: 925, y: 891 }, spitz_from_compartment: { x: 865, y: 938 } },
  sprites: [],
};
export default { file: 'train_corridor', spec };
