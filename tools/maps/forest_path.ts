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
 * Тёмный лес (`docs/WORLD_MAP.md` §3 (8)). Фон `bg_forest_t23.png` + `fg_forest_t23.png` (еловая лапа справа внизу).
 * Опоры (ART_BIBLE T23): подходы к тропам по снегу — левая (460, 690), прямо (950, 670), правая (1440, 690);
 * ветки, с которых осыпается снег, — (300, 260), (950, 257), (1660, 280); общая поляна (899, 970); дорога назад (115, 770).
 */
const spec: MapSpec = {
  levelId: 'FOREST', background: 'bg_forest', pixelArt: false, footsteps: 'snow', music: 'mus_mystery',
  depthScale: { stops: [[650, 0.48], [900, 0.86], [1060, 1.02]] },
  walkable: [
    [{ x: 100, y: 880 }, { x: 1810, y: 880 }, { x: 1810, y: 932 },
      { x: 1580, y: 1060 }, { x: 100, y: 1060 }],
    rect(60, 740, 200, 160),
    [{ x: 380, y: 680 }, { x: 540, y: 680 }, { x: 640, y: 900 }, { x: 260, y: 900 }],
    [{ x: 880, y: 650 }, { x: 1020, y: 650 }, { x: 1100, y: 900 }, { x: 800, y: 900 }],
    [{ x: 1400, y: 680 }, { x: 1550, y: 680 }, { x: 1620, y: 900 }, { x: 1260, y: 900 }],
  ],
  blockers: [rect(55, 805, 67, 133)],
  hotspots: [
    { id: 'call', shape: rect(700, 760, 400, 200), approach: { x: 899, y: 960 }, facing: 'ur', cursor: 'talk' },
    { id: 'path_left', shape: rect(250, 300, 420, 400), approach: { x: 460, y: 690 }, facing: 'ul', cursor: 'hand' },
    { id: 'path_ahead', shape: rect(780, 250, 340, 400), approach: { x: 950, y: 670 }, facing: 'ur', cursor: 'hand' },
    { id: 'path_right', shape: rect(1280, 280, 380, 400), approach: { x: 1440, y: 690 }, facing: 'ur', cursor: 'hand' },
    { id: 'to_cave', shape: rect(1780, 560, 140, 460), approach: { x: 1760, y: 920 }, facing: 'ur', cursor: 'exit' },
    { id: 'to_square', shape: rect(0, 560, 200, 420), approach: { x: 140, y: 800 }, facing: 'ul', cursor: 'exit' },
  ],
  points: {
    spawn: { x: 260, y: 920 }, spitz_spawn: { x: 190, y: 950 },
    spawn_from_cave: { x: 1750, y: 918 }, spitz_from_cave: { x: 1680, y: 932 },
    snow_left: { x: 300, y: 260 }, snow_ahead: { x: 950, y: 257 }, snow_right: { x: 1660, y: 280 },
  },
};
export default { file: 'forest_path', spec };
