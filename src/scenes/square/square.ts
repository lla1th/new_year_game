import { defineScreen, sceneObject, rect } from '../../game/scene/define';
import type { ScreenGame } from '../../game/scene/types';
import { FIRST_VISIT, HANG_STAR_FROM_SQUARE } from '../../game/levels/squareSteps';

/** Первый клик по Сплетникову или Карине: они спорят между собой. Дальше, и когда Карина уже на вокзале, — меню тем. */
async function gossipOrTalk(g: ScreenGame, talk: 'penguin' | 'crow') {
  if (g.has('SQUARE_GOSSIP_SEEN') || g.has('STATION_TURNSTILE_OPEN')) return g.openTalk(talk);
  await g.dialog('square_gossip');
  g.set('SQUARE_GOSSIP_SEEN');
}

/*
 * Ёлка (со Светой), ворота и сани открываются отдельными экранами: `tree`, `gate`, `sleigh` (старый формат).
 * `at` — подошвы в пикселях всей панорамы; `click`, `approach` — смещения от `at`.
 * Размер клика — коробка по центру над подошвами (`offset` двигает её).
 */

/** Светящееся окно: по клику за стеклом кто-то проходит. `box` — [x, y, ширина, высота] на фоне. */
const windowTrick = (anim: string, line: string, [x, y, w, h]: [number, number, number, number], stand: [number, number]) => sceneObject({
  at: [x + w / 2, y + h], click: { size: [w, h] },
  approach: { at: [stand[0] - x - w / 2, stand[1] - y - h], face: 'ur' }, cursor: 'eye',
  async onUse(g) {
    await g.play(anim);
    await g.say('ksyusha', line);
  },
});

