import { defineScreen, sceneObject, rect } from '../../game/scene/define';

export default defineScreen({
  id: 'rink', district: 'SQUARE', background: 'bg_rink', footsteps: 'snow', music: 'mus_square',
  walkable: [rect(65, 650, 1790, 405)],
  depthScale: { stops: [[650, 0.65], [1050, 1]] },
  points: { spawn: [235, 720], spitz_spawn: [330, 775] },
  objects: {
    to_square: sceneObject({
      at: [230, 600], click: { size: [330, 525] }, approach: { at: [5, 120], face: 'ul' },
      exit: { to: { district: 'SQUARE', screen: 'square' }, side: 'left' },
    }),
    skates: sceneObject({
      at: [905, 600], click: { size: [535, 440] }, approach: { at: [-35, 100], face: 'ur' },
      cursor: 'hand',
      async onUse(g) {
        if (g.has('SQUARE_RINK_OPEN')) return g.say('spitz', 'square.rink.done');
        g.set('SQUARE_RINK_SKATES');
        g.checkpoint();
        await g.say('ksyusha', 'square.rink.laces');
      },
    }),
    rink_bell: sceneObject({
      at: [1715, 580], click: { size: [310, 490] }, approach: { at: [-75, 120], face: 'ur' },
      cursor: 'hand',
      async onUse(g) {
        if (g.has('SQUARE_RINK_OPEN')) return g.say('spitz', 'square.rink.done');
        if (!g.has('SQUARE_RINK_SKATES')) return g.say('ksyusha', 'square.rink.hint');
        g.set('SQUARE_RINK_OPEN');
        g.checkpoint();
        await g.say('spitz', 'square.rink.open');
      },
    }),
  },
});
