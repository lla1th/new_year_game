import { defineScreen, sceneObject } from '../../game/scene/define';
import { clueActions } from './steps';

export default defineScreen({
  id: 'fifa', district: 'STATION',
  background: 'train_fifa', footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[850,0.96],[930,1.14],[1050,1.27]] },
  walkable: [[[70, 873], [1840, 873], [1840, 1050], [70, 1050]], [[60, 824], [260, 824], [260, 904], [60, 904]]],
  points: { spawn: [345, 935], spitz_spawn: [245, 966] },
  objects: {
    hat: sceneObject({
      at: [604, 578],
      click: { size: [310, 238] },
      approach: { at: [14, 333], face: 'ul' },
      cursor: 'hand',
      ...clueActions('CLUE_WATCH_HAT'),
    }),
    watch_case: sceneObject({
      at: [1702, 662],
      scale: 0.7,
      sprite: { texture: 'train_watch_case' },
      click: { size: [67, 92], offset: [3, 2] },
      approach: { at: [-170, 242], face: 'ur' },
      cursor: 'eye',
      ...clueActions('CLUE_WATCH_CASE'),
    }),
    to_corridor: sceneObject({
      at: [170, 841],
      click: { size: [316, 735], offset: [-3, 33] },
      approach: { at: [-45, 19], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'corridor' }, side: 'left' },
    }),
  },
});
