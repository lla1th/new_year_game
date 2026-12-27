import { defineScreen, sceneObject } from '../../game/scene/define';
import { banter } from './banter';
import { cabinDoor } from './doors';
import { movePassengers, passenger } from './passengers';
import { clueActions } from './steps';

export default defineScreen({
  id: 'corridor', district: 'STATION',
  background: 'bg_train_corridor', footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[765,0.77],[935,0.96],[1060,1.03]] },
  walkable: [[[65, 775], [180, 775], [200, 838], [1680, 838], [1720, 765], [1850, 765], [1890, 1060], [65, 1060]]],
  blockers: [[[25, 790], [73, 790], [73, 895], [25, 895]], [[1850, 770], [1905, 770], [1905, 857], [1850, 857]]],
  points: { spawn: [300, 930], spitz_spawn: [145, 966] },
  arrivals: {
    dining: { ksyusha: [1760, 865], spitz: [1600, 930] },
    platform: { ksyusha: [150, 887], spitz: [306, 934] },
    samovarova: { ksyusha: [528, 900], spitz: [365, 945] },
    fifa: { ksyusha: [1346, 900], spitz: [1180, 945] },
    compartment: { ksyusha: [984, 900], spitz: [1150, 963] },
  },
  banter: banter('EXP_AT_ICE'),
  async onEnter(g) {
    movePassengers(g);
    await g.play('express_front_labels');
    if (g.has('EXPRESS_ENTERED')) return;
    await g.play('express_corridor_alarm');
    await g.goto('STATION', 'compartment');
  },
  objects: {
    door_left: sceneObject({
      at: [532, 760],
      click: { size: [229, 575], offset: [-2, 56] },
      approach: { at: [-4, 140], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'samovarova' }, side: 'up' },
    }),
    door_bryuzgin: sceneObject({
      at: [936, 760],
      click: { size: [232, 526], offset: [-2, 10] },
      approach: { at: [-11, 140], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'compartment' }, side: 'up' },
    }),
    door_third: sceneObject({
      at: [1345, 760],
      click: { size: [230, 575], offset: [-2, 56] },
      approach: { at: [1, 140], face: 'ul' },
      ...cabinDoor('fifa', 'station.door_third.inspect'),
    }),
    fifa_door_closed: sceneObject({
      at: [1347, 760],
      sprite: { texture: 'train_door_fifa_closed' },
      states: [{ when: 'EXP_DOOR_FIFA', visible: false }],
    }),
    wet_tracks: sceneObject({
      at: [950, 990],
      click: { size: [140, 220] },
      approach: { at: [-195, -30], face: 'ul' },
      cursor: 'eye',
      highlight: { mode: { contour: [[872,776],[928,764],[976,808],[1020,876],[992,916],[948,900],[944,856],[904,836]] } },
      ...clueActions('CLUE_WET_TRACKS'),
    }),
    // Пломбир ищет, где прохладнее, а Самоварова ходит за ним с чаем.
    samovarova_ice: sceneObject({
      at: [664, 862], scale: 0.78,
      sprite: { texture: 'samovarova_body', anim: 'samovarova_express', speaker: 'samovarova', ambient: 'ambient.samovarova_pour' },
      states: [{ when: { not: 'EXP_AT_ICE' }, visible: false }],
      click: { size: [150, 246], offset: [0, 4] },
      approach: { at: [-165, 90], face: 'ul' },
      enabledIf: 'EXP_AT_ICE',
      ...passenger('samovarova'),
    }),
    plombir_ice: sceneObject({
      at: [806, 858], scale: 0.72, flip: true,
      sprite: { texture: 'plombir_body', anim: 'plombir_express', speaker: 'plombir', ambient: 'ambient.plombir_fan' },
      states: [{ when: { not: 'EXP_AT_ICE' }, visible: false }],
      click: { size: [130, 174], offset: [0, 3] },
      approach: { at: [170, 100], face: 'ur' },
      enabledIf: 'EXP_AT_ICE',
      ...passenger('plombir'),
    }),
    to_platform: sceneObject({
      at: [85, 860],
      click: { size: [245, 715], offset: [37.5, 53] },
      approach: { at: [105, 20], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'platform' }, side: 'left' },
    }),
    to_dining: sceneObject({
      at: [1810, 780],
      click: { size: [286, 665], offset: [-33, 75] },
      approach: { at: [-10, 100], face: 'ur' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'dining' }, side: 'right' },
    }),
  },
});
