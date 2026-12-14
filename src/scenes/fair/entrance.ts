import { defineScreen, sceneObject } from '../../game/scene/define';
import { collectGift } from '../factory/gifts';

export default defineScreen({
  id: 'entrance', district: 'FAIR',
  background: 'bg_fair_entrance', width: 2880, footsteps: 'snow', music: 'mus_fair',
  backgroundIf: { flag: 'FAIR_LIT', key: 'bg_fair_entrance_lit' },
  depthScale: { stops: [[700,0.7],[930,0.96],[1060,1.03]] },
  walkable: [[[100, 790], [2780, 790], [2780, 1060], [100, 1060]], [[2600, 690], [2780, 690], [2780, 805], [2600, 805]]],
  blockers: [[[1455, 862], [1665, 862], [1665, 912], [1455, 912]], [[1880, 778], [2355, 778], [2355, 810], [1880, 810]], [[1354, 790], [1384, 790], [1384, 806], [1354, 806]], [[1706, 790], [1736, 790], [1736, 806], [1706, 806]]],
  points: { spawn: [380, 930], spitz_spawn: [290, 970] },
  arrivals: {
    square: { ksyusha: [220, 875], spitz: [280, 910] },
    tree: { ksyusha: [220, 875], spitz: [280, 910] },
    backyard: { ksyusha: [2698, 778], spitz: [2635, 830] },
  },
  objects: {
    fair_string_lights: sceneObject({ at: [1545, 795], depthY: 790, scale: 0.72, sprite: { texture: 'prop_fair_string_lights' }, states: [{ when: 'FAIR_LIT', visible: false }] }),
    fair_string_lights_lit: sceneObject({ at: [1545, 795], depthY: 790, scale: 0.72, sprite: { texture: 'prop_fair_string_lights_lit' }, states: [{ when: { not: 'FAIR_LIT' }, visible: false }] }),
    guest1: sceneObject({ at: [1922, 851], scale: 0.91, sprite: { texture: 'fair_guest_1_body', anim: 'fair_guest_1_cocoa' }, states: [{ when: { not: 'FAIR_LIT' }, visible: false }] }),
    guest2: sceneObject({ at: [2202, 932], scale: 0.96, flip: true, sprite: { texture: 'fair_guest_2_body', anim: 'fair_guest_2_dance' }, states: [{ when: { not: 'FAIR_LIT' }, visible: false }] }),
    orange_seller: sceneObject({
      at: [2433, 868], scale: 0.82, flip: true,
      sprite: { texture: 'orange_seller_idle', ambient: 'ambient.orange_seller' },
      states: [{ when: { not: 'FAIR_LIT' }, visible: false }],
      enabledIf: 'FAIR_LIT',
      click: { size: [144, 272], offset: [0, 3] },
      approach: { at: [-111, 58], face: 'ur' }, cursor: 'talk',
      onUse: g => g.say('orange_seller', 'fair.orange_seller.talk'),
    }),
    cocoa_bar: sceneObject({
      at: [520, 760],
      click: { shape: [[-310, 0], [-310, -110], [-165, -120], [-160, -245], [-85, -315], [10, -330], [10, -410], [80, -465], [144, -440], [185, -370], [190, -330], [270, -290], [320, -235], [305, -195], [308, 0]] },
      approach: { at: [-100, 120], face: 'ur' },
      cursor: 'eye',
      onInspect: g => g.say('ksyusha', g.has('FAIR_LIT') ? 'fair.cocoa_bar.lit' : 'fair.cocoa_bar.inspect'),
      highlight: { mode: { contour: [[210,740],[210,664],[348,644],[372,504],[432,456],[516,436],[534,336],[600,296],[654,308],[714,380],[714,432],[786,468],[846,520],[822,564],[828,740],[756,768],[258,768]] } },
    }),
    nika: sceneObject({
      // Ника стоит за прилавком, столешница перекрывает её ноги.
      at: [466, 774],
      sprite: { texture: 'nika_body', anim: 'nika_pour', ambient: 'ambient.nika_pour' },
      frozen: { until: 'FAIR_LIT' },
      click: { shape: [[-60, -120], [-60, -189], [-38, -223], [-38, -274], [15, -287], [47, -251], [44, -202], [112, -160], [122, -120]] },
      approach: { at: [129, 42], face: 'ul' },
      cursor: 'talk',
      async onUse(g) { if (g.has('FAIR_LIT')) await g.openTalk('nika'); else await g.say('ksyusha', 'fair.nika.frozen'); },
      onInspect: g => g.say('ksyusha', g.has('FAIR_LIT') ? 'fair.nika.inspect' : 'fair.nika.frozen'),
      onItem: {
        ITEM_SHOVEL: g => g.has('FAIR_LIT')
          ? g.say('nika', 'react.nika.ITEM_SHOVEL') : g.say('ksyusha', 'fair.nika.frozen'),
        ITEM_BULB: g => g.has('FAIR_LIT')
          ? g.say('nika', 'react.nika.ITEM_BULB') : g.say('ksyusha', 'fair.nika.frozen'),
        ITEM_SLEIGH_KEY: g => g.has('FAIR_LIT')
          ? g.say('nika', 'fair.nika.keep_sleigh_key') : g.say('ksyusha', 'fair.nika.frozen'),
      },
      scale: 0.8,
    }),
    cocoa_counter: sceneObject({
      at: [485, 774], depthY: 779, sprite: { texture: 'prop_fair_cocoa_counter' },
      states: [{ when: 'FAIR_LIT', name: 'cocoa_counter_lit', sprite: { texture: 'prop_fair_cocoa_counter_lit' } }],
    }),
    gallery: sceneObject({
      at: [995, 760],
      click: { size: [504, 327], offset: [90, -13] },
      approach: { at: [105, 140], face: 'ul' },
      cursor: 'eye',
      highlight: { mode: { contour: [[840,736],[864,556],[870,472],[936,432],[1050,408],[1086,348],[1128,348],[1170,404],[1266,436],[1332,500],[1308,552],[1320,740],[1248,768],[888,768]] } },
    }),
    gift_star: sceneObject({
      at: [1238, 663], depthY: 776, scale: 0.39, sprite: { texture: 'ITEM_GIFT_STAR' },
      states: [{ when: { not: 'FACTORY_PRYANYA_HEARD' }, visible: false }, { when: 'FAIR_GIFT_STAR_GONE', visible: false }],
      enabledIf: 'FACTORY_PRYANYA_HEARD', hiddenIf: 'FAIR_GIFT_STAR_GONE',
      click: { size: [82, 78], offset: [0, 5] },
      approach: { at: [118, 217], face: 'ul' }, cursor: 'hand',
      onUse: g => collectGift(g, 'ITEM_GIFT_STAR', 'FAIR_GIFT_STAR_GONE', 'fair.gift_star.take'),
    }),
    vendor: sceneObject({
      at: [991, 757],
      depthY: 759,
      scale: 0.66,
      sprite: { texture: 'fair_barker_body', anim: 'fair_barker_polish', ambient: 'ambient.fair_barker_polish' },
      click: { size: [139, 181], offset: [-4, -90] },
      approach: { at: [158, 135], face: 'ul' },
      cursor: 'talk',
      async onUse(g) {
        if (g.has('FAIR_LIT')) await g.openPuzzle('X1-GALLERY');
        else await g.say('vendor', 'fair.vendor.dark');
      },
    }),
    // Ящик стоит ниже и впереди крюка: пустой крюк на цепи читается как «сюда его и повесить».
    blesk: sceneObject({
      at: [1560, 905],
      sprite: { texture: 'blesk_body', anim: 'blesk_sulk', speaker: 'ball', ambient: 'ambient.blesk_sulk' },
      states: [{ when: 'FAIR_BLESK_HUNG', visible: false }],
      click: { size: [170, 180], offset: [-3, 4] },
      approach: { at: [-158, 74], face: 'ur' },
      cursor: 'talk',
      hiddenIf: 'FAIR_BLESK_HUNG',
      onUse: g => g.say('ball', 'fair.blesk.talk'),
      onItem: {
        async ITEM_HOOK(g) {
          g.take('ITEM_HOOK'); g.set('FAIR_BLESK_HUNG');
          await g.say('ball', 'fair.blesk.hung');
          g.give('ITEM_BULB');
          await g.say('ksyusha', 'fair.bulb.got');
        },
      },
    }),
    blesk_hung: sceneObject({
      at: [1584, 847],
      depthY: 852,
      scale: 0.86,
      sprite: { texture: 'blesk_body', anim: 'blesk_hung', speaker: 'ball', ambient: 'ambient.blesk_hung' },
      states: [{ when: { not: 'FAIR_BLESK_HUNG' }, visible: false }],
      click: { size: [160, 196], offset: [-6, -84] },
      approach: { at: [-154, 53], face: 'ur' },
      cursor: 'talk',
      enabledIf: 'FAIR_BLESK_HUNG',
      onUse: g => g.say('ball', 'fair.blesk.after'),
    }),
    carousel: sceneObject({
      at: [2050, 760],
      click: { size: [600, 560] },
      approach: { at: [0, 120], face: 'ur' },
      cursor: 'eye',
      highlight: { mode: { contour: [[1902,700],[1908,524],[1854,488],[1914,444],[2040,396],[2100,312],[2142,196],[2178,256],[2190,328],[2268,400],[2364,456],[2418,516],[2394,560],[2400,696],[2430,724],[2370,760],[1944,760],[1878,736]] } },
    }),
    to_square: sceneObject({
      at: [98, 1060],
      click: { absolute: true, shape: [[0, 1060], [0, 440], [130, 370], [244, 400], [315, 510], [213, 648], [214, 830], [314, 1060]] },
      approach: { at: [82, -205], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'SQUARE' }, side: 'left' },
    }),
    to_backyard: sceneObject({
      at: [2730, 720],
      click: { absolute: true, shape: [[2500, 770], [2515, 540], [2550, 395], [2690, 305], [2824, 328], [2880, 399], [2880, 830], [2630, 830]] },
      approach: { at: [-32, 20], face: 'ur' },
      cursor: 'exit',
      exit: { to: { district: 'FAIR', screen: 'backyard' }, side: 'right' },
    }),
  },
});
