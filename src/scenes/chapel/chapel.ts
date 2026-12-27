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
  blockers: [[[355, 797], [716, 797], [716, 842], [355, 842]], [[858, 807], [1332, 807], [1332, 891], [858, 891]]],
  points: { spawn: [300, 920], spitz_spawn: [460, 960] },
  arrivals: {
    square: { ksyusha: [134, 880], spitz: [290, 916] },
    tower: { ksyusha: [1740, 860], spitz: [1580, 913] },
  },
  // Сохранение или перезагрузка посреди эпизода за шпица: клетка снова закрыта, коробки на старте (спека §5.3).
  async onEnter(g) {
    if (g.has('CHAPEL_CAGED') && !g.has('CAGE_DONE')) return g.goto('CHAPEL', 'tower');
    if (!g.has('CAVE_DONE') || g.has('MIDNIGHT') || g.has('CHAPEL_FINALE_SNAIL_SEEN')) return;
    await g.walkTo([1585, 958]);
    g.face('ul');
    await g.dialog('finale_snail');
    g.set('CHAPEL_FINALE_SNAIL_SEEN');
    g.checkpoint();
    await g.walkTo([1783, 860]);
    await g.goto('CHAPEL', 'tower');
  },
  objects: {
    // Улитка, Тик, Так и маятник — жители со спрайтом и зоной разговора
    snail: sceneObject({
      at: [1118, 844], scale: 1.36, sprite: { texture: 'snail_body', ambient: 'ambient.snail' },
      click: { size: [440, 320] }, approach: { at: [467, 114], face: 'ul' }, cursor: 'talk',
      onUse: snailTalk,
    }),
    tik: sceneObject({
      at: [1501, 565], sprite: sprite('tik', 'tik_shelf'),
      click: { size: [120, 150] }, approach: { at: [20, 339], face: 'ur' }, cursor: 'talk', onUse: talker('tik'),
    }),
    tak: sceneObject({
      at: [1617, 565], sprite: sprite('tak', 'tak_shelf'),
      click: { size: [120, 150], offset: [-8, 0] }, approach: { at: [44, 339], face: 'ur' }, cursor: 'talk', onUse: talker('tak'),
    }),
    pendulum: sceneObject({
      at: [754, 795], scale: 0.9, sprite: sprite('pendulum', 'pendulum_swing'),
      click: { size: [124, 224], offset: [0, 5] }, approach: { at: [-190, 145], face: 'ur' }, cursor: 'talk', onUse: talker('pendulum'),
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
      at: [1126, 519], click: { size: [450, 425] }, approach: { at: [0, 430], face: 'ur' }, cursor: 'eye',
      // Контур по рисунку фона, в пикселях экрана.
      highlight: { mode: { contour: [[901, 309], [919, 226], [967, 159], [1040, 112], [1126, 94], [1213, 111], [1284, 157], [1333, 226], [1350, 309], [1332, 390], [1284, 457], [1213, 502], [1126, 519], [1040, 502], [967, 457], [919, 390]] } },
    }),
    bench: sceneObject({
      at: [523, 804], click: { size: [386, 136], offset: [-0.5, 0] }, approach: { at: [1, 100], face: 'ul' }, cursor: 'eye',
      // Контур по рисунку фона, в пикселях экрана.
      highlight: { mode: { contour: [[330, 668], [716, 668], [716, 690], [702, 690], [702, 781], [675, 781], [675, 754], [638, 754], [638, 796], [610, 796], [610, 762], [411, 762], [411, 804], [379, 804], [379, 778], [350, 778], [350, 695], [330, 695]] } },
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
