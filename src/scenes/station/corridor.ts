import { defineScreen, sceneObject } from '../../game/scene/define';
import { clueActions } from './steps';

export default defineScreen({
  id: 'corridor', district: 'STATION',
  background: 'bg_train_corridor', footsteps: 'floor', music: 'mus_mystery',
  depthScale: { stops: [[765,0.77],[935,0.96],[1060,1.03]] },
  walkable: [[[65, 775], [180, 775], [200, 838], [1680, 838], [1720, 765], [1850, 765], [1890, 1060], [65, 1060]]],
  blockers: [[[25, 790], [73, 790], [73, 895], [25, 895]], [[1850, 770], [1905, 770], [1905, 857], [1850, 857]]],
  points: { spawn: [300, 930], spitz_spawn: [220, 960] },
  arrivals: {
    dining: { ksyusha: [1760, 865], spitz: [1740, 930] },
    platform: { ksyusha: [205, 895], spitz: [270, 935] },
    samovarova: { ksyusha: [528, 900], spitz: [468, 945] },
    fifa: { ksyusha: [1346, 900], spitz: [1286, 945] },
    compartment: { ksyusha: [925, 891], spitz: [865, 938] },
  },
  async onEnter(g) {
    await g.play('express_front_labels');
    if (g.has('EXPRESS_ENTERED')) return;
    await g.play('express_corridor_alarm');
    await g.goto('STATION', 'compartment');
  },
  objects: {
    door_left: sceneObject({
      at: [532, 760],
      click: { size: [183, 450], offset: [-0.5, 0] },
      approach: { at: [-4, 140], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'samovarova' }, side: 'up' },
    }),
    door_bryuzgin: sceneObject({
      at: [936, 760],
      click: { size: [205, 450], offset: [-0.5, 0] },
      approach: { at: [-11, 140], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'compartment' }, side: 'up' },
    }),
    door_third: sceneObject({
      at: [1345, 760],
      click: { size: [190, 450] },
      approach: { at: [1, 140], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'fifa' }, side: 'up' },
    }),
    wet_tracks: sceneObject({
      at: [950, 990],
      click: { size: [140, 220] },
      approach: { at: [0, -30], face: 'ul' },
      cursor: 'eye',
      highlight: { mode: { contour: [[872,776],[928,764],[976,808],[1020,876],[992,916],[948,900],[944,856],[904,836]] } },
      ...clueActions('CLUE_WET_TRACKS'),
    }),
    to_platform: sceneObject({
      at: [85, 860],
      click: { size: [170, 380] },
      approach: { at: [105, 20], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'platform' }, side: 'left' },
    }),
    to_dining: sceneObject({
      at: [1810, 780],
      click: { size: [220, 400] },
      approach: { at: [-10, 100], face: 'ur' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'dining' }, side: 'right' },
    }),
  },
});
