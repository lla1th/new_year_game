import { defineScreen, sceneObject } from '../../game/scene/define';
import type { ScreenGame } from '../../game/scene/types';
import { clueActions } from './steps';


const teaClue = clueActions('CLUE_TEA');
const frostClue = clueActions('CLUE_SNOWFLAKE');
const stainClue = clueActions('CLUE_STAIN');

// Пятно обычно уже записано при входе в купе. Его область перекрывает грудь Брюзгина.
async function examineStain(g: ScreenGame): Promise<void> {
  if (!g.has('EXP_FIFA_CONFESSED')) return;
  if (!g.hasClue('CLUE_STAIN')) return stainClue.onInspect(g);
  return examine(g);
}

/** Иней виден, только когда Фифа сказала, что Брюзгин холодный: до этого разгадку не подсказываем. */
async function examine(g: ScreenGame): Promise<void> {
  if (!g.has('EXP_FIFA_CONFESSED')) return;
  if (g.hasClue('CLUE_SNOWFLAKE')) return g.say('ksyusha', 'express.find.CLUE_SNOWFLAKE');
  await g.say('ksyusha', 'express.bryuzgin.frozen');
  await frostClue.onInspect(g);
}

export default defineScreen({
  id: 'compartment', district: 'STATION',
  background: 'close_compartment', footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[850,0.96],[930,1.14],[1050,1.27]] },
  walkable: [[[70, 870], [1840, 870], [1840, 1050], [70, 1050]], [[60, 827], [185, 827], [185, 897], [60, 897]]],
  points: { spawn: [357, 980], spitz_spawn: [186, 1014], discovery_guide: [843, 899] },
  async onEnter(g) {
    if (g.has('EXPRESS_VERDICT')) {
      if (!g.has('EXPRESS_SOLVED')) await g.goto('STATION', 'dining');
      return;
    }
    if (g.has('EXPRESS_ENTERED')) return;
    await g.play('express_compartment_intro');
    g.set('EXPRESS_ENTERED');
    g.clue('CLUE_STAIN');
    await g.say('ksyusha', 'express.find.CLUE_STAIN');
    await g.say('spitz', g.hasClue('CLUE_HOTDOG') ? 'express.spitz.hotdog_found' : 'express.spitz.hotdog_search');
    g.checkpoint();
  },
  objects: {
    tea: sceneObject({
      at: [625, 657],
      click: { shape: [[-153,-6],[-153,-111],[-94,-111],[-77,-139],[-43,-139],[-16,-109],[24,-109],[28,-83],[134,-83],[153,-67],[153,-16],[127,0],[-94,0]] },
      approach: { at: [25, 254], face: 'ur' },
      cursor: 'eye',
      async onInspect(g) { if (g.has('EXPRESS_BRYUZGIN_THAWED')) await g.say('ksyusha', 'station.tea.thawed'); else await teaClue.onInspect(g); },
    }),
    pillow: sceneObject({
      at: [1795, 617],
      click: { size: [101, 135], offset: [-0.5, 0] },
      approach: { at: [-75, 294], face: 'ur' },
      cursor: 'hand',
      highlight: { mode: { contour: [[1700,488],[1720,484],[1772,488],[1812,492],[1836,500],[1828,528],[1812,548],[1780,576],[1764,592],[1748,608],[1736,608],[1720,600],[1700,588],[1668,576],[1640,568],[1620,560],[1624,548],[1644,528],[1668,512],[1688,496]] } },
      ...clueActions('CLUE_CRACKER'),
    }),
    bryuzgin: sceneObject({
      at: [1430, 675],
      depthY: 858,
      sprite: { texture: 'bryuzgin_lying' },
      // Он неподвижен с самого начала, а синеву инея показывает cutscenes/express.ts после находки.
      frozen: { until: 'EXPRESS_BRYUZGIN_THAWED' },
      states: [{ when: 'EXPRESS_VERDICT', visible: false }],
      click: { size: [628, 184], offset: [-2, -1] },
      approach: { at: [-395, 245], face: 'ur' },
      cursor: 'talk',
      enabledIf: 'EXP_FIFA_CONFESSED',
      hiddenIf: 'EXPRESS_VERDICT',
      onUse: examine,
      onInspect: examine,
    }),
    stain: sceneObject({
      at: [1524, 555],
      click: { size: [105, 61], offset: [-0.5, 0] },
      approach: { at: [-489, 365], face: 'ur' },
      cursor: 'eye',
      enabledIf: 'EXP_FIFA_CONFESSED',
      hiddenIf: 'EXPRESS_VERDICT',
      onUse: examineStain,
      onInspect: examineStain,
    }),
    to_corridor: sceneObject({
      at: [178, 850],
      click: { size: [320, 742], offset: [-9, 31] },
      approach: { at: [-53, 4], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'STATION', screen: 'corridor' }, side: 'left' },
    }),
  },
});
