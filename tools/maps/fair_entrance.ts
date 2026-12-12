import { rect, type MapSpec } from '../mapSpec.ts';

/*
 * СПРАВКА ПО АТРИБУТАМ ЭТОЙ КАРТЫ (после правок: npm run maps:build).
 * Координаты — в пикселях всей картинки, начало слева сверху.
 *
 * levelId        — район, к которому относится экран (HOME, SQUARE, FAIR…); как в src/game/levels/
 * background     — ключ фона из public/data/assets.json (bg_*). Передний план берётся сам: bg_x → fg_x
 * pixelArt       — false: рисованная картинка (сглаживается), true: пиксельная
 * width          — ширина сцены в px: 1920 (по умолчанию) или панорама 2880/3840; должна совпадать с PNG. Высота всегда 1080
 * footsteps      — звук шагов Ксюши: snow (снег), floor (пол), metal (металл)
 * music          — ключ музыки экрана
 * backgroundIf   — второй фон «после события»: { flag, key } — когда флаг стоит, показывается фон key
 * depthScale     — размер Ксюши и шпица по высоте: stops = [[Y, масштаб], …] (между Y — плавно); zone — только внутри многоугольника
 * walkable       — где можно ходить: прямоугольники rect(x, y, ширина, высота) или многоугольники из точек
 * blockers       — куда нельзя ходить: основания декораций и жителей на земле
 * hotspots       — кликабельные зоны (поля — ниже)
 * points         — именованные точки: spawn / spitz_spawn — где появляются Ксюша и шпиц; spawn_from_<экран> / spitz_from_<экран> — если пришли с этого экрана; остальные — точки маршрутов
 * sprites        — жители и предметы на экране (поля — ниже)
 *
 * Поля кликабельной зоны (hotspots):
 *   id             — имя зоны; по нему src/game/levels/<УРОВЕНЬ>.ts находит, что делать по клику
 *   shape          — область клика: rect(x, y, ширина, высота) или список точек многоугольника
 *   approach       — куда подойдёт Ксюша перед действием (точка внутри walkable)
 *   facing         — куда она смотрит: ul / ur / dl / dr (вверх-влево, вверх-вправо, вниз-влево, вниз-вправо)
 *   cursor         — значок при наведении: eye (осмотреть), talk (говорить), hand (взять), exit (переход)
 *   enabledIf      — зона работает только когда этот флаг стоит
 *   hiddenIf       — зона отключается, когда этот флаг стоит
 *
 * Поля жителя или предмета (sprites):
 *   name           — имя; по нему сценарий находит спрайт
 *   texture        — ключ картинки из public/data/assets.json
 *   pos            — ПОДОШВЫ: x, y в px всей картинки. Чтобы подвинуть — меняй это
 *   depthY         — порядок слоёв (больше — ближе, закрывает дальних); если не указан, равен pos.y
 *   scale          — размер: 1 = 100%, 0.72 = 72%
 *   flip           — true — отразить по горизонтали (смотрит влево)
 *   anim           — префикс кадровой анимации (по умолчанию — name)
 *   ambient        — префикс реплик «мимоходом», которые персонаж говорит сам
 *   speaker        — чьи реплики озвучивает спрайт (по умолчанию — name)
 *   canTurn        — на время реплики поворачивается лицом к Ксюше
 *   showIf         — показывать, только когда флаг стоит
 *   hideIf         — скрыть, когда флаг стоит
 *   frozenUntil    — заморожен (в инее), пока флаг не стоит
 */

/**
 * Ярмарка: вход (`docs/WORLD_MAP.md` §3 (4a)). Панорама 2880×1080: `bg_fair_entrance_t23.png`,
 * после FAIR_LIT — `bg_fair_entrance_lit_t23.png`, передний план `fg_fair_entrance_t23.png` (стойка тира закрывает ноги зазывалы).
 * Опоры: Ника (280, 803), зазывала (1092, 760) отражён влево, ящик Блеска (1588, 826), крюк Блеска (1588, 595),
 * гость с какао (1922, 851), танцующий гость (2202, 932), выход на площадь (83, 798), на задворки (2698, 706).
 */
