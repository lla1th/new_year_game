import { defineScreen, sceneObject } from '../../game/scene/define';
import { clueActions } from './steps';

export default defineScreen({
  id: 'fifa', district: 'STATION',
  background: 'train_fifa', footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[850,0.96],[930,1.14],[1050,1.27]] },
  walkable: [[[70, 873], [1840, 873], [1840, 1050], [70, 1050]], [[60, 824], [260, 824], [260, 904], [60, 904]]],
  points: { spawn: [345, 935], spitz_spawn: [245, 966] },
  onEnter: async g => { if (!g.has('EXPRESS_FIFA_STOOD')) await g.play('express_hatbox_glow'); },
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
    hatbox: sceneObject({
      at: [504, 681],
      click: { size: [122, 98] },
      approach: { at: [20, 230], face: 'ul' },
      cursor: 'eye',
      // Осматривается один раз; у Фифы об этом можно спросить в ресторане.
      async onInspect(g) {
        if (g.has('EXPRESS_SOLVED')) return g.say('ksyusha', 'station.hatbox.empty');
        if (g.hasClue('CLUE_HATBOX')) return g.say('ksyusha', 'station.hatbox.again');
        g.clue('CLUE_HATBOX');
        await g.say('ksyusha', 'station.hatbox.inspect');
        g.checkpoint();
      },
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
