import { defineScreen, sceneObject, rect } from '../../game/scene/define';

/*
 * Улица у дома. Фон `bg_street_home_t23.webp` + передний план. Дорога идёт вглубь по диагонали.
 * `at` — подошвы в пикселях; `click`, `approach` — смещения от `at`.
 */
export default defineScreen({
  id: 'street', district: 'HOME',
  background: 'bg_street_home', footsteps: 'snow', music: 'mus_town',
  // Дорога уходит вглубь: подошвы (414, 918) → 96%, (979, 841) → 80%, перед аркой (1556, 667) → 32%
  depthScale: { stops: [[667, 0.32], [841, 0.8], [918, 0.96], [1060, 1]] },
  walkable: [[[40, 1060], [40, 900], [500, 880], [900, 800], [1250, 730], [1500, 680], [1640, 680], [1700, 740], [1880, 820], [1880, 1060]]],
  blockers: [rect(0, 907, 86, 46)],
  points: { spawn: [430, 940], spitz_spawn: [520, 970] },
  arrivals: { square: { ksyusha: [1538, 735], spitz: [1595, 710] } },
  async onEnter(g) {
    if (g.has('TOWER_CABINET_OPEN')) return;
    await g.cutscene('prologue_street');
    await g.goto('CHAPEL');
  },
  objects: {
    to_apartment: sceneObject({
      at: [415, 800], click: { size: [190, 400] }, approach: { at: [-1, 118], face: 'ul' }, cursor: 'exit',
      exit: { to: { district: 'HOME', screen: 'apartment' }, side: 'left' },
    }),
    to_square: sceneObject({
      at: [1575, 670], click: { size: [190, 170] }, approach: { at: [-19, 30], face: 'ur' }, cursor: 'exit',
      exit: { to: { district: 'SQUARE' }, side: 'right', when: 'TOWER_CABINET_OPEN' },
      async onUse(g) {
        if (g.has('TOWER_CABINET_OPEN')) await g.goto('SQUARE');
        else await g.say('spitz', 'home.street.to_square.locked');
      },
    }),
  },
});