export default defineScreen({
  id: 'square', district: 'SQUARE',
  background: 'bg_square', width: 4800, footsteps: 'snow', music: 'mus_square',
  backgroundIf: { flag: 'MIDNIGHT', key: 'bg_square_midnight' },
  depthScale: { stops: [[600, 0.44], [690, 0.64], [850, 0.93], [1060, 1.03]] },
  walkable: [
    // У правой лавки мостовая доходит до нижнего ряда клеток, перед её ножкой.
    [[40, 800], [600, 800], [620, 760], [4760, 760], [4760, 1072], [4432, 1072], [4432, 1060], [40, 1060]],
    // Дорожка между каменными опорами арки.
    [[190, 680], [323, 680], [390, 826], [130, 826]],
    // переулок к фабрике (вглубь у витрины слева)
    [[1260, 600], [1420, 600], [1580, 776], [1120, 776]],
    [[1679, 657], [1830, 660], [1823, 761], [1578, 753]],
    [[3660, 680], [3760, 680], [3860, 785], [3560, 785]],
    [[4100, 675], [4205, 675], [4300, 780], [4040, 780]],
    [[4400, 650], [4520, 650], [4590, 785], [4330, 785]],
  ],
  // Основания реквизита и опоры стоящих жителей на мостовой.
  blockers: [rect(2250, 745, 445, 65), rect(633, 750, 173, 53), rect(3420, 725, 115, 42),
    rect(4538, 976, 262, 83),
    // сугроб, который нагрёб Морковкин
    rect(1295, 858, 180, 22), rect(1120, 841, 150, 34),
    rect(1980, 862, 94, 40), rect(2920, 826, 90, 36)],
  points: { spawn: [553, 921], spitz_spawn: [383, 957], contact_minutkin: [2027, 889], contact_penguin: [3264, 701] },
  // Куда встают Ксюша и шпиц, придя с другого экрана (бывшие spawn_from_* / spitz_from_*).
  arrivals: {
    bar: { ksyusha: [903, 837], spitz: [1050, 885] },
    yard: { ksyusha: [1395, 760], spitz: [1540, 802] },
    street: { ksyusha: [363, 839], spitz: [525, 886] },
    chapel: { ksyusha: [3715, 740], spitz: [3570, 805] },
    entrance: { ksyusha: [4455, 760], spitz: [4600, 815] },
    hall: { ksyusha: [1395, 760], spitz: [1540, 802] },
    platform: { ksyusha: [1780, 735], spitz: [1630, 804] },
    tree: { ksyusha: [2552, 883], spitz: [2320, 878] },
    tower: { ksyusha: [2790, 900], spitz: [2620, 931] },
    gate: { ksyusha: [4160, 755], spitz: [4010, 805] },
    sleigh: { ksyusha: [1380, 790], spitz: [1530, 830] },
  },
  // Сохранения, сделанные в полуночной панораме, продолжают финал под ёлкой.
  async onEnter(g) {
    await g.run([{
      ifFlag: 'MIDNIGHT',
      then: [{ ifFlag: 'GAME_COMPLETED', then: [], else: [{ goto: { level: 'SQUARE', screen: 'tree' } }] }],
      else: [{ ifFlag: 'CAVE_DONE', then: [], else: [{ ifFlag: 'SQUARE_REACHED', then: [], else: FIRST_VISIT }] }],
    }]);
  },

  objects: {
    tree: sceneObject({
      at: [2485, 775], approach: { at: [35, 86], face: 'ur' }, cursor: 'eye',
      click: { absolute: true, shape: [[2170, 823], [2180, 670], [2240, 560], [2350, 350], [2430, 155], [2492, 88], [2560, 169], [2640, 370], [2730, 575], [2810, 710], [2800, 823]] },
      // Контур по рисунку фона, в пикселях всей панорамы.
      highlight: { mode: { contour: [[2492, 104], [2524, 176], [2584, 244], [2552, 264], [2628, 344], [2604, 372], [2676, 432], [2652, 452], [2724, 520], [2688, 532], [2776, 616], [2736, 652], [2768, 720], [2684, 752], [2360, 752], [2244, 716], [2260, 664], [2224, 632], [2288, 560], [2264, 544], [2356, 464], [2320, 432], [2396, 348], [2368, 324], [2440, 240], [2420, 220]] } },
      exit: { to: { district: 'SQUARE', screen: 'tree' }, side: 'up' },
      onUse: g => g.goto('SQUARE', 'tree'),
      onInspect: g => g.goto('SQUARE', 'tree'),
      onItem: {
        async ITEM_STAR(g) {
          if (!g.has('MIDNIGHT') && !g.has('SQUARE_STAR_LIT')) await g.run(HANG_STAR_FROM_SQUARE);
          else await g.wrongItem();
        },
      },
    }),
    // Подставка из бара «Без пяти» у скамейки: подсказка, где искать пробку
    bench_coaster: sceneObject({
      at: [741, 751], scale: 0.26, sprite: { texture: 'prop_bar_coaster' },
      states: [{ when: 'SQUARE_BAR_COASTER', visible: false }],
    }),

    minutkin: sceneObject({
      at: [2027, 889], scale: 1.02,
      sprite: { texture: 'square_minutkin', speaker: 'minutkin', ambient: 'ambient.minutkin' },
      click: { size: [112, 297] }, approach: { at: [-146, 36], face: 'ur' }, cursor: 'talk',
      async onUse(g) {
        await g.dialog(g.has('MIDNIGHT') ? 'square_minutkin_midnight' : 'square_minutkin');
      },
    }),
    bell_busker: sceneObject({
      at: [2965, 849], scale: 0.9, flip: true,
      sprite: { texture: 'bell_busker_idle', ambient: 'ambient.bell_busker' },
      frozen: { until: 'MIDNIGHT' },
      click: { size: [116, 244], offset: [3, 1] },
      approach: { at: [-118, 86], face: 'ur' }, cursor: 'talk',
      onUse: g => g.has('MIDNIGHT')
        ? g.say('bell_busker', 'square.bell_busker.talk')
        : g.say('ksyusha', 'square.bell_busker.frozen'),
    }),

    // Куча снега, которую Морковкин гребёт лопатой (остаётся и после того, как он отдал лопату)
    // С новым носом он из неё же лепит снежки и кидает шпицу.
    snowman_pile: sceneObject({
      at: [1385, 878], scale: 0.36, sprite: { texture: 'prop_shed_snowdrift' },
      enabledIf: 'FAIR_SNOWMAN_NOSE', click: { size: [140, 66] }, approach: { at: [150, 52], face: 'ul' }, cursor: 'hand',
      async onUse(g) {
        await g.say('snowman', 'square.snowballs.start');
        await g.play('square_snowballs');
        await g.say('spitz', 'square.snowballs.after');
      },
    }),
    // Мелочи города: окна и снежная шапка на крыше (`cutscenes/squareTricks.ts`)
    window_cat: windowTrick('square_window_cat', 'square.window_cat.look', [598, 250, 72, 68], [710, 870]),
    window_dance: windowTrick('square_window_dance', 'square.window_dance.look', [2800, 535, 90, 55], [2845, 880]),
    window_cake: windowTrick('square_window_cake', 'square.window_cake.look', [3220, 385, 48, 63], [3180, 880]),
    roof_snow: sceneObject({
      at: [1522, 515], click: { absolute: true, shape: [[1436, 490], [1442, 462], [1510, 448], [1576, 462], [1612, 512], [1592, 508], [1510, 484]] },
      approach: { at: [20, 325], face: 'ul' }, cursor: 'hand',
      async onUse(g) {
        await g.play('square_roof_snow');
        await g.say('spitz', 'square.roof_snow.after');
      },
    }),
    // Снеговик гребёт снег в кучу; с пробкой вместо носа — любуется ею (спрайт `snowman_cork`)
    snowman: sceneObject({
      at: [1196, 867], scale: 1.02,
      sprite: { texture: 'snowman_body', anim: 'snowman_sweep', ambient: 'ambient.snowman_sweep', canTurn: true },
      states: [{
        when: 'FAIR_SNOWMAN_NOSE', at: [1204, 866], flip: true, name: 'snowman_cork',
        sprite: { anim: 'snowman_cork_admire', ambient: 'ambient.snowman_cork_admire', speaker: 'snowman' },
      }],
      click: { size: [220, 310], offset: [14, 13] }, approach: { at: [236, 68], face: 'ur' }, cursor: 'talk',
      // Меню тем — `talks.json` → `snowman`
      onUse: g => g.openTalk('snowman'),
      onInspect: g => g.say('ksyusha', g.has('FAIR_SNOWMAN_NOSE') ? 'square.snowman.cork.inspect' : g.hasItem('ITEM_CORK') ? 'square.snowman.fit' : 'square.snowman.inspect'),
      onItem: {
        async ITEM_CORK(g) {
          if (g.has('FAIR_SNOWMAN_NOSE')) return g.wrongItem();
          if (!g.hasItem('ITEM_BULB') && !g.hasSpace()) return g.say('ksyusha', 'common.pickup_inventory_full');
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
      at: [1112, 694], depthY: 689, scale: 0.52, sprite: { texture: 'snowman_window_reflection_idle' },
      states: [{ when: { not: 'FAIR_SNOWMAN_NOSE' }, visible: false }],
    }),
    // Пингвин на лавке
    penguin: sceneObject({
      at: [3264, 726], scale: 0.94, flip: false,
      sprite: { texture: 'penguin_body', anim: 'penguin_sort', ambient: 'ambient.penguin_sort', canTurn: true },
      click: { size: [175, 190], offset: [-2.5, 14] }, approach: { at: [164, 120], face: 'ul' }, cursor: 'talk',
      onUse: g => gossipOrTalk(g, 'penguin'),
    }),
    // Ворона на фонаре; с открытия турникета она кричит новости на перроне (`station/platform.ts`)
    crow: sceneObject({
      at: [3413, 520], scale: 0.8, flip: true, states: [{ when: 'STATION_TURNSTILE_OPEN', visible: false }], hiddenIf: 'STATION_TURNSTILE_OPEN',
      sprite: { texture: 'crow_body', anim: 'crow_shout', ambient: 'ambient.crow_shout', canTurn: true },
      click: { size: [90, 118], offset: [0, 5] }, approach: { at: [-106, 262], face: 'ur' }, cursor: 'talk',
      onUse: g => gossipOrTalk(g, 'crow'),
    }),
    // Зоны выходов и скамейка идут после жителей: при наложении клика побеждает более поздняя (как раньше)
    bench: sceneObject({
      at: [726, 812], click: { size: [194, 147] }, approach: { at: [-8, 68], face: 'ur' }, cursor: 'hand',
      // Контур по рисунку фона, в пикселях всей панорамы.
      highlight: { mode: { contour: [[624, 696], [636, 672], [728, 664], [784, 672], [796, 724], [820, 752], [820, 796], [792, 804], [776, 780], [684, 788], [684, 808], [648, 804]] } },
      async onUse(g) {
        if (g.has('SQUARE_BAR_COASTER')) return g.say('ksyusha', 'square.bench.empty');
        g.set('SQUARE_BAR_COASTER');
        await g.say('ksyusha', 'square.bench.take');
      },
      onInspect: g => g.say('ksyusha', g.has('SQUARE_BAR_COASTER')
        ? 'square.bench.empty' : 'square.bench.inspect'),
    }),
    // Бирюзовая дверь и вывеска — один вход в бар «Без пяти» (`bar.ts`)
    to_bar: sceneObject({
      at: [864, 722], approach: { at: [56, 90], face: 'ul' },
      click: { absolute: true, shape: [[820, 726], [820, 571], [795, 565], [790, 525], [821, 505], [864, 490], [906, 505], [938, 528], [932, 565], [906, 571], [906, 726]] },
      highlight: { mode: { contour: 'click' } },
      exit: { to: { district: 'SQUARE', screen: 'bar' }, side: 'up' },
    }),
    to_chapel: sceneObject({
      at: [3720, 703], approach: { at: [-5, 37], face: 'ur' },
      click: { absolute: true, shape: [[3460, 703], [3452, 470], [3436, 442], [3476, 410], [3470, 360], [3536, 278], [3526, 213], [3578, 158], [3620, 104], [3620, 60], [3672, 32], [3720, 61], [3710, 106], [3758, 145], [3810, 213], [3798, 274], [3888, 366], [3880, 414], [3918, 463], [3908, 602], [3948, 650], [3948, 703]] },
      // Контур по рисунку фона, в пикселях всей панорамы.
      highlight: { mode: { contour: [[3608, 692], [3608, 556], [3648, 488], [3704, 452], [3752, 444], [3816, 484], [3848, 552], [3856, 692]] } },
      exit: { to: { district: 'CHAPEL' }, side: 'right' },
    }),
    to_factory: sceneObject({
      at: [1350, 680], approach: { at: [30, 20], face: 'ul' },
      click: { absolute: true, shape: [[1226, 688], [1226, 472], [1270, 415], [1312, 381], [1366, 418], [1415, 487], [1432, 688]] },
      // Контур по рисунку фона, в пикселях всей панорамы.
      highlight: { mode: { contour: [[1300, 644], [1296, 592], [1336, 576], [1400, 604], [1428, 668], [1404, 692]] } },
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
      at: [257, 758], approach: { at: [0, 0], face: 'ul' },
      click: { absolute: true, shape: [[119, 784], [130, 673], [130, 486], [151, 429],
        [194, 392], [254, 377], [317, 394], [356, 436], [374, 491], [374, 671], [391, 784]] },
      highlight: { mode: { contour: 'click' } },
      exit: { to: { district: 'HOME', screen: 'street' }, side: 'left' },
    }),
    to_station: sceneObject({
      at: [1762, 725], approach: { at: [18, 10], face: 'ul' },
      click: { absolute: true, shape: [[1632, 725], [1651, 494], [1688, 446], [1746, 394], [1791, 407], [1837, 457], [1864, 725]] },
      exit: { to: { district: 'STATION' }, side: 'left' },
    }),
    to_fair: sceneObject({
      at: [4470, 735], approach: { at: [-15, 25], face: 'ur' },
      click: { absolute: true, shape: [[4330, 735], [4340, 481], [4436, 405], [4608, 409], [4710, 273], [4800, 225], [4800, 735]] },
      exit: { to: { district: 'FAIR' }, side: 'right' },
    }),

    // Ворота закрыты / открыты (имена спрайтов для катсцен: gate_closed, gate_open)
    gate: sceneObject({
      at: [4168, 613], scale: 0.25, sprite: { name: 'gate_closed', texture: 'prop_town_gate_closed' },
      states: [{ when: 'GATES_OPEN', sprite: { name: 'gate_open', texture: 'prop_town_gate_open' } }],
      click: { absolute: true, shape: [[3960, 672], [3976, 450], [4018, 356], [4030, 247], [4060, 203], [4065, 143], [4110, 112], [4130, 60], [4166, 60], [4185, 116], [4225, 145], [4228, 207], [4254, 264], [4264, 355], [4305, 465], [4322, 672]] },
      approach: { at: [-2, 72], face: 'ur' },
      exit: { to: { district: 'SQUARE', screen: 'gate' }, side: 'right' },
      onInspect: g => g.goto('SQUARE', 'gate'),
    }),
    // В полуночной панораме звезда уже нарисована.
    tree_star: sceneObject({
      at: [2497, 111], scale: 0.4, sprite: { texture: 'prop_tree_star_lit' },
      states: [{ when: { not: 'SQUARE_STAR_LIT' }, visible: false }, { when: 'MIDNIGHT', visible: false }],
    }),
  },
});
