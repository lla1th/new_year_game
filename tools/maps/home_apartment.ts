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
 *   depthY         — порядок слоёв (больше — ближе, закрывает дальних); если не указан, равен pos.y
 *   scale          — размер: 1 = 100%, 0.72 = 72%
 *   hideIf         — скрыть, когда флаг стоит
 *   hideIfItem     — скрыть, когда этот предмет уже в инвентаре
 */

/**
 * Квартира Ксюши (`docs/WORLD_MAP.md` §3 (0)). Фон bg_apartment → файл `bg_apartment_t23.png` (1920×1080).
 * Опоры (ART_BIBLE T23): Ксюша стоит на ковре (760, 992), порог двери — (1787, 875), шпиц выходит на ковёр (491, 950).
 * Как менять: прямоугольники `hotspots` — область клика, `approach` — куда подойдёт Ксюша, `facing` — куда смотрит.
 */
const spec: MapSpec = {
  levelId: 'HOME', background: 'bg_apartment', pixelArt: false, footsteps: 'floor', music: 'mus_town',
  depthScale: { stops: [[880, 0.89], [992, 1], [1060, 1.04]] },
  walkable: [rect(40, 900, 1840, 160), rect(1630, 875, 250, 45)],
  // Подлокотник и ножки дивана у края ковра; просвет для шпица справа свободен.
  blockers: [[{ x: 0, y: 865 }, { x: 378, y: 867 }, { x: 378, y: 906 }, { x: 0, y: 940 }]],
  hotspots: [
    { id: 'wall_clock', shape: rect(165, 305, 165, 320), approach: { x: 330, y: 960 }, facing: 'ul', cursor: 'eye' },
    { id: 'tree', shape: rect(500, 470, 220, 410), approach: { x: 610, y: 950 }, facing: 'ur', cursor: 'eye' },
    { id: 'window', shape: rect(700, 330, 270, 330), approach: { x: 830, y: 950 }, facing: 'ur', cursor: 'eye' },
    // Ксюша ждёт справа от траектории шпица, оставляя просвет и ковёр в кадре.
    { id: 'sofa', shape: rect(27, 640, 470, 300), approach: { x: 610, y: 968 }, facing: 'ul', cursor: 'hand' },
    { id: 'table', shape: rect(1080, 645, 104, 83), approach: { x: 1030, y: 960 }, facing: 'ur', cursor: 'hand' },
    { id: 'terrarium', shape: rect(1053, 483, 194, 90), approach: { x: 1150, y: 950 }, facing: 'ur', cursor: 'eye' },
    { id: 'fridge', shape: rect(1337, 513, 210, 354), approach: { x: 1450, y: 950 }, facing: 'ur', cursor: 'hand' },
    { id: 'door', shape: rect(1607, 433, 273, 434), approach: { x: 1770, y: 899 }, facing: 'ur', cursor: 'exit' },
  ],
  points: {
    spawn: { x: 760, y: 992 },
    // Опоры четырёх кадров вылезания. Первая точка также используется для чиха.
    sofa_spitz_hidden: { x: 410, y: 885 },
    sofa_spitz_edge: { x: 422, y: 898 },
    sofa_spitz_rug: { x: 478, y: 935 },
    spitz_spawn: { x: 491, y: 950 },
  },
  sprites: [
    // Сладости на столе
    { name: 'table_sweets', texture: 'prop_home_sweets', pos: { x: 942, y: 725 } },
    // Блокнот Ксюши на столе
    { name: 'table_notebook', texture: 'prop_ksyusha_notebook', pos: { x: 1132, y: 722 }, scale: 0.53, hideIf: 'HOME_NOTEBOOK_GOT' },
    // Мандарин на столе
    { name: 'table_tangerine', texture: 'ITEM_TANGERINE', pos: { x: 1040, y: 704 }, scale: 0.46, hideIf: 'HOME_TANGERINE_EATEN', hideIfItem: 'ITEM_TANGERINE' },
    // Открытый холодильник с колбасой
    { name: 'fridge_sausage', texture: 'prop_fridge_open', pos: { x: 1500, y: 892 }, depthY: 864, scale: 0.39, hideIf: 'HOME_SPITZ_FREED', hideIfItem: 'ITEM_SAUSAGE' },
  ],
};
export default { file: 'home_apartment', spec };
