import { rect, type MapSpec } from '../mapSpec.ts';

/*
 * СПРАВКА ПО АТРИБУТАМ ЭТОЙ КАРТЫ (после правок: npm run maps:build).
 * Координаты — в пикселях всей картинки, начало слева сверху.
 *
 * levelId        — район, к которому относится экран (HOME, SQUARE, FAIR…); как в src/game/levels/
 * background     — ключ фона из public/data/assets.json (bg_*). Передний план берётся сам: bg_x → fg_x
 * pixelArt       — false: рисованная картинка (сглаживается), true: пиксельная
 * footsteps      — звук шагов Ксюши: snow (снег), floor (пол), metal (металл)
 * music          — ключ музыки экрана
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
 *   showIf         — показывать, только когда флаг стоит
 *   hideIf         — скрыть, когда флаг стоит
 *   frozenUntil    — заморожен (в инее), пока флаг не стоит
 *   thawedTexture  — картинка после разморозки
 */

const lamp = { x: 1332, y: 808 };
// At 54%, the mirrored nose at (771, 270) touches the right edge of the post at (1352, 755).
const impact = { x: 1556, y: 828 };
const wreck = { x: impact.x + 10, y: impact.y + 2 };
const pryanyaLanding = { x: 1765, y: 928 };

/**
 * Площадь: под ёлкой. Верхняя площадка стремянки (896, 649), крепление звезды (788, 277).
 * Света замерла слева от ёлки. К верхушке поднимается Ксюша.
 */
