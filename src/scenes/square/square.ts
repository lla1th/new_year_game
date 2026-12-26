import { defineScreen, sceneObject, rect } from '../../game/scene/define';
import type { FlagId } from '../../game/data/types';
import type { ScreenGame } from '../../game/scene/types';
import { FIRST_VISIT, HANG_STAR_FROM_SQUARE } from '../../game/levels/squareSteps';

/** Первый клик по Сплетникову или Карине: они спорят между собой. Дальше, и когда Карина уже на вокзале, — меню тем. */
async function gossipOrTalk(g: ScreenGame, talk: 'penguin' | 'crow') {
  if (g.has('SQUARE_GOSSIP_SEEN') || g.has('STATION_TURNSTILE_OPEN')) return g.openTalk(talk);
  await g.dialog('square_gossip');
  g.set('SQUARE_GOSSIP_SEEN');
}

/*
 * Центральная площадь — хаб. Панорама 6480×1080 с восточным крылом bg_annex: `bg_square_dark_t23.webp` (огни дел — `squareMotion.ts`), после полуночи — `bg_square_midnight_t23.webp`.
 * Ёлка (со Светой), ворота и сани открываются отдельными экранами: `tree`, `gate`, `sleigh` (старый формат).
 * `at` — подошвы в пикселях всей панорамы; `click`, `approach` — смещения от `at`.
 * Размер клика — коробка по центру над подошвами (`offset` двигает её).
 */

