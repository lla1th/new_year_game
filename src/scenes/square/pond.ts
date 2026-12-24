import { defineScreen, sceneObject } from '../../game/scene/define';

export default defineScreen({
  id: 'pond', district: 'SQUARE', background: 'bg_pond', footsteps: 'snow', music: 'mus_square',
  walkable: [[[75, 622], [1845, 622], [1845, 1060], [75, 1060]]],
  depthScale: { stops: [[620, 0.62], [840, 0.89], [1060, 1.04]] },
  points: { spawn: [305, 831], spitz_spawn: [215, 890], east: [1410, 625], west: [555, 625] },
  objects: {
    to_square: sceneObject({
      at: [194, 563], click: { size: [365, 250] }, approach: { at: [35, 162], face: 'ul' },
      exit: { to: { district: 'SQUARE', screen: 'square' }, side: 'left' },
    }),
    skaters: sceneObject({
      at: [555, 625], scale: 0.34, sprite: { ambient: 'ambient.pond_skaters', texture: 'pond_skaters', route: ['east', 'west'] },
      click: { size: [251, 162] }, approach: { at: [-215, 157], face: 'ur' }, cursor: 'talk',
      async onUse(g) {
        if (g.has('SQUARE_POND_INVITED')) return g.say('skaters', 'pond.after');
        if (g.has('SQUARE_PRESS_PRINTED')) {
          await g.dialog('pond_invitation');
          g.set('SQUARE_POND_INVITED');
          g.checkpoint();
        } else if (!g.has('SQUARE_POND_PAIR')) {
          await g.dialog('pond_skaters');
          g.set('SQUARE_POND_PAIR');
          g.checkpoint();
        } else await g.say('skaters', 'pond.repeat');
      },
    }),
    pond_tracks: sceneObject({
      at: [918, 850], click: { absolute: true, shape: [[627, 833], [1088, 598], [1200, 620], [745, 910]] },
      approach: { at: [-113, 92], face: 'ur' }, cursor: 'eye',
      async onInspect(g) {
        if (g.has('SQUARE_POND_TRACKS')) return g.say('ksyusha', 'pond.prints');
        await g.dialog('pond_tracks');
        g.set('SQUARE_POND_TRACKS');
        g.checkpoint();
      },
    }),
    pond_scarf: sceneObject({
      at: [1725, 546], click: { size: [310, 181] }, approach: { at: [-54, 185], face: 'ur' },
      async onUse(g) {
        if (g.has('SQUARE_POND_SCARF')) return g.say('ksyusha', 'pond.stitch');
        await g.dialog('pond_scarf');
        g.set('SQUARE_POND_SCARF');
        g.checkpoint();
      },
    }),
    pond_ice: sceneObject({
      at: [1435, 899], click: { size: [420, 160] }, approach: { at: [-65, 55], face: 'ur' }, cursor: 'eye',
      onInspect: g => g.dialog('pond_ice'),
    }),
  },
});
