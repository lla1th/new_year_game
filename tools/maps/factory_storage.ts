import { rect, type MapSpec } from '../mapSpec.ts';

/** Пряничная фабрика: склад (`docs/WORLD_MAP.md` §3 (5b)). Разметка — по bg_factory_storage; мешки справа внизу — fg_factory_storage. */
const spec: MapSpec = {
  levelId: 'FACTORY', background: 'bg_factory_storage', pixelArt: false, footsteps: 'floor', music: 'mus_town',
  walkable: [rect(150, 750, 1660, 310)],
  hotspots: [
    { id: 'freezer', shape: rect(330, 190, 460, 550), approach: { x: 560, y: 820 }, facing: 'ul', cursor: 'eye' },
    { id: 'window', shape: rect(1020, 330, 200, 240), approach: { x: 1110, y: 790 }, facing: 'ur', cursor: 'eye' },
    { id: 'paws', shape: rect(700, 600, 500, 300), approach: { x: 860, y: 860 }, facing: 'ur', cursor: 'eye' },
    { id: 'shelves', shape: rect(1380, 180, 540, 460), approach: { x: 1500, y: 800 }, facing: 'ur', cursor: 'eye' },
    { id: 'sacks', shape: rect(1500, 830, 380, 250), approach: { x: 1440, y: 960 }, facing: 'ur', cursor: 'hand' },
    { id: 'to_hall', shape: rect(300, 1010, 600, 70), approach: { x: 600, y: 1040 }, facing: 'dl', cursor: 'exit' },
  ],
  points: { spawn: { x: 620, y: 880 }, spitz_spawn: { x: 520, y: 900 } },
  sprites: [],
};
export default { file: 'factory_storage', spec };
