import { defineScreen, sceneObject } from '../../game/scene/define';
import { clueActions } from './steps';

export default defineScreen({
  id: 'corridor_rear', district: 'STATION',
  background: 'bg_train_corridor_rear', footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[765,0.77],[935,0.96],[1060,1.03]] },
  walkable: [[[65, 775], [180, 775], [200, 838], [1680, 838], [1720, 765], [1850, 765], [1890, 1060], [65, 1060]]],
  blockers: [[[25, 790], [73, 790], [73, 895], [25, 895]], [[1850, 770], [1905, 770], [1905, 857], [1850, 857]], [[1690, 750], [1900, 750], [1900, 832], [1690, 832]]],
  points: { spawn: [260, 930], spitz_spawn: [185, 950] },
  arrivals: {
    peacock: { ksyusha: [530, 900], spitz: [470, 945] },
    plombir: { ksyusha: [938, 900], spitz: [878, 945] },
    ledenchik: { ksyusha: [1346, 900], spitz: [1286, 945] },
    dining: { ksyusha: [190, 880], spitz: [242, 935] },
  },
  async onEnter(g) {
    await g.play('express_rear_labels');
    if (g.hasClue('CLUE_STATION_TIME')) await g.play('express_station_time');
  },
  objects: {
    door_peacock: sceneObject({
      at: [530, 780],
      click: { size: [230, 579], offset: [-2, 42] },
      approach: { at: [0, 120], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'peacock' }, side: 'up' },
    }),
    door_plombir: sceneObject({
      at: [938, 780],
      click: { size: [230, 579], offset: [-2, 42] },
      approach: { at: [0, 120], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'plombir' }, side: 'up' },
    }),
    door_ledenchik: sceneObject({
      at: [1346, 780],
      click: { size: [230, 579], offset: [-2, 42] },
      approach: { at: [0, 120], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'ledenchik' }, side: 'up' },
    }),
    station_time: sceneObject({
      at: [296, 499],
      click: { size: [108, 72] },
      approach: { at: [6, 399], face: 'ul' },
      cursor: 'eye',
      ...clueActions('CLUE_STATION_TIME'),
    }),
    to_dining: sceneObject({
      at: [123, 778],
      click: { size: [258, 707], offset: [6, 88] },
      approach: { at: [67, 102], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'dining' }, side: 'left' },
    }),
  },
});
