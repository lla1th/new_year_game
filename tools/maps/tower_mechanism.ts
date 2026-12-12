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
 *   hiddenIf       — зона отключается, когда этот флаг стоит
 *
 * Поля жителя или предмета (sprites):
 *   name           — имя; по нему сценарий находит спрайт
 *   texture        — ключ картинки из public/data/assets.json
 *   pos            — ПОДОШВЫ: x, y в px всей картинки. Чтобы подвинуть — меняй это
 *   depthY         — порядок слоёв (больше — ближе, закрывает дальних); если не указан, равен pos.y
 *   scale          — размер: 1 = 100%, 0.72 = 72%
 *   anim           — префикс кадровой анимации (по умолчанию — name)
 *   ambient        — префикс реплик «мимоходом», которые персонаж говорит сам
 *   speaker        — чьи реплики озвучивает спрайт (по умолчанию — name)
 *   showIf         — показывать, только когда флаг стоит
 *   hideIf         — скрыть, когда флаг стоит
 *   hideIfItem     — скрыть, когда этот предмет уже в инвентаре
 */

const CAGED = { showIf: 'CHAPEL_CAGED', hideIf: 'CAGE_DONE' } as const;
const CAGE_ONLY = { enabledIf: 'CHAPEL_CAGED', hiddenIf: 'CAGE_DONE' } as const;
const boxStart = { x: 1015, y: 979 };
const boxBesideCage = { x: 805, y: 946 };
const nearCage = { x: 863, y: 966 };
const cageSuspended = { x: 648, y: 645 };
const cageSettled = { x: 648, y: 938 };

/**
 * Второй этаж Часовой башни (`docs/superpowers/specs/2026-11-30-v2-mechanics-staging-design.md` §4.1) и эпизод за шпица.
 * Фон `bg_tower_mechanism_t23.png`. Опоры (ART_BIBLE T23): нижняя ступень лестницы (196, 819), щель (782, 786), ручка шкафчика (1740, 594);
 * ось крюка и клетки X=648, пол Y≈932; клетка до падения: верх на подвесе Y=160, после — верхний левый угол (487, 453), 78%;
 * Ксюша внутри — подошвы (650, 875); Сова-бабушка на правой полке (1570, 624), 82%.
 * Масштаб Ксюши и шпица на основном проходе — около 82%.
 */
