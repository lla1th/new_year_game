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

/** Клетка пола башни для эпизода за шпица: 4 ряда × 6 колонок; колонка 5 — под клеткой (X=648), колонка 0 — у шкафчика. */
const cell = (row: number, col: number) => ({ x: 648 + 115 * (5 - col), y: 850 + 65 * row });
const gridPoints = Object.fromEntries(
  [0, 1, 2, 3].flatMap(r => [0, 1, 2, 3, 4, 5].map(c => [`box_r${r}_c${c}`, cell(r, c)])),
);
const start = (row: number, col: number) => cell(row, col);
const CAGED = { showIf: 'CHAPEL_CAGED', hideIf: 'CAGE_DONE' } as const;

/**
 * Второй этаж Часовой башни (`docs/superpowers/specs/2026-11-30-v2-mechanics-staging-design.md` §4.1) и эпизод за шпица.
 * Фон `bg_tower_mechanism_t23.png`. Опоры (ART_BIBLE T23): нижняя ступень лестницы (196, 819), щель (782, 786), ручка шкафчика (1740, 594);
 * ось крюка и клетки X=648, пол Y≈932; клетка до падения: верх на подвесе Y=160, после — верхний левый угол (487, 453), 78%;
 * Ксюша внутри — подошвы (650, 875); Сова-бабушка на правой полке (1570, 624), 82%.
 * Масштаб Ксюши и шпица на основном проходе — около 82%.
 */
const spec: MapSpec = {
  levelId: 'CHAPEL', background: 'bg_tower_mechanism', pixelArt: false, footsteps: 'floor', music: 'mus_town',
  depthScale: { stops: [[810, 0.72], [930, 0.82], [1060, 0.88]] },
  walkable: [rect(100, 870, 1700, 190), rect(125, 800, 205, 88)],
  blockers: [rect(1590, 830, 230, 56)],
  hotspots: [
    { id: 'mechanism', shape: rect(900, 70, 680, 520), approach: { x: 1200, y: 900 }, facing: 'ur', cursor: 'eye' },
    { id: 'cabinet', shape: rect(1620, 380, 260, 440), approach: { x: 1700, y: 930 }, facing: 'ur', cursor: 'gear' },
    { id: 'gap', shape: rect(720, 730, 130, 110), approach: { x: 790, y: 900 }, facing: 'ur', cursor: 'eye' },
    { id: 'to_chapel', shape: rect(40, 380, 300, 440), approach: { x: 240, y: 880 }, facing: 'ul', cursor: 'exit' },
    // клетка и стопор — для эпизода за шпица (центр стопора выше области клетки, чтобы они не перекрывались)
    { id: 'cage', shape: rect(487, 500, 230, 438), approach: { x: 900, y: 935 }, facing: 'ul', cursor: 'eye' },
    { id: 'cage_tinsel', shape: rect(702, 442, 70, 60), approach: { x: 900, y: 935 }, facing: 'ul', cursor: 'eye', hiddenIf: 'CHAPEL_CAGED' },
    { id: 'stopper', shape: rect(600, 425, 100, 70), approach: { x: 900, y: 935 }, facing: 'ul', cursor: 'hand', enabledIf: 'CHAPEL_CAGED' },
  ],
  points: { spawn: { x: 320, y: 920 }, spitz_spawn: { x: 400, y: 960 }, cage_exit: { x: 880, y: 935 }, ...gridPoints },
  sprites: [
    // до падения клетка висит на крюке (верх Y=160, высота 485 при 78%), после освобождения — открытая на полу
    // Клетка (подвешена)
    { name: 'cage_hung', texture: 'prop_tower_cage_closed', pos: { x: 648, y: 645 }, scale: 0.78, hideIf: 'CHAPEL_CAGED' },
    // Улика: мишура на клетке
    { name: 'cage_tinsel', texture: 'clue_tinsel', pos: { x: 725, y: 493 }, depthY: 646, scale: 0.48, hideIf: 'CHAPEL_CAGED' },
    // Шкафчик (открыт)
    { name: 'cabinet_open', texture: 'prop_tower_cabinet_open', pos: { x: 1825, y: 785 }, depthY: 820, scale: 0.97, showIf: 'TOWER_CABINET_OPEN' },
    // Лупа в шкафчике
    { name: 'cabinet_loupe', texture: 'ITEM_LOUPE', pos: { x: 1754, y: 633 }, depthY: 821, scale: 0.49, showIf: 'TOWER_CABINET_OPEN', hideIfItem: 'ITEM_LOUPE' },
    // Улика: шерсть в щели
    { name: 'gap_fur', texture: 'clue_fur', pos: { x: 781, y: 800 }, depthY: 802, scale: 0.28, showIf: 'TOWER_GAP_SEEN' },
    // Золотая клетка (открыта)
    { name: 'cage_open', texture: 'prop_golden_cage_open', pos: { x: 648, y: 938 }, scale: 0.55, showIf: 'CAGE_DONE' },
    // эпизод за шпица: дальние прутья → Ксюша внутри → ближние прутья; Тик и Так на крыше, стопор в петле, три коробки
    // Клетка — задний слой
    { name: 'cage_back', texture: 'prop_tower_cage_back', pos: { x: 648, y: 938 }, depthY: 500, scale: 0.78, ...CAGED },
    // Ксюша в клетке
    { name: 'ksyusha_caged', anim: 'ksyusha_caged', texture: 'ksyusha_caged', pos: { x: 650, y: 875 }, depthY: 880, scale: 0.82, speaker: 'ksyusha', ...CAGED },
    // Клетка — передний слой
    { name: 'cage_front', texture: 'prop_tower_cage_front', pos: { x: 648, y: 938 }, depthY: 890, scale: 0.78, ...CAGED },
    // Тик (в сцене с клеткой)
    { name: 'tik_cage', anim: 'tik_shelf', ambient: 'ambient.tik_shelf', texture: 'tik', scale: 0.82, pos: { x: 585, y: 458 }, depthY: 940, speaker: 'tik', ...CAGED },
    // Так (в сцене с клеткой)
    { name: 'tak_cage', anim: 'tak_shelf', ambient: 'ambient.tak_shelf', texture: 'tak', scale: 0.82, pos: { x: 705, y: 458 }, depthY: 940, speaker: 'tak', ...CAGED },
    // Стопор
    { name: 'stopper', texture: 'prop_stopper', pos: { x: 648, y: 470 }, depthY: 941, ...CAGED },
    // Большая коробка
    { name: 'box_l', texture: 'prop_box_l', pos: start(1, 1), depthY: start(1, 1).y, ...CAGED },
    // Средняя коробка
    { name: 'box_m', texture: 'prop_box_m', pos: start(1, 2), depthY: start(1, 2).y, ...CAGED },
    // Маленькая коробка
    { name: 'box_s', texture: 'prop_box_s', pos: start(1, 3), depthY: start(1, 3).y, ...CAGED },
    // Сова-бабушка вяжет на правой полке
    // Сова на полке
    { name: 'owl', anim: 'owl_knit', ambient: 'ambient.owl_knit', texture: 'owl_body', pos: { x: 1570, y: 624 }, scale: 0.82 },
  ],
};
export default { file: 'tower_mechanism', spec };
