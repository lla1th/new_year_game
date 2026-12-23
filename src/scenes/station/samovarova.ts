import { defineScreen, sceneObject } from '../../game/scene/define';
import { pickUp } from './doors';
import { takeList } from './gromovSteps';
import { clueActions } from './steps';

export default defineScreen({
  id: 'samovarova', district: 'STATION',
  background: 'train_samovarova', footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[850,0.96],[930,1.14],[1050,1.27]] },
  walkable: [[[70, 873], [1840, 873], [1840, 1050], [70, 1050]], [[60, 824], [260, 824], [260, 904], [60, 904]]],
  points: { spawn: [345, 935], spitz_spawn: [245, 966] },
  onEnter: async g => { await g.play('express_samovarova_label'); },
  objects: {
    order_drawer: sceneObject({
      at: [651, 841],
      click: { size: [502, 155] },
      approach: { at: [-1, 68], face: 'ul' },
      cursor: 'hand',
      ...clueActions('CLUE_SALT'),
    }),
    saucer: sceneObject({
      at: [663, 658],
      sprite: { texture: 'train_tea_order' },
      click: { size: [77, 46], offset: [-2.5, 2] },
      approach: { at: [8, 264], face: 'ul' },
      cursor: 'eye',
      ...clueActions('CLUE_TEA_ORDER'),
    }),
    passenger_list: sceneObject({
      at: [1450, 672],
      scale: 0.5,
      sprite: { texture: 'train_passenger_list' },
      states: [{ when: 'EXP_GROMOV_LIST', visible: false }],
      click: { size: [130, 125], offset: [0, 0] },
      approach: { at: [0, 235], face: 'ur' },
      cursor: 'hand',
      hiddenIf: 'EXP_GROMOV_LIST',
      onUse: takeList, onInspect: takeList,
    }),
    bucket: sceneObject({
      at: [1130, 895],
      scale: 0.62,
      sprite: { texture: 'train_bucket' },
      states: [{ when: 'EXP_BUCKET_TAKEN', visible: false }],
      click: { size: [150, 160], offset: [0, 0] },
      approach: { at: [-110, 45], face: 'ur' },
      cursor: 'hand',
      hiddenIf: 'EXP_BUCKET_TAKEN',
      ...pickUp('ITEM_BUCKET', 'EXP_BUCKET_TAKEN', 'station.doors.bucket.taken'),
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
