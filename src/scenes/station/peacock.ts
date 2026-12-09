import { defineScreen, sceneObject } from '../../game/scene/define';
import { clueActions } from './steps';

export default defineScreen({
  id: 'peacock', district: 'STATION',
  background: 'train_peacock', footsteps: 'floor', music: 'mus_mystery',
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
      at: [1249, 700],
      scale: 0.8,
      sprite: { texture: 'train_earplug_packet' },
      click: { size: [75, 79], offset: [0.5, 6] },
      approach: { at: [-9, 215], face: 'ur' },
      cursor: 'eye',
      ...clueActions('CLUE_EARPLUGS'),
    }),
    to_corridor: sceneObject({
      at: [170, 841],
      click: { size: [254, 631] },
      approach: { at: [-45, 19], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'corridor_rear' }, side: 'left' },
    }),
  },
});
