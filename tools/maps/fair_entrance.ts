import { rect, type MapSpec } from '../mapSpec.ts';

/**
 * Ярмарка: вход (`docs/WORLD_MAP.md` §3 (4a)). Панорама 2880×1080: `bg_fair_entrance_t23.png`,
 * после FAIR_LIT — `bg_fair_entrance_lit_t23.png`, передний план `fg_fair_entrance_t23.png` (стойка тира закрывает ноги зазывалы).
 * Опоры (ART_BIBLE T23): Ника (145, 803), зазывала (1092, 760) отражён влево, ящик Блеска (1588, 826), подвес Блеска (1588, 551),
 * гость с какао (1922, 851), танцующий гость (2202, 932), выход на площадь (83, 798), на задворки (2698, 706).
 */
const spec: MapSpec = {
  levelId: 'FAIR', background: 'bg_fair_entrance', pixelArt: false, width: 2880, footsteps: 'snow', music: 'mus_town',
  backgroundIf: { flag: 'FAIR_LIT', key: 'bg_fair_entrance_lit' },
  depthScale: { stops: [[700, 0.7], [930, 0.96], [1060, 1.03]] },
  walkable: [rect(100, 790, 2680, 270), rect(2600, 690, 180, 115)],
  blockers: [rect(1460, 787, 193, 49), rect(1880, 778, 475, 32)],
  hotspots: [
    { id: 'cocoa_bar', shape: rect(210, 380, 620, 380), approach: { x: 420, y: 880 }, facing: 'ur', cursor: 'eye' },
    { id: 'nika', shape: rect(60, 560, 170, 260), approach: { x: 320, y: 880 }, facing: 'ul', cursor: 'talk' },
    { id: 'gallery', shape: rect(830, 420, 330, 340), approach: { x: 1100, y: 900 }, facing: 'ur', cursor: 'eye' },
    { id: 'vendor', shape: rect(1020, 490, 138, 184), approach: { x: 1250, y: 896 }, facing: 'ul', cursor: 'talk' },
    { id: 'blesk', shape: rect(1500, 650, 170, 180), approach: { x: 1430, y: 900 }, facing: 'ur', cursor: 'talk', hiddenIf: 'FAIR_BLESK_HUNG' },
    { id: 'blesk_hung', shape: rect(1520, 550, 142, 179), approach: { x: 1430, y: 900 }, facing: 'ur', cursor: 'talk', enabledIf: 'FAIR_BLESK_HUNG' },
    { id: 'carousel', shape: rect(1750, 200, 600, 560), approach: { x: 2050, y: 880 }, facing: 'ur', cursor: 'eye' },
    { id: 'to_square', shape: rect(0, 700, 150, 360), approach: { x: 180, y: 880 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_backyard', shape: rect(2580, 380, 300, 340), approach: { x: 2698, y: 740 }, facing: 'ur', cursor: 'exit' },
  ],
  points: { spawn: { x: 380, y: 930 }, spitz_spawn: { x: 290, y: 970 },
    spawn_from_backyard: { x: 2698, y: 778 }, spitz_from_backyard: { x: 2635, y: 830 }, },
  sprites: [
    // Ника (заморожена, пока нет света)
    { name: 'nika', anim: 'nika_pour', ambient: 'ambient.nika_pour', texture: 'nika_body', pos: { x: 145, y: 803 }, frozenUntil: 'FAIR_LIT' },
    // Зазывала у тира
    { name: 'vendor', anim: 'fair_barker_polish', ambient: 'ambient.fair_barker_polish', canTurn: true, texture: 'fair_barker_body',
      pos: { x: 1092, y: 760 }, depthY: 759, scale: 0.75, flip: true },
    // Блеск в ящике
    { name: 'blesk', speaker: 'ball', anim: 'blesk_sulk', ambient: 'ambient.blesk_sulk', canTurn: true, texture: 'blesk_body', pos: { x: 1588, y: 826 }, hideIf: 'FAIR_BLESK_HUNG' },
    // подвес шара — (192, 52) в ячейке; при 80% подошвы ячейки на 261 px ниже крюка (1588, 551)
    // Блеск, повешенный на крюк
    { name: 'blesk_hung', speaker: 'ball', anim: 'blesk_hung', ambient: 'ambient.blesk_hung', texture: 'blesk_body', pos: { x: 1588, y: 812 }, scale: 0.8, showIf: 'FAIR_BLESK_HUNG' },
    // Гость с какао
    { name: 'guest1', anim: 'fair_guest_1_cocoa', texture: 'fair_guest_1_body', pos: { x: 1922, y: 851 }, showIf: 'FAIR_LIT' },
    // Танцующий гость
    { name: 'guest2', anim: 'fair_guest_2_dance', texture: 'fair_guest_2_body', pos: { x: 2202, y: 932 }, showIf: 'FAIR_LIT', flip: true },
  ],
};
export default { file: 'fair_entrance', spec };
