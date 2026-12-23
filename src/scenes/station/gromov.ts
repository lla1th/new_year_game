import { defineScreen, sceneObject } from '../../game/scene/define';
import { movePassengers } from './passengers';

export default defineScreen({
  id: 'gromov', district: 'STATION',
  background: 'train_gromov', footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[850,0.96],[930,1.14],[1050,1.27]] },
  walkable: [[[70, 873], [1840, 873], [1840, 1050], [70, 1050]], [[60, 824], [260, 824], [260, 904], [60, 904]]],
  blockers: [[[600, 868], [772, 868], [772, 938], [600, 938]]],
  points: { spawn: [345, 935], spitz_spawn: [245, 966] },
  async onEnter(g) {
    movePassengers(g);
    if (g.has('EXP_GROMOV_BOOK')) return;
    await g.dialog('express_gromov_meeting');
    g.set('EXP_GROMOV_BOOK');
    g.checkpoint();
  },
  objects: {
    // Маркиз пришёл извиняться сам и уходит, когда Ксюша выйдет из купе.
    peacock_guest: sceneObject({
      at: [760, 925],
      scale: 0.9,
      sprite: { texture: 'beloper_body', anim: 'beloper_express', speaker: 'peacock', ambient: 'ambient.beloper_tea' },
      states: [{ when: 'EXP_GROMOV_LEFT', visible: false }],
    }),
    gromov: sceneObject({
      at: [1290, 925],
      scale: 0.82,
      flip: true,
      sprite: { texture: 'gromov_still', anim: 'gromov_express', ambient: 'ambient.gromov' },
      states: [{ when: 'EXP_AT_GROMOV', visible: false }],
      hiddenIf: 'EXP_AT_GROMOV',
      click: { size: [240, 340] },
      approach: { at: [-210, 25], face: 'ur' },
      cursor: 'talk',
      onUse: g => g.has('EXPRESS_SOLVED') ? g.say('gromov', 'express.gromov.after') : g.openTalk('gromov'),
    }),
    scripts: sceneObject({
      at: [651, 700],
      click: { size: [400, 130] },
      approach: { at: [-130, 200], face: 'ur' },
      cursor: 'eye',
      onInspect: g => g.say('ksyusha', 'station.scripts.inspect'),
    }),
    to_corridor: sceneObject({
      at: [170, 841],
      click: { size: [316, 735], offset: [-3, 33] },
      approach: { at: [-45, 19], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'corridor_rear' }, side: 'left' },
      async onUse(g) {
        g.set('EXP_GROMOV_LEFT');
        await g.goto('STATION', 'corridor_rear');
      },
    }),
  },
});
