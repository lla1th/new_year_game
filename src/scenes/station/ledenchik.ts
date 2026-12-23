import { defineScreen, sceneObject } from '../../game/scene/define';
import { takeFoil } from './gromovSteps';
import { clueActions } from './steps';

export default defineScreen({
  id: 'ledenchik', district: 'STATION',
  background: 'train_ledenchik', footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[850,0.96],[930,1.14],[1050,1.27]] },
  walkable: [[[70, 873], [1840, 873], [1840, 1050], [70, 1050]], [[60, 824], [260, 824], [260, 904], [60, 904]]],
  points: { spawn: [345, 935], spitz_spawn: [245, 966] },
  objects: {
    candy_table: sceneObject({
      at: [656, 700],
      click: { size: [390, 130] },
      approach: { at: [0, 200], face: 'ul' },
      cursor: 'hand',
      onUse: takeFoil, onInspect: takeFoil,
    }),
    wrapper: sceneObject({
      at: [1316, 798],
      click: { size: [292, 153] },
      approach: { at: [-36, 127], face: 'ur' },
      cursor: 'hand',
      ...clueActions('CLUE_WRAPPER'),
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
