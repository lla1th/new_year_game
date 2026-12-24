import { defineScreen, sceneObject, rect } from '../../game/scene/define';

/*
 * Улица у дома. Фон `bg_street_home_t23.webp` + передний план. Дорога идёт вглубь по диагонали.
 * `at` — подошвы в пикселях; `click`, `approach` — смещения от `at`.
 */
export default defineScreen({
  id: 'street', district: 'HOME',
  background: 'bg_street_home', footsteps: 'snow', music: 'mus_home',
  // Дорога уходит вглубь: подошвы (414, 918) → 96%, (979, 841) → 80%, перед аркой (1556, 667) → 32%
  depthScale: { stops: [[667, 0.32], [841, 0.8], [918, 0.96], [1060, 1]] },
  walkable: [[[40, 1060], [40, 900], [500, 880], [900, 800], [1250, 730], [1500, 680], [1640, 680], [1700, 740], [1880, 820], [1880, 1060]]],
  blockers: [rect(0, 907, 86, 46)],
  points: { spawn: [430, 940], spitz_spawn: [520, 970] },
  arrivals: {
    square: { ksyusha: [1538, 735], spitz: [1595, 710] },
    platform: { ksyusha: [1490, 935], spitz: [1416, 975] },
  },
  async onEnter(g) {
    if (g.has('TOWER_CABINET_OPEN')) return;
    await g.cutscene('prologue_street');
    await g.goto('CHAPEL');
  },
  objects: {
    lane_platform: sceneObject({
      at: [1690, 840], click: { size: [240, 76], offset: [0, 38] },
      approach: { at: [-200, 95], face: 'dr' }, enabledIf: 'SQUARE_REACHED',
      exit: { to: { district: 'STATION', screen: 'platform' }, side: 'down', when: 'SQUARE_REACHED' },
    }),
    lantern_keeper: sceneObject({
      at: [1040, 856], scale: 0.78,
      sprite: { texture: 'lantern_keeper_idle', ambient: 'ambient.lantern_keeper' },
      states: [{ when: { not: 'MIDNIGHT' }, visible: false }],
      enabledIf: 'MIDNIGHT',
      click: { size: [157, 261], offset: [-4, 3] },
      approach: { at: [118, 47], face: 'ul' }, cursor: 'talk',
      onUse: g => g.say('lantern_keeper', 'home.lantern_keeper.talk'),
    }),
    to_apartment: sceneObject({
      at: [415, 800], approach: { at: [-1, 118], face: 'ul' }, cursor: 'exit',
      click: { absolute: true, shape: [[0, 835], [0, 130], [171, 90], [325, 117], [419, 26], [508, 24], [586, 100], [729, 117], [796, 215], [880, 300], [819, 810], [607, 852], [590, 907], [303, 907], [280, 847]] },
      exit: { to: { district: 'HOME', screen: 'apartment' }, side: 'left' },
    }),
    to_square: sceneObject({
      at: [1575, 670], approach: { at: [-19, 30], face: 'ur' }, cursor: 'exit',
      click: { absolute: true, shape: [[1410, 741], [1456, 482], [1470, 308], [1518, 262], [1542, 170], [1582, 146], [1609, 235], [1650, 264], [1664, 465], [1710, 536], [1740, 741]] },
      exit: { to: { district: 'SQUARE' }, side: 'right', when: 'TOWER_CABINET_OPEN' },
      async onUse(g) {
        if (g.has('TOWER_CABINET_OPEN')) await g.goto('SQUARE');
        else await g.say('spitz', 'home.street.to_square.locked');
      },
    }),
  },
});
