import { defineScreen, sceneObject, rect } from '../../game/scene/define';
import { AUTO_COURIER, COURIER, FINALE_SQUARE } from '../../game/levels/finale';
import { FIRST_VISIT, HANG_STAR_FROM_SQUARE } from '../../game/levels/squareSteps';

/*
 * Центральная площадь — хаб. Панорама 4320×1080: `bg_square_t23.webp`, после полуночи — `bg_square_midnight_t23.webp`.
 * Ёлка (со Светой), ворота и сани открываются отдельными экранами: `tree`, `gate`, `sleigh` (старый формат).
 * `at` — подошвы в пикселях всей панорамы; `click`, `approach` — смещения от `at`.
 * Размер клика — коробка по центру над подошвами (`offset` двигает её).
 */

/** Полночь пробили, а праздник ещё не завершён: ёлка открывает окно Курьера. */
const courierTime = (g: { has(f: 'MIDNIGHT' | 'GAME_COMPLETED'): boolean }) => g.has('MIDNIGHT') && !g.has('GAME_COMPLETED');

export default defineScreen({
  id: 'square', district: 'SQUARE',
  background: 'bg_square', width: 4320, footsteps: 'snow', music: 'mus_square',
  backgroundIf: { flag: 'MIDNIGHT', key: 'bg_square_midnight' },
  depthScale: { stops: [[600, 0.44], [690, 0.64], [850, 0.93], [1060, 1.03]] },
  walkable: [
    // У правой лавки мостовая доходит до нижнего ряда клеток, перед её ножкой.
    [[40, 760], [4280, 760], [4280, 1072], [3952, 1072], [3952, 1060], [40, 1060]],
    [[30, 680], [95, 680], [132, 780], [30, 780]],
    // переулок к фабрике (вглубь у витрины слева)
    [[780, 600], [940, 600], [1100, 776], [640, 776]],
    [[1199, 657], [1350, 660], [1343, 761], [1098, 753]],
    [[3180, 680], [3280, 680], [3380, 785], [3080, 785]],
    [[3620, 675], [3725, 675], [3820, 780], [3560, 780]],
    [[3920, 650], [4040, 650], [4110, 785], [3850, 785]],
  ],
  // Основания реквизита и опоры стоящих жителей на мостовой.
  blockers: [rect(1850, 745, 360, 42), rect(153, 750, 173, 53), rect(2940, 725, 115, 42),
    rect(48, 952, 90, 51), rect(4058, 976, 262, 83),
    // сугроб, который нагрёб Морковкин
    rect(815, 858, 180, 22)],
  points: { spawn: [300, 900], spitz_spawn: [380, 940] },
  // Куда встают Ксюша и шпиц, придя с другого экрана (бывшие spawn_from_* / spitz_from_*).
  arrivals: {
    street: { ksyusha: [110, 895], spitz: [184, 916] },
    chapel: { ksyusha: [3235, 740], spitz: [3190, 779] },
    entrance: { ksyusha: [3975, 760], spitz: [4030, 815] },
    hall: { ksyusha: [915, 760], spitz: [845, 802] },
    platform: { ksyusha: [1300, 735], spitz: [1360, 795] },
    tree: { ksyusha: [2072, 883], spitz: [1840, 878] },
    tower: { ksyusha: [2365, 891], spitz: [2435, 914] },
    gate: { ksyusha: [3680, 755], spitz: [3610, 805] },
    sleigh: { ksyusha: [900, 790], spitz: [840, 830] },
  },
  // Полночь пробили в башне → праздник на площади (один раз); пещера пройдена, а башня ещё нет → ждём;
  // иначе первый приход (M1).
  onEnter: g => g.run([{
    ifFlag: 'MIDNIGHT',
    then: [{ ifFlag: 'GAME_COMPLETED', then: [], else: [{
      ifFlag: 'MIDNIGHT_SQUARE',
      then: [{ ifFlag: 'MIDNIGHT_SQUARE_INTRO_SEEN', then: AUTO_COURIER }],
      else: FINALE_SQUARE,
    }] }],
    else: [{ ifFlag: 'CAVE_DONE', then: [], else: [{ ifFlag: 'SQUARE_REACHED', then: [], else: FIRST_VISIT }] }],
  }]),

  objects: {
    tree: sceneObject({
      at: [2005, 775], approach: { at: [35, 86], face: 'ur' }, cursor: 'eye',
      click: { absolute: true, shape: [[1690, 823], [1700, 670], [1760, 560], [1870, 350], [1950, 155], [2012, 88], [2080, 169], [2160, 370], [2250, 575], [2330, 710], [2320, 823]] },
      // Контур по рисунку фона, в пикселях всей панорамы.
      highlight: { mode: { contour: [[2012, 104], [2044, 176], [2104, 244], [2072, 264], [2148, 344], [2124, 372], [2196, 432], [2172, 452], [2244, 520], [2208, 532], [2296, 616], [2256, 652], [2288, 720], [2204, 752], [1880, 752], [1764, 716], [1780, 664], [1744, 632], [1808, 560], [1784, 544], [1876, 464], [1840, 432], [1916, 348], [1888, 324], [1960, 240], [1940, 220]] } },
      exit: { to: { district: 'SQUARE', screen: 'tree' }, side: 'up', when: g => !courierTime(g) },
      async onUse(g) {
        if (courierTime(g)) await g.run(COURIER);
        else await g.goto('SQUARE', 'tree');
      },
      async onInspect(g) {
        if (courierTime(g)) await g.say('ksyusha', 'square.tree.lit');
        else await g.goto('SQUARE', 'tree');
      },
      onItem: {
        async ITEM_STAR(g) {
          if (!courierTime(g) && !g.has('SQUARE_STAR_LIT')) await g.run(HANG_STAR_FROM_SQUARE);
          else await g.wrongItem();
        },
      },
    }),
    // Пробка на скамейке
    bench_cork: sceneObject({
      at: [261, 808], scale: 0.3, sprite: { texture: 'prop_champagne_cork' },
      states: [{ when: 'FAIR_SNOWMAN_NOSE', visible: false }, { when: { hasItem: 'ITEM_CORK' }, visible: false }],
    }),

    minutkin: sceneObject({
      at: [467, 918], scale: 1.02,
      sprite: { texture: 'square_minutkin', speaker: 'minutkin', ambient: 'ambient.minutkin' },
      click: { size: [120, 346] }, approach: { at: [-111, 32], face: 'ur' }, cursor: 'talk',
      async onUse(g) {
        await g.dialog(g.has('MIDNIGHT') ? 'square_minutkin_midnight' : 'square_minutkin');
      },
    }),
    bell_busker: sceneObject({
      at: [2485, 849], scale: 0.85, flip: true,
      sprite: { texture: 'bell_busker_idle', ambient: 'ambient.bell_busker' },
      frozen: { until: 'MIDNIGHT' },
      click: { size: [128, 281], offset: [0, 4] },
      approach: { at: [-118, 86], face: 'ur' }, cursor: 'talk',
      onUse: g => g.has('MIDNIGHT')
        ? g.say('bell_busker', 'square.bell_busker.talk')
        : g.say('ksyusha', 'square.bell_busker.frozen'),
    }),

    // Куча снега, которую Морковкин гребёт лопатой (остаётся и после того, как он отдал лопату)
    snowman_pile: sceneObject({ at: [905, 878], scale: 0.36, sprite: { texture: 'prop_shed_snowdrift' } }),
    // Снеговик гребёт снег в кучу; с пробкой вместо носа — любуется ею (спрайт `snowman_cork`)
    snowman: sceneObject({
      at: [716, 867], scale: 1.02,
      sprite: { texture: 'snowman_body', anim: 'snowman_sweep', ambient: 'ambient.snowman_sweep', canTurn: true },
      states: [{
        when: 'FAIR_SNOWMAN_NOSE', at: [724, 866], flip: true, name: 'snowman_cork',
        sprite: { anim: 'snowman_cork_admire', ambient: 'ambient.snowman_cork_admire', speaker: 'snowman' },
      }],
      click: { size: [220, 240], offset: [14, 13] }, approach: { at: [-181, 83], face: 'ur' }, cursor: 'talk',
      // Меню тем — `talks.json` → `snowman`
      onUse: g => g.openTalk('snowman'),
      onItem: {
        async ITEM_CORK(g) {
          if (g.has('FAIR_SNOWMAN_NOSE')) return g.wrongItem();
          g.take('ITEM_CORK'); g.set('FAIR_SNOWMAN_NOSE');
          await g.say('snowman', 'square.snowman.cork');
          await g.say('snowman', 'square.snowman.gift');
          g.give('ITEM_BULB'); g.give('ITEM_SHOVEL');
          await g.say('ksyusha', 'fair.bulb.got');
        },
      },
    }),
    // Отражение Снеговика в окне
    snowman_window_reflection: sceneObject({
      at: [632, 694], depthY: 689, scale: 0.52, sprite: { texture: 'snowman_window_reflection_idle' },
      states: [{ when: { not: 'FAIR_SNOWMAN_NOSE' }, visible: false }],
    }),
    // Пингвин на лавке
    penguin: sceneObject({
      at: [2784, 726], scale: 0.94, flip: false,
      sprite: { texture: 'penguin_body', anim: 'penguin_sort', ambient: 'ambient.penguin_sort', canTurn: true },
      click: { size: [175, 190], offset: [-2.5, 14] }, approach: { at: [83, 53], face: 'ul' }, cursor: 'talk',
      onUse: g => g.openTalk('penguin'),
    }),
    // Ворона на фонаре; с открытия турникета она кричит новости на перроне (`station/platform.ts`)
    crow: sceneObject({
      at: [2933, 492], scale: 0.93, flip: true, states: [{ when: 'STATION_TURNSTILE_OPEN', visible: false }], hiddenIf: 'STATION_TURNSTILE_OPEN',
      sprite: { texture: 'crow_body', anim: 'crow_shout', ambient: 'ambient.crow_shout', canTurn: true },
      click: { size: [100, 125], offset: [0, 30] }, approach: { at: [-106, 290], face: 'ur' }, cursor: 'talk',
      onUse: g => g.openTalk('crow'),
    }),
    // Зоны выходов и скамейка идут после жителей: при наложении клика побеждает более поздняя (как раньше)
    gift_bell: sceneObject({
      at: [1082, 772], scale: 0.39, sprite: { texture: 'ITEM_GIFT_BELL' },
      states: [{ when: { not: 'FACTORY_PRYANYA_HEARD' }, visible: false }, { when: 'SQUARE_GIFT_BELL_GONE', visible: false }],
      enabledIf: 'FACTORY_PRYANYA_HEARD', hiddenIf: 'SQUARE_GIFT_BELL_GONE',
      click: { size: [104, 104], offset: [0, 8] },
      approach: { at: [100, 88], face: 'ul' }, cursor: 'hand',
      async onUse(g) {
        if (!g.has('FACTORY_PRYANYA_HEARD') || g.has('SQUARE_GIFT_BELL_GONE')) return;
        g.give('ITEM_GIFT_BELL');
        if (!g.hasItem('ITEM_GIFT_BELL')) return;
        g.set('SQUARE_GIFT_BELL_GONE');
        g.checkpoint();
        await g.say('ksyusha', 'square.gift_bell.take');
      },
    }),
    bench: sceneObject({
      at: [246, 812], click: { size: [194, 147] }, approach: { at: [-8, 68], face: 'ur' }, cursor: 'hand',
      // Контур по рисунку фона, в пикселях всей панорамы.
      highlight: { mode: { contour: [[144, 696], [156, 672], [248, 664], [304, 672], [316, 724], [340, 752], [340, 796], [312, 804], [296, 780], [204, 788], [204, 808], [168, 804]] } },
      async onUse(g) {
        // Пробка берётся один раз и только пока Снеговик без носа.
        if (g.has('FAIR_SNOWMAN_NOSE') || !g.giveOnce('ITEM_CORK')) return g.say('ksyusha', 'square.bench.inspect');
        await g.say('ksyusha', 'square.bench.take');
      },
    }),
    to_chapel: sceneObject({
      at: [3232, 703], approach: { at: [3, 37], face: 'ur' },
      click: { absolute: true, shape: [[3020, 703], [3036, 469], [3080, 374], [3112, 348], [3136, 280], [3188, 222], [3220, 222], [3268, 276], [3296, 368], [3344, 419], [3396, 703]] },
      // Контур по рисунку фона, в пикселях всей панорамы.
      highlight: { mode: { contour: [[3144, 692], [3144, 596], [3172, 548], [3212, 520], [3248, 516], [3292, 544], [3316, 592], [3320, 692]] } },
      exit: { to: { district: 'CHAPEL' }, side: 'right' },
    }),
    to_factory: sceneObject({
      at: [870, 680], approach: { at: [30, 20], face: 'ul' },
      click: { absolute: true, shape: [[746, 688], [746, 472], [790, 415], [832, 381], [886, 418], [935, 487], [952, 688]] },
      // Контур по рисунку фона, в пикселях всей панорамы.
      highlight: { mode: { contour: [[820, 644], [816, 592], [856, 576], [920, 604], [948, 668], [924, 692]] } },
      exit: {
        to: g => g.has('SLEIGH_MOVED') && !g.has('FACTORY_RECONCILED')
          ? { district: 'FACTORY' } : { district: 'SQUARE', screen: 'sleigh' },
        side: 'left',
      },
      onItem: {
        async ITEM_SLEIGH_KEY(g) {
          if (g.has('FACTORY_RECONCILED') || g.has('SLEIGH_MOVED')) await g.wrongItem();
          else await g.goto('SQUARE', 'sleigh');
        },
      },
    }),
    to_home: sceneObject({
      at: [52, 953], click: { size: [144, 580], offset: [20, 0] }, approach: { at: [57, -88], face: 'ul' },
      exit: { to: { district: 'HOME', screen: 'street' }, side: 'left' },
    }),
    to_station: sceneObject({
      at: [1282, 725], approach: { at: [18, 10], face: 'ul' },
      click: { absolute: true, shape: [[1152, 725], [1171, 494], [1208, 446], [1266, 394], [1311, 407], [1357, 457], [1384, 725]] },
      exit: { to: { district: 'STATION' }, side: 'left' },
    }),
    to_fair: sceneObject({
      at: [3990, 735], approach: { at: [-15, 25], face: 'ur' },
      click: { absolute: true, shape: [[3850, 735], [3860, 481], [3956, 405], [4128, 409], [4230, 273], [4320, 225], [4320, 735]] },
      exit: { to: { district: 'FAIR' }, side: 'right' },
    }),

    // Ворота закрыты / открыты (имена спрайтов для катсцен: gate_closed, gate_open)
    gate: sceneObject({
      at: [3682, 627], scale: 0.56, sprite: { name: 'gate_closed', texture: 'prop_town_gate_closed' },
      states: [{ when: 'GATES_OPEN', sprite: { name: 'gate_open', texture: 'prop_town_gate_open' } }],
      click: { absolute: true, shape: [[3480, 672], [3496, 450], [3538, 356], [3550, 247], [3580, 203], [3585, 143], [3630, 112], [3650, 60], [3686, 60], [3705, 116], [3745, 145], [3748, 207], [3774, 264], [3784, 355], [3825, 465], [3842, 672]] },
      approach: { at: [-2, 128], face: 'ur' },
      exit: { to: { district: 'SQUARE', screen: 'gate' }, side: 'right' },
      onInspect: g => g.goto('SQUARE', 'gate'),
    }),
    // В полуночной панораме звезда уже нарисована.
    tree_star: sceneObject({
      at: [2017, 111], scale: 0.4, sprite: { texture: 'prop_tree_star_lit' },
      states: [{ when: { not: 'SQUARE_STAR_LIT' }, visible: false }, { when: 'MIDNIGHT', visible: false }],
    }),
  },
});
