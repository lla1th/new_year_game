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
 *
 * Поля жителя или предмета (sprites):
 *   name           — имя; по нему сценарий находит спрайт
 *   texture        — ключ картинки из public/data/assets.json
 *   pos            — ПОДОШВЫ: x, y в px всей картинки. Чтобы подвинуть — меняй это
 *   scale          — размер: 1 = 100%, 0.72 = 72%
 *   ambient        — префикс реплик «мимоходом», которые персонаж говорит сам
 *   frozenUntil    — заморожен (в инее), пока флаг не стоит
 */

/**
 * Пещера Василисы (`docs/WORLD_MAP.md` §3 (9)). Фон `bg_cave_t23.png` + `fg_cave_t23.png` (правый край скалы).
 * Опоры (ART_BIBLE T23): Василиса в гнезде — низ (1040, 777); объятие на полу у пледа; мешок с деталями — низ (540, 748);
 * рисунок на уступе (1510, 691), доска над правым уступом; проём из леса — низ (144, 740).
 */
const hugFloor = { x: 960, y: 875 };
const spec: MapSpec = {
  levelId: 'CAVE', background: 'bg_cave', pixelArt: false, footsteps: 'floor', music: 'mus_mystery',
  depthScale: { stops: [[740, 0.7], [930, 0.96], [1060, 1.02]] },
  walkable: [[
    { x: 100, y: 740 }, { x: 280, y: 750 }, { x: 415, y: 838 }, { x: 1730, y: 838 },
    { x: 1720, y: 1060 }, { x: 100, y: 1060 },
  ]],
  blockers: [rect(790, 760, 430, 99)],
  hotspots: [
    { id: 'sack', shape: rect(413, 530, 258, 224), approach: { x: 560, y: 900 }, facing: 'ul', cursor: 'eye' },
    { id: 'board', shape: rect(1380, 270, 386, 340), approach: { x: 1400, y: 880 }, facing: 'ur', cursor: 'eye' },
    { id: 'drawing', shape: rect(1498, 610, 245, 110), approach: { x: 1520, y: 920 }, facing: 'ur', cursor: 'eye' },
    { id: 'vasilisa', shape: rect(930, 620, 220, 170), approach: hugFloor, facing: 'ur', cursor: 'talk' },
    { id: 'to_forest', shape: rect(0, 430, 260, 380), approach: { x: 220, y: 860 }, facing: 'dl', cursor: 'exit' },
  ],
  points: {
    spawn: { x: 320, y: 900 }, spitz_spawn: { x: 240, y: 930 },
    // после ролика «Слёзы Ксюши» — как на его последнем кадре v08
    hug_floor: { x: 865, y: 945 }, vasilisa_after_hug: { x: 1049, y: 945 },
  },
  sprites: [
    // Мешок с деталями часов
    { name: 'sack', texture: 'prop_clock_parts_sack', pos: { x: 542, y: 754 } },
    // Доска с планом
    { name: 'board', texture: 'prop_plan_board', pos: { x: 1573, y: 610 }, scale: 0.72 },
    // Рисунок хранителя
    { name: 'drawing', texture: 'prop_drawing_keeper', pos: { x: 1557, y: 720 }, scale: 0.36 },
    // Рисунок котёнка Василисы
    { name: 'kitten_drawing', texture: 'vasilisa_kitten_drawing', pos: { x: 1678, y: 720 }, scale: 0.36 },
    // Василиса (замороженная)
    { name: 'vasilisa', ambient: 'ambient.vasilisa', texture: 'vasilisa_frozen', pos: { x: 1040, y: 777 }, frozenUntil: 'CAVE_DONE' },
  ],
};
export default { file: 'cave_inside', spec };
