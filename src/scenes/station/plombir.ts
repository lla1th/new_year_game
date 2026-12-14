import { defineScreen, sceneObject } from '../../game/scene/define';
import { clueActions } from './steps';

export default defineScreen({
  id: 'plombir', district: 'STATION',
  background: 'train_plombir', footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[850,0.96],[930,1.14],[1050,1.27]] },
  walkable: [[[70, 873], [1840, 873], [1840, 1050], [70, 1050]], [[60, 824], [260, 824], [260, 904], [60, 904]]],
  points: { spawn: [345, 935], spitz_spawn: [245, 966] },
  objects: {
    sandals: sceneObject({
      at: [674, 881],
      click: { size: [520, 195] },
      approach: { at: [84, 33], face: 'ul' },
      cursor: 'hand',
      ...clueActions('CLUE_SANDAL'),
    }),
    snapshot: sceneObject({
      at: [886, 555],
      click: { size: [100, 145] },
      approach: { at: [0, 374], face: 'ul' },
      cursor: 'eye',
      ...clueActions('CLUE_SNAPSHOT'),
    }),
    slippers: sceneObject({
      at: [1096, 890],
      scale: 0.75,
      sprite: { texture: 'train_slippers' },
      click: { size: [145, 106], offset: [-2, 4] },
      approach: { at: [-2, 67], face: 'ur' },
      cursor: 'eye',
      ...clueActions('CLUE_SLIPPERS'),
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
