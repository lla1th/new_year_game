import { defineScreen, sceneObject } from '../../game/scene/define';
import { collectGift } from './gifts';

export default defineScreen({
  id: 'storage', district: 'FACTORY',
  background: 'bg_factory_storage', footsteps: 'floor', music: 'mus_factory',
  depthScale: { stops: [[760,0.8],[930,0.96],[1060,1.02]] },
  walkable: [[[150, 800], [1880, 800], [1880, 1060], [150, 1060]], [[175, 750], [280, 750], [280, 828], [175, 828]], [[440, 766], [730, 766], [730, 831], [440, 831]], [[870, 770], [1210, 770], [1210, 830], [870, 830]]],
  blockers: [[[0, 760], [172, 760], [172, 885], [0, 885]], [[1370, 750], [1890, 750], [1890, 816], [1370, 816]]],
  points: { spawn: [509, 915], spitz_spawn: [420, 945] },
  arrivals: {
    hall: { ksyusha: [224, 790], spitz: [290, 840] },
  },
  objects: {
    freezer: sceneObject({
      at: [605, 740],
      click: { size: [330, 520] },
      approach: { at: [-20, 50], face: 'ul' },
      cursor: 'eye',
      highlight: { mode: { contour: [[328,704],[332,344],[356,264],[424,208],[516,184],[668,184],[740,208],[776,264],[800,712],[768,740],[380,752]] } },
    }),
    window: sceneObject({
      at: [1155, 660],
      click: { size: [230, 190] },
      approach: { at: [-2, 140], face: 'ur' },
      cursor: 'eye',
      highlight: { mode: { contour: [[980,556],[984,428],[1020,356],[1092,324],[1160,332],[1208,364],[1256,424],[1268,572],[1232,608],[1008,608]] } },
    }),
    paws: sceneObject({
      at: [973, 1000],
      click: { shape: [[147,-356],[217,-352],[162,-211],[447,-193],[437,-145],[77,-162],[-108,0],[-255,0],[-73,-163],[-448,-182],[-448,-240],[12,-220]] },
      approach: { at: [-113, -70], face: 'ur' },
      cursor: 'eye',
      async onUse(g) { g.clue('CLUE_PAWS'); await g.say('ksyusha', 'factory.paws.clue'); },
    }),
    shelves: sceneObject({
      at: [1590, 540],
      click: { size: [580, 360] },
      approach: { at: [-90, 290], face: 'ur' },
      cursor: 'eye',
      highlight: { mode: { contour: [[1364,572],[1376,232],[1436,216],[1448,260],[1916,244],[1916,608],[1460,608],[1452,672],[1388,688]] } },
    }),
    sacks: sceneObject({
      at: [1640, 790],
      click: { size: [520, 230] },
      approach: { at: [0, 90], face: 'ur' },
      cursor: 'hand',
      onInspect: g => g.say('ksyusha', g.has('FACTORY_SACKS_DONE') ? 'factory.sacks.sorted' : 'factory.sacks.inspect'),
      highlight: { mode: { contour: [[1368,732],[1392,672],[1428,600],[1484,576],[1556,596],[1632,576],[1704,588],[1784,572],[1844,596],[1884,660],[1900,736],[1864,768],[1408,760]] } },
      async onUse(g) {
        if (g.has('FACTORY_SACKS_DONE')) return g.say('ksyusha', 'factory.sacks.in_mixer');
        if (await g.openPuzzle('P-SACKS')) {
          g.set('FACTORY_SACKS_DONE'); g.clue('CLUE_PAWS');
          await g.say('ksyusha', 'factory.sacks.sugar');
          if (!g.has('FACTORY_RECONCILED')) await g.say('ksyusha', 'factory.orders.return');
          else await g.say('ksyusha', g.has('FACTORY_VALVE_ON') ? 'factory.bake.ready' : 'factory.need.glaze');
          g.checkpoint();
        }
        // Старые сохранения могли попросить помощь, пока игрок ещё не увидел М3.
        if (g.has('FACTORY_SACKS_HELP') && !g.has('FACTORY_HINT_NOTED')) {
          g.set('FACTORY_HINT_NOTED');
          await g.note('NOTE_M3');
          g.checkpoint();
        }
      },
    }),
    to_hall: sceneObject({
      at: [131, 735],
      click: { size: [260, 634], offset: [-1, 52] },
      approach: { at: [93, 55], face: 'ul' },
      cursor: 'exit',
      exit: { to: { district: 'FACTORY', screen: 'hall' }, side: 'left' },
    }),
    // Игрушка прислонена к ободу бочки у входа.
    gift_wheel: sceneObject({
      at: [62, 564], depthY: 931, scale: 0.62, sprite: { texture: 'ITEM_GIFT_WHEEL' },
      states: [{ when: { not: 'FACTORY_PRYANYA_HEARD' }, visible: false }, { when: 'FACTORY_GIFT_WHEEL_GONE', visible: false }],
      click: { size: [94, 88], offset: [0, 5] },
      approach: { at: [162, 282], face: 'ul' }, cursor: 'hand',
      enabledIf: 'FACTORY_PRYANYA_HEARD', hiddenIf: 'FACTORY_GIFT_WHEEL_GONE',
      onUse: g => collectGift(g, 'ITEM_GIFT_WHEEL', 'FACTORY_GIFT_WHEEL_GONE', 'factory.gift_wheel.take'),
    }),
  },
});
