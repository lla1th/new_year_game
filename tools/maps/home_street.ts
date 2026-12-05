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
 *
 * Поля кликабельной зоны (hotspots):
 *   id             — имя зоны; по нему src/game/levels/<УРОВЕНЬ>.ts находит, что делать по клику
 *   shape          — область клика: rect(x, y, ширина, высота) или список точек многоугольника
 *   approach       — куда подойдёт Ксюша перед действием (точка внутри walkable)
 *   facing         — куда она смотрит: ul / ur / dl / dr (вверх-влево, вверх-вправо, вниз-влево, вниз-вправо)
 *   cursor         — значок при наведении: eye (осмотреть), talk (говорить), hand (взять), exit (переход)
 */

/**
 * Улица у дома (`docs/WORLD_MAP.md` §3 (1)). Фон `bg_street_home_t23.png` + передний план `fg_street_home_t23.png`.
 * Опоры (ART_BIBLE T23): у ступенек (414, 918), поворот (979, 841), перед аркой башни (1556, 667).
 * Дорога идёт вглубь по диагонали — `walkable` это многоугольник вдоль неё.
 */
const spec: MapSpec = {
  levelId: 'HOME', background: 'bg_street_home', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  // Дорога уходит вглубь: подошвы (414, 918) → 96%, (979, 841) → 80%, перед аркой (1556, 667) → 32%
  depthScale: { stops: [[667, 0.32], [841, 0.8], [918, 0.96], [1060, 1]] },
  walkable: [[
    { x: 40, y: 1060 }, { x: 40, y: 900 }, { x: 500, y: 880 }, { x: 900, y: 800 }, { x: 1250, y: 730 },
    { x: 1500, y: 680 }, { x: 1640, y: 680 }, { x: 1700, y: 740 }, { x: 1880, y: 820 }, { x: 1880, y: 1060 },
  ]],
  blockers: [rect(0, 907, 86, 46)],
  hotspots: [
    { id: 'to_apartment', shape: rect(320, 400, 190, 400), approach: { x: 414, y: 918 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_square', shape: rect(1480, 500, 190, 170), approach: { x: 1556, y: 700 }, facing: 'ur', cursor: 'exit' },
  ],
  points: {
    spawn: { x: 430, y: 940 }, spitz_spawn: { x: 520, y: 970 },
    spawn_from_square: { x: 1538, y: 735 }, spitz_from_square: { x: 1595, y: 710 },
  },
};
export default { file: 'home_street', spec };
