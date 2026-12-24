import { defineScreen, sceneObject } from '../../game/scene/define';
import type { ScreenGame, SpriteSpec } from '../../game/scene/types';
import { deduce } from './steps';

/*
 * Часовня Мудрой улитки (`docs/QUESTS.md` §2, акты 1 и 5).
 * `at` — подошвы в пикселях; `click`, `approach` — смещения от `at`.
 */

/** Улитка отправляет проверить щеколду; ролик «План Тика и Така» — как клетка захлопнулась на втором этаже. */
async function cageScene(g: ScreenGame): Promise<void> {
  await g.dialog('chapel_cage_intro');
  await g.cutscene('cage_trap');
  g.set('CHAPEL_CAGED');
  await g.goto('CHAPEL', 'tower');
}

async function snailTalk(g: ScreenGame): Promise<void> {
  if (!g.has('CHAPEL_BRIEFED')) {
    await g.dialog('chapel_brief');
    g.set('CHAPEL_BRIEFED');
    g.clue('CLUE_CAT_HAT');
    g.checkpoint();
  } else if (g.has('MIDNIGHT')) {
    await g.say('snail', 'chapel.snail.midnight');
  } else if (g.has('CAVE_DONE')) {
    await g.say('snail', 'chapel.snail.parts');
  } else if (g.has('GATES_OPEN')) {
    await g.say('snail', 'chapel.snail.forest');
  } else if (g.has('DEDUCED')) {
    await g.say('snail', 'chapel.snail.riddle.4');
  } else if (g.has('CAGE_DONE')) {
    await g.say('snail', 'chapel.snail.riddle.3');
    await deduce(g);
  } else if (g.has('CHAPEL_CAGED')) {
    await g.goto('CHAPEL', 'tower');
  } else if (!g.has('EXPRESS_SOLVED')) {
    await g.say('snail', 'chapel.snail.riddle.1');
  } else if (g.has('SVETA_THAWED')) {
    await cageScene(g);
  } else {
    await g.say('snail', 'chapel.snail.riddle.2');
  }
}

const talker = (who: 'tik' | 'tak' | 'pendulum') => async (g: ScreenGame) => {
  await g.say(who, who !== 'pendulum' && g.has('CAGE_DONE') ? `chapel.${who}.sorry` : `chapel.${who}.talk`);
};
const sprite = (texture: string, anim: string): SpriteSpec => ({ texture, anim, ambient: `ambient.${anim}` });

export default defineScreen({
  id: 'chapel', district: 'CHAPEL',
  background: 'bg_chapel', footsteps: 'floor', music: 'mus_chapel',
  depthScale: { stops: [[805, 0.81], [950, 0.96], [1060, 1.02]] },
  walkable: [
    [[40, 825], [1880, 825], [1880, 1060], [40, 1060]],
    [[78, 802], [233, 802], [233, 842], [78, 842]],
    [[1725, 801], [1860, 801], [1860, 848], [1725, 848]],
  ],
  blockers: [[[355, 797], [770, 797], [770, 842], [355, 842]], [[1030, 834], [1230, 834], [1230, 883], [1030, 883]]],
  points: { spawn: [300, 920], spitz_spawn: [380, 960] },
  arrivals: {
    platform: { ksyusha: [730, 935], spitz: [804, 975] },
    square: { ksyusha: [175, 880], spitz: [240, 920] },
    tower: { ksyusha: [1740, 860], spitz: [1660, 900] },
  },
  // Сохранение или перезагрузка посреди эпизода за шпица: клетка снова закрыта, коробки на старте (спека §5.3).
  async onEnter(g) {
    if (g.has('CHAPEL_CAGED') && !g.has('CAGE_DONE')) await g.goto('CHAPEL', 'tower');
  },
  objects: {
    lane_platform: sceneObject({
      at: [525, 840], click: { size: [240, 76], offset: [0, 38] },
      approach: { at: [205, 95], face: 'dl' }, enabledIf: 'SQUARE_REACHED',
      exit: { to: { district: 'STATION', screen: 'platform' }, side: 'down', when: 'SQUARE_REACHED' },
    }),
    // Улитка, Тик, Так и маятник — жители со спрайтом и зоной разговора
    snail: sceneObject({
      at: [1130, 875], scale: 0.86, flip: true, sprite: { texture: 'snail_body', ambient: 'ambient.snail' },
      click: { size: [220, 190], offset: [0, 15] }, approach: { at: [-170, 75], face: 'ur' }, cursor: 'talk',
      onUse: snailTalk,
    }),
    tik: sceneObject({
      at: [1460, 561], sprite: sprite('tik', 'tik_shelf'),
      click: { size: [120, 150] }, approach: { at: [20, 339], face: 'ur' }, cursor: 'talk', onUse: talker('tik'),
    }),
    tak: sceneObject({
      at: [1576, 561], sprite: sprite('tak', 'tak_shelf'),
      click: { size: [120, 150], offset: [-8, 0] }, approach: { at: [44, 339], face: 'ur' }, cursor: 'talk', onUse: talker('tak'),
    }),
    pendulum: sceneObject({
      at: [816, 869], sprite: sprite('pendulum', 'pendulum_swing'),
      click: { size: [150, 260], offset: [-1, 11] }, approach: { at: [134, 71], face: 'ul' }, cursor: 'talk', onUse: talker('pendulum'),
    }),
    door: sceneObject({
      at: [155, 800], click: { size: [308, 550], offset: [-1, 49] }, approach: { at: [15, 70], face: 'ul' }, cursor: 'exit',
      exit: { to: { district: 'SQUARE' }, side: 'left', when: 'TOWER_CABINET_OPEN' },
      async onUse(g) {
        if (g.has('TOWER_CABINET_OPEN')) await g.goto('SQUARE');
        else await g.say('ksyusha', g.has('CHAPEL_BRIEFED') ? 'chapel.door.investigate' : 'chapel.door.locked');
      },
    }),
    clock: sceneObject({
      at: [1130, 630], click: { size: [540, 530] }, approach: { at: [0, 291], face: 'ur' }, cursor: 'eye',
      // Контур по рисунку фона, в пикселях экрана.
      highlight: { mode: { contour: [[852, 364], [880, 228], [956, 136], [1068, 92], [1176, 88], [1288, 132], [1364, 216], [1396, 332], [1388, 444], [1324, 548], [1228, 604], [1112, 632], [1008, 600], [920, 532], [872, 448]] } },
    }),
    bench: sceneObject({
      at: [539, 800], click: { size: [435, 150], offset: [-0.5, 0] }, approach: { at: [1, 100], face: 'ul' }, cursor: 'eye',
      // Контур по рисунку фона, в пикселях экрана.
      highlight: { mode: { contour: [[324, 660], [400, 656], [504, 656], [616, 660], [712, 660], [752, 668], [756, 684], [740, 688], [744, 784], [720, 784], [720, 768], [636, 768], [636, 788], [612, 792], [612, 768], [408, 776], [408, 792], [376, 800], [368, 788], [368, 760], [340, 752], [340, 692], [324, 684]] } },
    }),
    stairs: sceneObject({
      at: [1786, 810], click: { size: [265, 810], offset: [1, 55] }, approach: { at: [-3, 50], face: 'ur' }, cursor: 'exit',
      exit: { to: { district: 'CHAPEL', screen: 'tower' }, side: 'right', when: 'CHAPEL_BRIEFED' },
      async onUse(g) {
        if (g.has('CHAPEL_BRIEFED')) await g.goto('CHAPEL', 'tower');
        else await g.say('ksyusha', 'chapel.stairs.locked');
      },
    }),
  },
});