const spec: MapSpec = {
  levelId: 'FAIR', background: 'bg_fair_entrance', pixelArt: false, width: 2880, footsteps: 'snow', music: 'mus_fair',
  backgroundIf: { flag: 'FAIR_LIT', key: 'bg_fair_entrance_lit' },
  depthScale: { stops: [[700, 0.7], [930, 0.96], [1060, 1.03]] },
  walkable: [rect(100, 790, 2680, 270), rect(2600, 690, 180, 115)],
  blockers: [rect(1460, 787, 193, 49), rect(1880, 778, 475, 32), rect(1218, 970, 48, 23), rect(1708, 970, 48, 23)],
  hotspots: [
    { id: 'cocoa_bar', shape: rect(210, 380, 620, 380), approach: { x: 420, y: 880 }, facing: 'ur', cursor: 'eye' },
    { id: 'nika', shape: rect(195, 560, 170, 260), approach: { x: 360, y: 880 }, facing: 'ul', cursor: 'talk' },
    { id: 'gallery', shape: rect(830, 420, 330, 340), approach: { x: 1100, y: 900 }, facing: 'ur', cursor: 'eye' },
    { id: 'vendor', shape: rect(1020, 490, 138, 184), approach: { x: 1250, y: 896 }, facing: 'ul', cursor: 'talk' },
    { id: 'blesk', shape: rect(1500, 650, 170, 180), approach: { x: 1430, y: 900 }, facing: 'ur', cursor: 'talk', hiddenIf: 'FAIR_BLESK_HUNG' },
    { id: 'blesk_hung', shape: rect(1502, 569, 152, 184), approach: { x: 1430, y: 900 }, facing: 'ur', cursor: 'talk', enabledIf: 'FAIR_BLESK_HUNG' },
    { id: 'carousel', shape: rect(1750, 200, 600, 560), approach: { x: 2050, y: 880 }, facing: 'ur', cursor: 'eye' },
    { id: 'to_square', shape: rect(0, 680, 195, 380), approach: { x: 180, y: 855 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_backyard', shape: rect(2580, 380, 300, 340), approach: { x: 2698, y: 740 }, facing: 'ur', cursor: 'exit' },
  ],
  points: { spawn: { x: 380, y: 930 }, spitz_spawn: { x: 290, y: 970 },
    spawn_from_square: { x: 220, y: 875 }, spitz_from_square: { x: 280, y: 910 },
    spawn_from_tree: { x: 220, y: 875 }, spitz_from_tree: { x: 280, y: 910 },
    spawn_from_backyard: { x: 2698, y: 778 }, spitz_from_backyard: { x: 2635, y: 830 }, },
  sprites: [
    { name: 'fair_string_lights', texture: 'prop_fair_string_lights', pos: { x: 1490, y: 1000 }, depthY: 985, hideIf: 'FAIR_LIT' },
    { name: 'fair_string_lights_lit', texture: 'prop_fair_string_lights_lit', pos: { x: 1490, y: 1000 }, depthY: 985, showIf: 'FAIR_LIT' },
    // Ника (заморожена, пока нет света)
    { name: 'nika', anim: 'nika_pour', ambient: 'ambient.nika_pour', texture: 'nika_body', pos: { x: 280, y: 803 }, frozenUntil: 'FAIR_LIT' },
    // Зазывала у тира
    { name: 'vendor', anim: 'fair_barker_polish', ambient: 'ambient.fair_barker_polish', texture: 'fair_barker_body',
      pos: { x: 1092, y: 761 }, depthY: 759, scale: 0.66 },
    // Блеск в ящике
    { name: 'blesk', speaker: 'ball', anim: 'blesk_sulk', ambient: 'ambient.blesk_sulk', texture: 'blesk_body', pos: { x: 1588, y: 826 }, hideIf: 'FAIR_BLESK_HUNG' },
    // В обоих атласах дальняя сторона кольца скрыта там, где её перекрывает крюк на фоне.
    { name: 'blesk_hung', speaker: 'ball', anim: 'blesk_hung', ambient: 'ambient.blesk_hung', texture: 'blesk_body', pos: { x: 1584, y: 834 }, depthY: 852, scale: 0.8, showIf: 'FAIR_BLESK_HUNG' },
    // Гость с какао
    { name: 'guest1', anim: 'fair_guest_1_cocoa', texture: 'fair_guest_1_body', pos: { x: 1922, y: 851 }, showIf: 'FAIR_LIT' },
    // Танцующий гость
    { name: 'guest2', anim: 'fair_guest_2_dance', texture: 'fair_guest_2_body', pos: { x: 2202, y: 932 }, showIf: 'FAIR_LIT', flip: true },
  ],
};
export default { file: 'fair_entrance', spec };
