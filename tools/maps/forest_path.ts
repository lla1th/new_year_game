import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Тёмный лес (`docs/WORLD_MAP.md` §3 (8)). Фон `bg_forest_t23.png` + `fg_forest_t23.png` (еловая лапа справа внизу).
 * Опоры (ART_BIBLE T23): подходы к тропам по снегу — левая (460, 690), прямо (950, 670), правая (1440, 690);
 * ветки, с которых осыпается снег, — (300, 310), (950, 303), (1660, 338); общая поляна (899, 970); дорога назад (115, 770).
 */
const spec: MapSpec = {
  levelId: 'FOREST', background: 'bg_forest', pixelArt: false, footsteps: 'snow', music: 'mus_mystery',
  depthScale: { stops: [[650, 0.48], [900, 0.86], [1060, 1.02]] },
  walkable: [
    [{ x: 100, y: 880 }, { x: 1810, y: 880 }, { x: 1810, y: 932 },
      { x: 1580, y: 1060 }, { x: 100, y: 1060 }],
    rect(60, 740, 200, 160),
    [{ x: 380, y: 680 }, { x: 540, y: 680 }, { x: 640, y: 900 }, { x: 260, y: 900 }],
    [{ x: 880, y: 650 }, { x: 1020, y: 650 }, { x: 1100, y: 900 }, { x: 800, y: 900 }],
    [{ x: 1400, y: 680 }, { x: 1550, y: 680 }, { x: 1620, y: 900 }, { x: 1260, y: 900 }],
  ],
  blockers: [rect(55, 805, 67, 133)],
  hotspots: [
    { id: 'call', shape: rect(700, 760, 400, 200), approach: { x: 899, y: 960 }, facing: 'ur', cursor: 'talk' },
    { id: 'path_left', shape: rect(250, 300, 420, 400), approach: { x: 460, y: 690 }, facing: 'ul', cursor: 'hand' },
    { id: 'path_ahead', shape: rect(780, 250, 340, 400), approach: { x: 950, y: 670 }, facing: 'ur', cursor: 'hand' },
    { id: 'path_right', shape: rect(1280, 280, 380, 400), approach: { x: 1440, y: 690 }, facing: 'ur', cursor: 'hand' },
    { id: 'to_cave', shape: rect(1780, 560, 140, 460), approach: { x: 1760, y: 920 }, facing: 'ur', cursor: 'exit' },
    { id: 'to_square', shape: rect(0, 560, 200, 420), approach: { x: 140, y: 800 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 260, y: 920 }, spitz_spawn: { x: 190, y: 950 },
    spawn_from_cave: { x: 1750, y: 918 }, spitz_from_cave: { x: 1680, y: 932 }, },
  sprites: [
    { name: 'snow_left', texture: 'forest_snow', pos: { x: 300, y: 340 }, depthY: 340 },
    { name: 'snow_ahead', texture: 'forest_snow', pos: { x: 950, y: 333 }, depthY: 333 },
    { name: 'snow_right', texture: 'forest_snow', pos: { x: 1660, y: 368 }, depthY: 368 },
  ],
};
export default { file: 'forest_path', spec };
