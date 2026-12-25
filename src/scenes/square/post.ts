import { defineScreen, sceneObject, rect } from '../../game/scene/define';

export default defineScreen({
  id: 'post', district: 'SQUARE', background: 'bg_post', footsteps: 'floor', music: 'mus_square',
  walkable: [rect(70, 790, 1780, 265)],
  depthScale: { stops: [[790, 0.79], [1055, 1]] },
  points: { spawn: [260, 850], spitz_spawn: [350, 890] },
  objects: {
    to_square: sceneObject({
      at: [230, 765], click: { size: [340, 620] }, approach: { at: [30, 70], face: 'ul' },
      exit: { to: { district: 'SQUARE', screen: 'square' }, side: 'left' },
    }),
    postcard: sceneObject({
      at: [1150, 745], click: { size: [660, 300] }, approach: { at: [-55, 85], face: 'ur' },
      cursor: 'hand',
      async onUse(g) {
        if (g.has('SQUARE_POST_SENT')) return g.say('ksyusha', 'square.post.done');
        g.set('SQUARE_POST_STAMPED');
        g.checkpoint();
        await g.say('ksyusha', 'square.post.stamp');
      },
    }),
    mailbox: sceneObject({
      at: [1740, 745], click: { size: [355, 705] }, approach: { at: [-100, 85], face: 'ur' },
      cursor: 'hand',
      async onUse(g) {
        if (g.has('SQUARE_POST_SENT')) return g.say('ksyusha', 'square.post.done');
        if (!g.has('SQUARE_POST_STAMPED')) return g.say('spitz', 'square.post.hint');
        g.set('SQUARE_POST_SENT');
        g.checkpoint();
        await g.say('spitz', 'square.post.sent');
      },
    }),
  },
});