const spec: MapSpec = {
  levelId: 'CHAPEL', background: 'bg_tower_mechanism', pixelArt: false, footsteps: 'floor', music: 'mus_chapel',
  depthScale: { stops: [[810, 0.72], [930, 0.82], [1060, 0.88]] },
  walkable: [rect(100, 870, 1700, 190), rect(125, 800, 205, 88)],
  blockers: [rect(1590, 830, 230, 56)],
  hotspots: [
    { id: 'mechanism', shape: rect(900, 70, 680, 520), approach: { x: 1200, y: 900 }, facing: 'ur', cursor: 'eye' },
    { id: 'cabinet', shape: rect(1620, 380, 260, 440), approach: { x: 1700, y: 930 }, facing: 'ur', cursor: 'gear' },
    { id: 'gap', shape: rect(720, 730, 130, 110), approach: { x: 790, y: 900 }, facing: 'ur', cursor: 'eye' },
    { id: 'to_chapel', shape: rect(40, 380, 300, 440), approach: { x: 240, y: 880 }, facing: 'ul', cursor: 'exit' },
    { id: 'cage', shape: rect(487, 166, 322, 480), approach: { x: 900, y: 935 }, facing: 'ul', cursor: 'eye', hiddenIf: 'CHAPEL_CAGED' },
    { id: 'cage_open', shape: rect(510, 631, 210, 302), approach: nearCage, facing: 'ul', cursor: 'eye', enabledIf: 'CAGE_DONE' },
    { id: 'cage_tinsel', shape: rect(702, 442, 70, 60), approach: { x: 900, y: 935 }, facing: 'ul', cursor: 'eye', hiddenIf: 'CHAPEL_CAGED' },
    { id: 'cage_latch', shape: rect(490, 643, 267, 290), approach: nearCage, facing: 'ul', cursor: 'sniff', ...CAGE_ONLY },
    { id: 'stopper', shape: rect(675, 691, 78, 71), approach: nearCage, facing: 'ul', cursor: 'hand', ...CAGE_ONLY },
    { id: 'twins', shape: rect(550, 546, 201, 111), approach: nearCage, facing: 'ul', cursor: 'bark', ...CAGE_ONLY },
    { id: 'box_step', shape: rect(958, 774, 114, 204), approach: { x: 1110, y: 998 }, facing: 'ul', cursor: 'hand', ...CAGE_ONLY },
    { id: 'box_climb', shape: rect(749, 745, 112, 201), approach: nearCage, facing: 'ul', cursor: 'hand', ...CAGE_ONLY },
  ],
  points: {
    spawn: { x: 320, y: 920 }, spitz_spawn: { x: 400, y: 960 }, cage_exit: { x: 976, y: 935 },
    cage_hook: { x: 648, y: 151 },
    cage_suspended: cageSuspended,
    cage_lowered: { x: 648, y: 815 },
    cage_jammed: { x: 657, y: 827 },
    cage_settled: cageSettled,
    cage_rebound: { x: 648, y: 930 },
    cage_release_stand: { x: 641, y: 910 },
    cage_bolt: { x: 705, y: 751 },
    cage_threshold: { x: 746, y: 920 },
    cage_box_target: boxBesideCage,
    cage_box_top: { x: 811, y: 754 },
    cage_box_foot: nearCage,
    cage_stopper_released: { x: 720, y: 770 },
    cage_twins_run: { x: 852, y: 610 },
    cage_twins_exit: { x: 946, y: 660 },
  },
  sprites: [
    // до падения клетка висит на крюке (верх Y=160, высота 485 при 78%), после освобождения — открытая на полу
    // Клетка (подвешена)
    { name: 'cage_hung', texture: 'prop_tower_cage_closed', pos: cageSuspended, scale: 0.78, hideIf: 'CHAPEL_CAGED' },
    // Улика: мишура на клетке
    { name: 'cage_tinsel', texture: 'clue_tinsel', pos: { x: 725, y: 493 }, depthY: 646, scale: 0.48, hideIf: 'CHAPEL_CAGED' },
    // Шкафчик (открыт)
    { name: 'cabinet_open', texture: 'prop_tower_cabinet_open', pos: { x: 1825, y: 785 }, depthY: 820, scale: 0.97, showIf: 'TOWER_CABINET_OPEN' },
    // Лупа в шкафчике
    { name: 'cabinet_loupe', texture: 'prop_cabinet_loupe', pos: { x: 1754, y: 633 }, depthY: 821, scale: 0.49, showIf: 'TOWER_CABINET_OPEN', hideIf: 'TOWER_LOUPE_GOT' },
    // Улика: шерсть в щели
    { name: 'gap_fur', texture: 'clue_fur', pos: { x: 798, y: 780 }, scale: 0.19, showIf: 'TOWER_GAP_SEEN' },
    // У открытой версии полотно шире из-за дверцы. Купол и основание совмещены с закрытыми слоями.
    { name: 'cage_open', texture: 'prop_golden_cage_open', pos: { x: 689, y: 959 }, depthY: 920, scale: 0.78, showIf: 'CAGE_DONE' },
    // Задние прутья → Ксюша внутри → передние прутья; близнецы цепляются за золотой обод у дверцы.
    // Клетка — задний слой
    { name: 'cage_back', texture: 'prop_tower_cage_back', pos: cageSettled, depthY: 500, scale: 0.78, ...CAGED },
    { name: 'cage_reaction', texture: 'ksyusha_cage_react', pos: { x: 648, y: 932 }, depthY: 880, scale: 0.82,
      showIf: 'CHAPEL_CAGED', hideIf: 'CHAPEL_CAGE_INTRO_SEEN' },
    // Ксюша в клетке
    { name: 'ksyusha_caged', anim: 'ksyusha_caged', texture: 'ksyusha_caged', pos: { x: 650, y: 875 }, depthY: 880, scale: 0.82, speaker: 'ksyusha', ...CAGED },
    // Клетка — передний слой
    { name: 'cage_front', texture: 'prop_tower_cage_front', pos: cageSettled, depthY: 890, scale: 0.78, ...CAGED },
    // Тик (в сцене с клеткой)
    { name: 'tik_cage', anim: 'tik_shelf', ambient: 'ambient.tik_shelf', texture: 'tik', scale: 0.72, pos: { x: 597, y: 635 }, depthY: 940, speaker: 'tik', ...CAGED },
    // Так (в сцене с клеткой)
    { name: 'tak_cage', anim: 'tak_shelf', ambient: 'ambient.tak_shelf', texture: 'tak', scale: 0.76, pos: { x: 703, y: 647 }, depthY: 941, speaker: 'tak', ...CAGED },
    // Стопор
    { name: 'stopper', texture: 'prop_stopper', pos: { x: 718, y: 758 }, depthY: 942, scale: 0.72, ...CAGED },
    { name: 'box_l', texture: 'prop_box_l', pos: boxStart, ...CAGED },
    // Сова-бабушка вяжет на правой полке
    // Сова на полке
    { name: 'owl', anim: 'owl_knit', ambient: 'ambient.owl_knit', texture: 'owl_body', pos: { x: 1570, y: 624 }, scale: 0.82 },
  ],
};
export default { file: 'tower_mechanism', spec };