const spec: MapSpec = {
  levelId: 'SQUARE', background: 'bg_square_tree', pixelArt: false, footsteps: 'snow', music: 'mus_square',
  depthScale: { stops: [[760, 0.82], [900, 0.94], [1060, 1]] },
  walkable: [
    rect(35, 760, 1850, 300),
    [{ x: 1130, y: 565 }, { x: 1235, y: 565 }, { x: 1385, y: 780 }, { x: 1080, y: 780 }],
  ],
  blockers: [
    rect(490, 748, 545, 65), rect(794, 826, 162, 47),
    rect(453, 811, 62, 42), rect(1120, 765, 68, 42),
    rect(lamp.x - 28, lamp.y - 13, 56, 23),
  ],
  hotspots: [
    { id: 'tree', shape: [{ x: 773, y: 237 }, { x: 800, y: 237 }, { x: 1005, y: 698 },
      { x: 1055, y: 792 }, { x: 476, y: 792 }, { x: 520, y: 698 }],
      approach: { x: 723, y: 872 }, facing: 'ur', cursor: 'eye' },
    // Зона осмотра покрывает стоячую и сидячую позы Светы.
    { id: 'sveta', shape: [{ x: 426, y: 494 }, { x: 550, y: 494 }, { x: 632, y: 545 },
      { x: 632, y: 745 }, { x: 567, y: 846 }, { x: 426, y: 846 }],
      approach: { x: 428, y: 894 }, facing: 'ur', cursor: 'eye' },
    { id: 'sveta_tinsel', shape: rect(784, 647, 77, 62), approach: { x: 1028, y: 902 },
      facing: 'ul', cursor: 'eye', enabledIf: 'SVETA_THAWED' },
    { id: 'star_hair', shape: rect(789, 785, 93, 61), approach: { x: 1028, y: 902 }, facing: 'ul', cursor: 'eye' },
    { id: 'to_fair', shape: rect(1125, 455, 178, 179), approach: { x: 1240, y: 728 }, facing: 'ul', cursor: 'exit' },
    { id: 'square_guest_woman', shape: rect(92, 343, 80, 247), approach: { x: 245, y: 791 }, facing: 'ul', cursor: 'eye' },
    { id: 'square_guest_boy', shape: rect(1648, 519, 103, 183), approach: { x: 1700, y: 784 }, facing: 'ur', cursor: 'eye' },
    { id: 'square_guest_man', shape: rect(1054, 451, 154, 336), approach: { x: 1208, y: 867 }, facing: 'ul', cursor: 'eye' },
    { id: 'sleigh_wreck', shape: rect(1315, 644, 405, 190), approach: { x: 1490, y: 900 }, facing: 'ur', cursor: 'eye', enabledIf: 'FACTORY_PRYANYA_RODE' },
    { id: 'pryanya_after_ride', shape: rect(1705, 705, 125, 223), approach: { x: 1658, y: 954 }, facing: 'ur', cursor: 'talk', enabledIf: 'FACTORY_PRYANYA_RODE', hiddenIf: 'MIDNIGHT' },
    // У нижнего края справа указатель выхода остаётся доступен при любом заполнении инвентаря.
    { id: 'to_square', shape: rect(1450, 1000, 430, 80), approach: { x: 1610, y: 1020 }, facing: 'dl', cursor: 'exit' },
  ],
  points: {
    spawn: { x: 1350, y: 905 }, spitz_spawn: { x: 1430, y: 912 },
    spawn_from_square: { x: 1600, y: 980 }, spitz_from_square: { x: 1525, y: 970 },
    star_ladder_start: { x: 925, y: 890 }, star_ladder_foot: { x: 891, y: 872 },
    star_ladder_lower: { x: 864, y: 787 }, star_ladder_rung: { x: 873, y: 742 },
    star_ladder_step: { x: 896, y: 649 }, star_mount: { x: 788, y: 277 },
    star_ladder_clear: { x: 1255, y: 911 },
    spawn_from_sleigh: { x: 1110, y: 954 },
    spitz_from_sleigh: { x: 1020, y: 987 },
    pryanya_sleigh_arrival: { x: 2150, y: 940 },
    pryanya_sleigh_impact: impact,
    pryanya_sleigh_landing: pryanyaLanding,
  },
  sprites: [
    { name: 'sleigh_lamp', texture: 'prop_sleigh_streetlamp', pos: lamp, scale: 0.48 },
    { name: 'sleigh_wreck', texture: 'prop_nika_sleigh_wreck', pos: wreck, depthY: lamp.y - 1, scale: 0.54, showIf: 'FACTORY_PRYANYA_RODE' },
    { name: 'pryanya_after_ride', speaker: 'pryanya', anim: 'pryanya_ready', ambient: 'ambient.pryanya_after_ride',
      texture: 'pryanya_ready_idle', pos: pryanyaLanding, scale: 0.81, flip: true,
      showIf: 'FACTORY_PRYANYA_RODE', hideIf: 'MIDNIGHT' },
    // Женщина на ступени у левой аркады.
    { name: 'square_guest_woman', texture: 'square_guest_woman', thawedTexture: 'square_guest_woman_happy',
      pos: { x: 132, y: 588 }, scale: 0.70, frozenUntil: 'MIDNIGHT' },
    // Мальчик сидит на правой скамейке, лицом к площади.
    { name: 'square_guest_boy', texture: 'square_guest_boy', thawedTexture: 'square_guest_boy_happy',
      pos: { x: 1700, y: 700 }, depthY: 674, scale: 0.72, frozenUntil: 'MIDNIGHT', flip: true },
    { name: 'square_guest_man', texture: 'square_guest_man', thawedTexture: 'square_guest_man_happy',
      pos: { x: 1154, y: 785 }, scale: 0.88, frozenUntil: 'MIDNIGHT', flip: true },
    // Звезда на ёлке
    { name: 'tree_star', texture: 'prop_tree_star_lit', pos: { x: 788, y: 289 }, scale: 0.33, showIf: 'SQUARE_STAR_LIT' },
    // Стремянка
    { name: 'stepladder', texture: 'prop_stepladder', pos: { x: 733, y: 865 }, depthY: 858, scale: 0.52, flip: true },
    // Улика: волос у звезды
    { name: 'star_hair', texture: 'clue_star_hair', pos: { x: 831, y: 820 }, depthY: 859, scale: 0.38 },
    // Улика: мишура на стремянке
    { name: 'sveta_tinsel', texture: 'clue_tinsel', pos: { x: 818, y: 710 }, depthY: 859, scale: 0.49, flip: true, showIf: 'SVETA_THAWED' },
    // Света стоит на мостовой слева от бортика, лицом к ёлке.
    { name: 'sveta', texture: 'sveta_frozen', thawedTexture: 'sveta_frozen',
      pos: { x: 484, y: 834 }, frozenUntil: 'SVETA_THAWED', hideIf: 'SVETA_THAWED' },
    // После оттаивания Света садится на ближний левый край бортика.
    { name: 'sveta_thawed', anim: 'sveta_sit', speaker: 'sveta', texture: 'sveta_body',
      pos: { x: 560, y: 845 }, depthY: 813, scale: 0.94, showIf: 'SVETA_THAWED', flip: true, ambient: 'ambient.sveta' },
  ],
};
export default { file: 'square_tree', spec };
