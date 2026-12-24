import { defineScreen, sceneObject } from '../../game/scene/define';
import type { ScreenGame } from '../../game/scene/types';

async function print(g: ScreenGame) {
  if (g.has('SQUARE_PRESS_PRINTED')) return g.say('crow', 'press.edition');
  if (!g.has('SQUARE_PRESS_SOURCE')) return g.say('crow', 'press.check');
  if (!g.has('SQUARE_POST_SORTED')) return g.say('crow', 'press.mail');
  if (!g.has('SQUARE_POND_TRACKS') || !g.has('SQUARE_POND_SCARF') || !g.has('SQUARE_POND_PAIR'))
    return g.say('crow', 'press.witnesses');
  await g.dialog('press_proof');
  g.set('SQUARE_PRESS_PRINTED');
  g.checkpoint();
  await g.say('crow', 'press.edition');
}

export default defineScreen({
  id: 'press', district: 'SQUARE', background: 'bg_press', footsteps: 'floor', music: 'mus_square',
  depthScale: { stops: [[755, 0.79], [935, 0.96], [1060, 1.04]] },
  walkable: [[[65, 818], [1855, 818], [1855, 1060], [65, 1060]]],
  points: { spawn: [340, 925], spitz_spawn: [240, 955] },
  objects: {
    to_square: sceneObject({
      at: [145, 800], click: { size: [255, 594] }, approach: { at: [46, 77], face: 'ul' },
      exit: { to: { district: 'SQUARE', screen: 'square' }, side: 'left' },
    }),
    crow: sceneObject({
      at: [1001, 544], scale: 1.24, flip: true, supported: true,
      sprite: { ambient: 'ambient.press_crow', texture: 'crow_body', anim: 'crow_shout', canTurn: true },
      click: { size: [206, 195] }, approach: { at: [-165, 331], face: 'ur' }, cursor: 'talk',
      async onUse(g) {
        if (g.has('SQUARE_POND_INVITED')) return g.say('crow', 'press.after');
        if (!g.has('SQUARE_PRESS_SOURCE')) return g.dialog('press_rumor');
        await print(g);
      },
    }),
    press_board: sceneObject({
      at: [541, 502], click: { size: [390, 300] }, approach: { at: [95, 364], face: 'ul' },
      async onUse(g) {
        if (g.has('SQUARE_PRESS_SOURCE')) return g.say('ksyusha', 'press.source');
        await g.dialog('press_board');
        g.set('SQUARE_PRESS_SOURCE');
        g.checkpoint();
      },
    }),
    press_wheel: sceneObject({
      at: [1695, 726], click: { size: [300, 450] }, approach: { at: [-103, 135], face: 'ur' },
      onUse: print,
    }),
    press_paper: sceneObject({
      at: [1340, 735], click: { size: [380, 331] }, approach: { at: [-100, 152], face: 'ur' },
      onUse: g => g.say('crow', g.has('SQUARE_PRESS_PRINTED') ? 'press.edition' : 'press.draft'),
    }),
    press_type: sceneObject({
      at: [734, 674], click: { size: [188, 145] }, approach: { at: [52, 200], face: 'ul' },
      onUse: g => g.dialog('press_type'),
    }),
  },
});
