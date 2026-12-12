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
 */

/**
 * Пряничная фабрика: склад (`docs/WORLD_MAP.md` §3 (5b)). Фон `bg_factory_storage_t23.png` + `fg_factory_storage_t23.png` (бочка слева).
 * Опоры (ART_BIBLE T23): порог морозилки (585, 742), ручка (690, 492); следы от (813, 931) до подоконника (1153, 622);
 * основания мешков (1468, 756), (1634, 762), (1811, 765); проход Ксюши Y≈915; выход в цех — слева за бочкой.
 */
const spec: MapSpec = {
  levelId: 'FACTORY', background: 'bg_factory_storage', pixelArt: false, footsteps: 'floor', music: 'mus_factory',
  depthScale: { stops: [[760, 0.8], [930, 0.96], [1060, 1.02]] },
  walkable: [rect(150, 800, 1730, 260), rect(175, 750, 105, 78), rect(440, 766, 290, 65), rect(870, 770, 340, 60)],
  blockers: [rect(0, 760, 172, 125), rect(1370, 750, 520, 66)],
  hotspots: [
    { id: 'freezer', shape: rect(440, 220, 330, 520), approach: { x: 585, y: 790 }, facing: 'ul', cursor: 'eye' },
    { id: 'window', shape: rect(1040, 470, 230, 190), approach: { x: 1153, y: 800 }, facing: 'ur', cursor: 'eye' },
    { id: 'paws', shape: [
      { x: 1120, y: 644 }, { x: 1190, y: 648 }, { x: 1135, y: 789 },
      { x: 1420, y: 807 }, { x: 1410, y: 855 }, { x: 1050, y: 838 },
      { x: 865, y: 1000 }, { x: 718, y: 1000 }, { x: 900, y: 837 },
      { x: 525, y: 818 }, { x: 525, y: 760 }, { x: 985, y: 780 },
    ], approach: { x: 860, y: 930 }, facing: 'ur', cursor: 'eye' },
    { id: 'shelves', shape: rect(1300, 180, 580, 360), approach: { x: 1500, y: 830 }, facing: 'ur', cursor: 'eye' },
    { id: 'sacks', shape: rect(1380, 560, 520, 230), approach: { x: 1640, y: 880 }, facing: 'ur', cursor: 'hand' },
    { id: 'to_hall', shape: rect(36, 235, 190, 500), approach: { x: 224, y: 790 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 509, y: 915 }, spitz_spawn: { x: 420, y: 945 },
    spawn_from_hall: { x: 224, y: 790 }, spitz_from_hall: { x: 290, y: 840 } },
  sprites: [],
};
export default { file: 'factory_storage', spec };
