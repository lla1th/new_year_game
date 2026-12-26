import { defineScreen, sceneObject } from '../../game/scene/define';
import type { ScreenGame } from '../../game/scene/types';

const letters = [
  { target: 'shelves', flag: 'SQUARE_POST_HELD', line: 'post.hold' },
  { target: 'box', flag: 'SQUARE_POST_FORWARDED', line: 'post.send' },
  { target: 'bell', flag: 'SQUARE_POST_SORTED', line: 'post.urgent' },
] as const;

async function sort(g: ScreenGame, target?: typeof letters[number]['target']) {
  if (!g.has('SQUARE_POST_STARTED')) {
    await g.dialog('post_start');
    g.set('SQUARE_POST_STARTED');
    g.checkpoint();
    target = undefined;
  }
  const current = letters.find(letter => !g.has(letter.flag));
  if (!current) return g.say('penguin', g.has('SQUARE_POND_INVITED') ? 'post.delivered' : 'post.after');
  if (target === current.target) {
    g.set(current.flag);
    if (target === 'bell') await g.dialog('post_letter');
    else await g.say('penguin', target === 'box' ? 'post.sent' : 'post.held');
    g.checkpoint();
  } else if (target) await g.say('penguin', 'post.wrong.' + target);
  const next = letters.find(letter => !g.has(letter.flag));
  if (next) await g.say('penguin', next.line);
}

export default defineScreen({
  id: 'sorting', district: 'SQUARE', background: 'bg_sorting', footsteps: 'floor', music: 'mus_square',
  depthScale: { stops: [[755, 0.79], [935, 0.96], [1060, 1.04]] },
  walkable: [[[65, 765], [1855, 765], [1855, 1060], [65, 1060]]],
  points: { spawn: [355, 910], spitz_spawn: [255, 940] },
  objects: {
    to_square: sceneObject({
      at: [180, 740], click: { size: [310, 580] }, approach: { at: [10, 87], face: 'ul' },
      exit: { to: { district: 'SQUARE', screen: 'square' }, side: 'left' },
    }),
    penguin: sceneObject({
      at: [965, 529], scale: 1.16, supported: true, flip: true,
      sprite: { ambient: 'ambient.post_penguin', texture: 'penguin_body', anim: 'penguin_sort', canTurn: true },
      click: { size: [165, 203] }, approach: { at: [-155, 351], face: 'ur' }, cursor: 'talk',
      onUse: g => sort(g),
    }),
    post_box: sceneObject({
      at: [565, 747], click: { size: [196, 370] }, approach: { at: [-87, 100], face: 'ur' },
      onUse: g => sort(g, 'box'),
    }),
    post_bell: sceneObject({
      at: [1135, 510], click: { size: [146, 117] }, approach: { at: [-55, 335], face: 'ur' },
      onUse: g => sort(g, 'bell'),
    }),
    post_letters: sceneObject({
      at: [1420, 504], click: { size: [320, 80] }, approach: { at: [-100, 342], face: 'ur' },
      onUse: g => sort(g),
    }),
    post_shelves: sceneObject({
      at: [1555, 415], click: { size: [660, 240] }, approach: { at: [25, 430], face: 'ul' },
      onUse: g => sort(g, 'shelves'),
    }),
    post_parcel: sceneObject({
      at: [1720, 508], click: { size: [220, 110] }, approach: { at: [-60, 340], face: 'ur' }, cursor: 'eye',
      onUse: g => g.dialog('post_parcel'),
    }),
  },
});
