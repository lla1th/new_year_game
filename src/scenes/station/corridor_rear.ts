import { defineScreen, sceneObject } from '../../game/scene/define';
import { admitGuests } from './gromovSteps';
import { banter } from './banter';
import { cabinDoor, pickUp } from './doors';
import { movePassengers, passenger } from './passengers';
import { clueActions } from './steps';

export default defineScreen({
  id: 'corridor_rear', district: 'STATION',
  background: 'bg_train_corridor_rear', footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[765,0.77],[935,0.96],[1060,1.03]] },
  walkable: [[[65, 775], [180, 775], [200, 838], [1680, 838], [1720, 765], [1850, 765], [1890, 1060], [65, 1060]]],
  blockers: [[[25, 790], [73, 790], [73, 895], [25, 895]], [[1850, 770], [1905, 770], [1905, 857], [1850, 857]], [[1690, 750], [1900, 750], [1900, 832], [1690, 832]]],
  points: { spawn: [260, 930], spitz_spawn: [425, 969] },
  arrivals: {
    peacock: { ksyusha: [530, 900], spitz: [370, 945] },
    plombir: { ksyusha: [938, 900], spitz: [1100, 945] },
    ledenchik: { ksyusha: [1346, 900], spitz: [1180, 945] },
    dining: { ksyusha: [190, 880], spitz: [350, 935] },
  },
  banter: banter('EXP_AT_HAT', 'EXP_AT_KEY'),
  async onEnter(g) {
    movePassengers(g);
    await g.play('express_rear_labels');
    if (g.hasClue('CLUE_STATION_TIME')) await g.play('express_station_time');
    await admitGuests(g);
  },
  objects: {
    door_peacock: sceneObject({
      at: [530, 780],
      click: { size: [230, 579], offset: [-2, 42] },
      approach: { at: [0, 120], face: 'ul' },
      ...cabinDoor('peacock', 'station.door_peacock.inspect'),
    }),
    peacock_door_closed: sceneObject({
      at: [536, 782],
      sprite: { texture: 'train_door_peacock_closed' },
      states: [{ when: 'EXP_DOOR_PEACOCK', visible: false }],
    }),
    feather: sceneObject({
      at: [426, 875],
      scale: 0.55,
      sprite: { texture: 'train_feather' },
      states: [{ when: 'EXP_FEATHER_TAKEN', visible: false }],
      click: { size: [130, 110], offset: [0, 0] },
      approach: { at: [-100, 54], face: 'ur' },
      cursor: 'hand',
      hiddenIf: 'EXP_FEATHER_TAKEN',
      ...pickUp('ITEM_FEATHER', 'EXP_FEATHER_TAKEN', 'station.doors.feather.taken'),
    }),
    door_plombir: sceneObject({
      at: [938, 780],
      click: { size: [230, 579], offset: [-2, 42] },
      approach: { at: [0, 120], face: 'ul' },
      ...cabinDoor('plombir', 'station.door_plombir.inspect'),
    }),
    plombir_door_closed: sceneObject({
      at: [940, 782],
      sprite: { texture: 'train_door_plombir_closed' },
      states: [{ when: 'EXP_DOOR_PLOMBIR', visible: false }],
    }),
    door_ledenchik: sceneObject({
      at: [1346, 780],
      click: { size: [230, 579], offset: [-2, 42] },
      approach: { at: [0, 120], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'ledenchik' }, side: 'up' },
    }),
    // Отвалилась от замка Пломбира, когда его отогрели.
    icicle: sceneObject({
      at: [1050, 850],
      scale: 0.4,
      sprite: { texture: 'train_icicle', rotation: 82 },
      states: [{ when: { not: 'EXP_DOOR_PLOMBIR' }, visible: false }, { when: 'EXP_ICICLE_TAKEN', visible: false }],
      click: { size: [130, 100], offset: [50, 50] },
      approach: { at: [40, 75], face: 'ur' },
      cursor: 'hand',
      enabledIf: 'EXP_DOOR_PLOMBIR', hiddenIf: 'EXP_ICICLE_TAKEN',
      ...pickUp('ITEM_ICICLE', 'EXP_ICICLE_TAKEN', 'station.doors.icicle.taken'),
    }),
    // Фифа выясняет, кто трогал шляпку.
    fifa_hat: sceneObject({
      at: [676, 860], scale: 0.62,
      sprite: { texture: 'fifa_stand', anim: 'fifa_express', speaker: 'fifa', ambient: 'ambient.fifa_sit' },
      states: [{ when: { not: 'EXP_AT_HAT' }, visible: false }],
      click: { size: [100, 195], offset: [0, 2] },
      approach: { at: [-158, 80], face: 'ul' },
      enabledIf: 'EXP_AT_HAT',
      ...passenger('fifa'),
    }),
    ledenchik_hat: sceneObject({
      at: [798, 858], scale: 0.72, flip: true,
      sprite: { texture: 'ledenchik_body', anim: 'ledenchik_express', speaker: 'ledenchik', ambient: 'ambient.ledenchik_sleep' },
      states: [{ when: { not: 'EXP_AT_HAT' }, visible: false }],
      click: { size: [100, 250], offset: [0, 4] },
      approach: { at: [155, 90], face: 'ur' },
      enabledIf: 'EXP_AT_HAT',
      ...passenger('ledenchik'),
    }),
    // Маркиз опять уронил ключ и пришёл с этим к купе Пломбира.
    peacock_key: sceneObject({
      at: [690, 862], scale: 0.76,
      sprite: { texture: 'beloper_body', anim: 'beloper_express', speaker: 'peacock', ambient: 'ambient.beloper_tea' },
      states: [{ when: { not: 'EXP_AT_KEY' }, visible: false }],
      click: { size: [110, 210], offset: [0, 4] },
      approach: { at: [-163, 80], face: 'ul' },
      enabledIf: 'EXP_AT_KEY',
      ...passenger('peacock'),
    }),
    plombir_key: sceneObject({
      at: [812, 858], scale: 0.72, flip: true,
      sprite: { texture: 'plombir_body', anim: 'plombir_express', speaker: 'plombir', ambient: 'ambient.plombir_fan' },
      states: [{ when: { not: 'EXP_AT_KEY' }, visible: false }],
      click: { size: [120, 174], offset: [0, 3] },
      approach: { at: [166, 90], face: 'ur' },
      enabledIf: 'EXP_AT_KEY',
      ...passenger('plombir'),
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
