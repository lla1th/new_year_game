import { defineScreen, sceneObject } from '../../game/scene/define';

/*
 * Двор фабрики — первый экран района, между переулком с санями и цехом.
 * Пока картинка 48.7 не нарисована, фон временный: фабрика из `bg_square_sleigh` крупным планом
 * (вырезка 1060×596 от точки (770, 105)). С новым фоном точки и зоны надо переставить.
 * `at` — подошвы в пикселях; `click`, `approach` — смещения от `at`.
 */
export default defineScreen({
  id: 'yard', district: 'FACTORY',
  background: 'bg_factory_yard', footsteps: 'snow', music: 'mus_factory',
  depthScale: { stops: [[725, 0.55], [850, 0.8], [1060, 1.05]] },
  walkable: [[[60, 1060], [60, 960], [420, 850], [760, 725], [1000, 725], [960, 800], [1020, 900], [1080, 1010], [1860, 1050], [1860, 1060]]],
  points: { spawn: [420, 960], spitz_spawn: [530, 990] },
  arrivals: {
    sleigh: { ksyusha: [240, 980], spitz: [260, 1020] },
    hall: { ksyusha: [890, 760], spitz: [820, 790] },
  },
  objects: {
    chimneys: sceneObject({
      at: [1130, 210], approach: { at: [-190, 550], face: 'ur' }, cursor: 'eye',
      click: { absolute: true, shape: [[1066, 0], [1194, 0], [1200, 262], [1066, 230]] },
      onInspect: g => g.say('ksyusha', g.has('FACTORY_VALVE_ON') ? 'factory.chimneys.smoke' : 'factory.chimneys.cold'),
    }),
    sign: sceneObject({
      at: [984, 360], approach: { at: [-90, 420], face: 'ur' }, cursor: 'eye',
      click: { absolute: true, shape: [[820, 500], [840, 440], [900, 400], [984, 372], [1070, 400], [1140, 450], [1160, 500], [984, 440]] },
    }),
    to_hall: sceneObject({
      at: [990, 705], approach: { at: [-90, 35], face: 'ur' }, cursor: 'exit',
      click: { absolute: true, shape: [[876, 705], [880, 580], [920, 510], [984, 480], [1060, 505], [1110, 580], [1130, 705]] },
      exit: { to: { district: 'FACTORY', screen: 'hall' }, side: 'up' },
    }),
    to_alley: sceneObject({
      at: [100, 1060], approach: { at: [60, -70], face: 'dl' }, cursor: 'exit',
      click: { absolute: true, shape: [[0, 900], [190, 900], [230, 1080], [0, 1080]] },
      // В переулке с санями начинается поездка Пряни, если пора (`square/sleigh.ts`).
      exit: { to: { district: 'SQUARE', screen: 'sleigh' }, side: 'left' },
    }),
  },
});