/** Кто или что появляется на площади после дела; дальше стоит там до конца игры. */
const guest = (texture: string, when: FlagId, line: string, o: {
  at: [number, number]; scale: number; size: [number, number]; offset?: [number, number]; approach: [number, number]; cursor: 'hand' | 'eye';
}) => sceneObject({
  at: o.at, scale: o.scale, sprite: { texture }, states: [{ when: { not: when }, visible: false }],
  enabledIf: when, click: { size: o.size, offset: o.offset }, approach: { at: o.approach, face: 'ur' }, cursor: o.cursor,
  onUse: g => g.say('ksyusha', line),
});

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
  background: 'bg_square', width: 6480, footsteps: 'snow', music: 'mus_square',
  backgroundIf: { flag: 'MIDNIGHT', key: 'bg_square_midnight' },
  depthScale: { stops: [[600, 0.44], [690, 0.64], [850, 0.93], [1060, 1.03]] },
  walkable: [
    // У правой лавки мостовая доходит до нижнего ряда клеток, перед её ножкой.
    [[40, 760], [6440, 760], [6440, 1072], [3952, 1072], [3952, 1060], [40, 1060]],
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
    sorting: { ksyusha: [1100, 910], spitz: [1180, 930] },
    press: { ksyusha: [2890, 915], spitz: [2970, 935] },
    pond: { ksyusha: [3690, 912], spitz: [3610, 935] },
    post: { ksyusha: [4825, 808], spitz: [4740, 845] },
    rink: { ksyusha: [6010, 808], spitz: [6100, 845] },
    street: { ksyusha: [110, 895], spitz: [184, 916] },
    chapel: { ksyusha: [3235, 740], spitz: [3190, 779] },
    entrance: { ksyusha: [3975, 760], spitz: [4030, 815] },
    hall: { ksyusha: [915, 760], spitz: [845, 802] },
    yard: { ksyusha: [915, 760], spitz: [845, 802] },
    platform: { ksyusha: [1300, 735], spitz: [1360, 795] },
    tree: { ksyusha: [2072, 883], spitz: [1840, 878] },
    tower: { ksyusha: [2365, 891], spitz: [2441, 919] },
    gate: { ksyusha: [3680, 755], spitz: [3750, 805] },
    bar: { ksyusha: [452, 822], spitz: [540, 850] },
    sleigh: { ksyusha: [1090, 835], spitz: [1240, 880] },
  },
  // Сохранения, сделанные в полуночной панораме, продолжают финал под ёлкой.
  onEnter: g => g.run([{
    ifFlag: 'MIDNIGHT',
    then: [{ ifFlag: 'GAME_COMPLETED', then: [], else: [{ goto: { level: 'SQUARE', screen: 'tree' } }] }],
    else: [{ ifFlag: 'CAVE_DONE', then: [], else: [{ ifFlag: 'SQUARE_REACHED', then: [], else: FIRST_VISIT }] }],
  }]),

  objects: {
    lane_sorting: sceneObject({
      at: [1190, 840], click: { size: [240, 76], offset: [0, 38] },
      approach: { at: [170, 75], face: 'dl' }, enabledIf: 'SQUARE_REACHED',
      exit: { to: { district: 'SQUARE', screen: 'sorting' }, side: 'down', when: 'SQUARE_REACHED' },
    }),
    lane_press: sceneObject({
      at: [2720, 840], click: { size: [240, 76], offset: [0, 38] },
      approach: { at: [170, 75], face: 'dl' }, enabledIf: 'SQUARE_REACHED',
      exit: { to: { district: 'SQUARE', screen: 'press' }, side: 'down', when: 'SQUARE_REACHED' },
    }),
    lane_pond: sceneObject({
      at: [3860, 840], click: { size: [240, 76], offset: [0, 38] },
      approach: { at: [-170, 75], face: 'dr' }, enabledIf: 'SQUARE_REACHED',
      exit: { to: { district: 'SQUARE', screen: 'pond' }, side: 'down', when: 'SQUARE_REACHED' },
    }),
    to_post: sceneObject({
      at: [4825, 710], approach: { at: [0, 98], face: 'ul' },
      click: { size: [485, 650] },
      exit: { to: { district: 'SQUARE', screen: 'post' }, side: 'up' },
    }),
    to_rink: sceneObject({
      at: [6010, 715], approach: { at: [0, 93], face: 'ur' },
      click: { size: [670, 590] },
      exit: { to: { district: 'SQUARE', screen: 'rink' }, side: 'up' },
    }),
    tree: sceneObject({
      at: [2005, 775], approach: { at: [35, 86], face: 'ur' }, cursor: 'eye',
      click: { absolute: true, shape: [[1690, 823], [1700, 670], [1760, 560], [1870, 350], [1950, 155], [2012, 88], [2080, 169], [2160, 370], [2250, 575], [2330, 710], [2320, 823]] },
      // Контур по рисунку фона, в пикселях всей панорамы.
      highlight: { mode: { contour: [[2012, 104], [2044, 176], [2104, 244], [2072, 264], [2148, 344], [2124, 372], [2196, 432], [2172, 452], [2244, 520], [2208, 532], [2296, 616], [2256, 652], [2288, 720], [2204, 752], [1880, 752], [1764, 716], [1780, 664], [1744, 632], [1808, 560], [1784, 544], [1876, 464], [1840, 432], [1916, 348], [1888, 324], [1960, 240], [1940, 220]] } },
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
      at: [261, 808], scale: 0.3, sprite: { texture: 'prop_bar_coaster' },
      states: [{ when: 'SQUARE_BAR_COASTER', visible: false }],
    }),

    minutkin: sceneObject({
      at: [1547, 889], scale: 1.02,
      sprite: { texture: 'square_minutkin', speaker: 'minutkin', ambient: 'ambient.minutkin' },
      click: { size: [120, 346] }, approach: { at: [-146, 36], face: 'ur' }, cursor: 'talk',
      async onUse(g) {
        await g.dialog(g.has('MIDNIGHT') ? 'square_minutkin_midnight' : 'square_minutkin');
      },
    }),
    bell_busker: sceneObject({
      at: [2485, 849], scale: 0.9, flip: true,
      sprite: { texture: 'bell_busker_idle', ambient: 'ambient.bell_busker' },
      frozen: { until: 'MIDNIGHT' },
      click: { size: [132, 278], offset: [3, 1] },
      approach: { at: [-118, 86], face: 'ur' }, cursor: 'talk',
      onUse: g => g.has('MIDNIGHT')
        ? g.say('bell_busker', 'square.bell_busker.talk')
        : g.say('ksyusha', 'square.bell_busker.frozen'),
    }),

    // Куча снега, которую Морковкин гребёт лопатой (остаётся и после того, как он отдал лопату)
    // С новым носом он из неё же лепит снежки и кидает шпицу.
    snowman_pile: sceneObject({
      at: [905, 878], scale: 0.36, sprite: { texture: 'prop_shed_snowdrift' },
      enabledIf: 'FAIR_SNOWMAN_NOSE', click: { size: [140, 66] }, approach: { at: [150, 52], face: 'ul' }, cursor: 'hand',
      async onUse(g) {
        await g.say('snowman', 'square.snowballs.start');
        await g.play('square_snowballs');
        await g.say('spitz', 'square.snowballs.after');
      },
    }),
    // Город оживает от дел Ксюши: тележка — после ярмарки, санки — после цеха, приезжие — после экспресса, жители — после пещеры
    gift_sled: guest('prop_square_gift_sled', 'FACTORY_VALVE_ON', 'square.gift_sled.look', { at: [542, 786], scale: 0.49, size: [178, 122], approach: [-120, 94], cursor: 'hand' }),
    travellers: guest('square_travellers', 'EXPRESS_SOLVED', 'square.travellers.look', { at: [1050, 768], scale: 0.39, size: [184, 204], approach: [122, 86], cursor: 'eye' }),
    crowd: guest('square_crowd_back', 'CAVE_DONE', 'square.crowd.look', { at: [2005, 805], scale: 0.84, size: [590, 185], offset: [0, -65], approach: [-80, 111], cursor: 'eye' }),
    // Мелочи города: окна и снежная шапка на крыше (`cutscenes/squareTricks.ts`)
    window_cat: windowTrick('square_window_cat', 'square.window_cat.look', [118, 250, 72, 68], [230, 870]),
    window_dance: windowTrick('square_window_dance', 'square.window_dance.look', [2320, 535, 90, 55], [2365, 880]),
    window_cake: windowTrick('square_window_cake', 'square.window_cake.look', [2740, 385, 48, 63], [2700, 880]),
    roof_snow: sceneObject({
      at: [1042, 515], click: { absolute: true, shape: [[956, 490], [962, 462], [1030, 448], [1096, 462], [1132, 512], [1112, 508], [1030, 484]] },
      approach: { at: [20, 325], face: 'ul' }, cursor: 'hand',
      async onUse(g) {
        await g.play('square_roof_snow');
        await g.say('spitz', 'square.roof_snow.after');
      },
    }),
    // Снеговик гребёт снег в кучу; с пробкой вместо носа — любуется ею (спрайт `snowman_cork`)
    snowman: sceneObject({
      at: [716, 867], scale: 1.02,
      sprite: { texture: 'snowman_body', anim: 'snowman_sweep', ambient: 'ambient.snowman_sweep', canTurn: true },
      states: [{
        when: 'FAIR_SNOWMAN_NOSE', at: [724, 866], flip: true, name: 'snowman_cork',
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
      at: [632, 694], depthY: 689, scale: 0.52, sprite: { texture: 'snowman_window_reflection_idle' },
      states: [{ when: { not: 'FAIR_SNOWMAN_NOSE' }, visible: false }],
    }),
    // Пингвин на лавке
    penguin: sceneObject({
      at: [2784, 726], scale: 0.94, flip: false,
      sprite: { texture: 'penguin_body', anim: 'penguin_sort', ambient: 'ambient.penguin_sort', canTurn: true },
      click: { size: [175, 190], offset: [-2.5, 14] }, approach: { at: [159, 84], face: 'ul' }, cursor: 'talk',
      onUse: g => gossipOrTalk(g, 'penguin'),
    }),
    // Ворона на фонаре; с открытия турникета она кричит новости на перроне (`station/platform.ts`)
    crow: sceneObject({
      at: [2933, 520], scale: 0.8, flip: true, states: [{ when: 'STATION_TURNSTILE_OPEN', visible: false }], hiddenIf: 'STATION_TURNSTILE_OPEN',
      sprite: { texture: 'crow_body', anim: 'crow_shout', ambient: 'ambient.crow_shout', canTurn: true },
      click: { size: [90, 118], offset: [0, 5] }, approach: { at: [-106, 262], face: 'ur' }, cursor: 'talk',
      onUse: g => gossipOrTalk(g, 'crow'),
    }),
    // Зоны выходов и скамейка идут после жителей: при наложении клика побеждает более поздняя (как раньше)
    bench: sceneObject({
      at: [246, 812], click: { size: [194, 147] }, approach: { at: [-8, 68], face: 'ur' }, cursor: 'hand',
      // Контур по рисунку фона, в пикселях всей панорамы.
      highlight: { mode: { contour: [[144, 696], [156, 672], [248, 664], [304, 672], [316, 724], [340, 752], [340, 796], [312, 804], [296, 780], [204, 788], [204, 808], [168, 804]] } },
      async onUse(g) {
        if (g.has('SQUARE_BAR_COASTER')) return g.say('ksyusha', 'square.bench.empty');
        g.set('SQUARE_BAR_COASTER');
        await g.say('ksyusha', 'square.bench.take');
      },
      onInspect: g => g.say('ksyusha', g.has('SQUARE_BAR_COASTER')
        ? 'square.bench.empty' : 'square.bench.inspect'),
    }),
    // Подставка со скамейки подсказывает, куда идти за пробкой.
    pub_sign: sceneObject({
      at: [378, 524], scale: 1 / 3, sprite: { texture: 'prop_bar_sign_off' },
      states: [{ when: 'SQUARE_BAR_COASTER', name: 'pub_sign_lit', sprite: { texture: 'prop_bar_sign_on' } }],
    }),
    // Бирюзовая дверь и вывеска — один вход в бар «Без пяти» (`bar.ts`)
    to_bar: sceneObject({
      at: [384, 722], approach: { at: [56, 90], face: 'ul' },
      click: { absolute: true, shape: [[344, 722], [344, 572], [362, 542], [362, 524], [334, 524], [334, 480], [378, 464], [422, 480], [422, 524], [408, 524], [408, 542], [424, 572], [424, 722]] },
      highlight: { mode: { contour: 'click' } },
      exit: { to: { district: 'SQUARE', screen: 'bar' }, side: 'up' },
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
      at: [3688, 613], scale: 0.25, sprite: { name: 'gate_closed', texture: 'prop_town_gate_closed' },
      states: [{ when: 'GATES_OPEN', sprite: { name: 'gate_open', texture: 'prop_town_gate_open' } }],
      click: { absolute: true, shape: [[3480, 672], [3496, 450], [3538, 356], [3550, 247], [3580, 203], [3585, 143], [3630, 112], [3650, 60], [3686, 60], [3705, 116], [3745, 145], [3748, 207], [3774, 264], [3784, 355], [3825, 465], [3842, 672]] },
      approach: { at: [-2, 72], face: 'ur' },
      exit: { to: { district: 'SQUARE', screen: 'gate' }, side: 'right' },
      onInspect: g => g.goto('SQUARE', 'gate'),
    }),
    // Тент перед фасадами принимает клик раньше часовни и ворот.
    cocoa_cart: sceneObject({
      at: [3456, 850], scale: 0.865, sprite: { texture: 'prop_square_cocoa_cart' },
      states: [{ when: { not: 'FAIR_LIT' }, visible: false }],
      enabledIf: 'FAIR_LIT', click: { shape: [[-178, -125], [-124, -146], [-124, -251], [-158, -265],
        [-91, -352], [-22, -377], [10, -415], [53, -375], [117, -345], [179, -269],
        [146, -257], [146, -148], [122, -116], [150, -64], [132, -4], [-92, -4], [-106, -88]] },
      approach: { at: [-268, 32], face: 'ur' }, cursor: 'eye',
      onUse: g => g.say('ksyusha', 'square.cocoa_cart.look'),
    }),
    // В полуночной панораме звезда уже нарисована.
    tree_star: sceneObject({
      at: [2017, 111], scale: 0.4, sprite: { texture: 'prop_tree_star_lit' },
      states: [{ when: { not: 'SQUARE_STAR_LIT' }, visible: false }, { when: 'MIDNIGHT', visible: false }],
    }),
  },
});
