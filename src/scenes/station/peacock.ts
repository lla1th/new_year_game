import { defineScreen, sceneObject } from '../../game/scene/define';
import { movePassengers } from './passengers';
import { talkToPrompter } from './gromovSteps';
import { pickUp } from './doors';
import { clueActions } from './steps';

export default defineScreen({
  id: 'peacock', district: 'STATION',
  background: 'train_peacock', footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[850,0.96],[930,1.14],[1050,1.27]] },
  walkable: [[[70, 873], [1840, 873], [1840, 1050], [70, 1050]], [[60, 824], [260, 824], [260, 904], [60, 904]]],
  points: { spawn: [345, 935], spitz_spawn: [245, 966] },
  async onEnter(g) {
    movePassengers(g);
    if (!g.has('EXP_GROMOV_OPEN') || g.has('EXP_GROMOV_BOOK')) return;
    await g.dialog('express_gromov_meeting');
    g.set('EXP_GROMOV_BOOK');
    g.checkpoint();
  },
  objects: {
    // Маркиз пришёл извиняться сам и уходит, когда Ксюша выйдет из купе.
    peacock_guest: sceneObject({
      at: [965, 925],
      scale: 0.9,
      sprite: { texture: 'beloper_body', anim: 'beloper_express', speaker: 'peacock', ambient: 'ambient.beloper_tea' },
      states: [{ when: { not: 'EXP_GROMOV_OPEN' }, visible: false }, { when: 'EXP_GROMOV_LEFT', visible: false }],
    }),
    gromov: sceneObject({
      at: [1620, 925],
      scale: 0.82,
      flip: true,
      sprite: { texture: 'gromov_still', anim: 'gromov_express', ambient: 'ambient.gromov' },
      states: [{ when: 'EXP_AT_GROMOV', visible: false }],
      hiddenIf: 'EXP_AT_GROMOV',
      click: { size: [240, 340] },
      approach: { at: [-210, 25], face: 'ur' },
      cursor: 'talk',
      onUse: talkToPrompter,
      onInspect: g => g.say('ksyusha', 'station.gromov.inspect'),
    }),
    music_stand: sceneObject({
      at: [670, 688],
      click: { size: [252, 205] },
      approach: { at: [-10, 223], face: 'ul' },
      cursor: 'hand',
      ...clueActions('CLUE_PEACOCK_PROGRAM'),
    }),
    earplug_packet: sceneObject({
      at: [1286, 658],
      scale: 0.7,
      sprite: { texture: 'train_earplug_packet' },
      click: { size: [49, 43], offset: [0, -5] },
      approach: { at: [-78, 237], face: 'ur' },
      cursor: 'eye',
      ...clueActions('CLUE_EARPLUGS'),
    }),
    feather: sceneObject({
      at: [1210, 905],
      scale: 0.55,
      sprite: { texture: 'train_feather' },
      states: [{ when: 'EXP_FEATHER_TAKEN', visible: false }],
      click: { size: [130, 110], offset: [0, 0] },
      approach: { at: [-90, 45], face: 'ur' },
      cursor: 'hand',
      hiddenIf: 'EXP_FEATHER_TAKEN',
      ...pickUp('ITEM_FEATHER', 'EXP_FEATHER_TAKEN', 'station.doors.feather.taken'),
    }),
    to_corridor: sceneObject({
      at: [170, 841],
      click: { size: [316, 735], offset: [-3, 33] },
      approach: { at: [-45, 19], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'corridor_rear' }, side: 'left' },
      async onUse(g) {
        if (g.has('EXP_GROMOV_BOOK')) g.set('EXP_GROMOV_LEFT');
        await g.goto('STATION', 'corridor_rear');
      },
    }),
  },
});
