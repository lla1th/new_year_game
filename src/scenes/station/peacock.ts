import { defineScreen, sceneObject } from '../../game/scene/define';
import { pickUp } from './doors';
import { clueActions } from './steps';

export default defineScreen({
  id: 'peacock', district: 'STATION',
  background: 'train_peacock', footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[850,0.96],[930,1.14],[1050,1.27]] },
  walkable: [[[70, 873], [1840, 873], [1840, 1050], [70, 1050]], [[60, 824], [260, 824], [260, 904], [60, 904]]],
  points: { spawn: [345, 935], spitz_spawn: [245, 966] },
  objects: {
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
    }),
  },
});
