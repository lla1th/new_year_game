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
 * backgroundIf   — второй фон «после события»: { flag, key } — когда флаг стоит, показывается фон key
 * depthScale     — размер Ксюши и шпица по высоте: stops = [[Y, масштаб], …] (между Y — плавно); zone — только внутри многоугольника
 * walkable       — где можно ходить: прямоугольники rect(x, y, ширина, высота) или многоугольники из точек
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
 *   hiddenIf       — зона отключается, когда этот флаг стоит
 *
 * Поля жителя или предмета (sprites):
 *   name           — имя; по нему сценарий находит спрайт
 *   texture        — ключ картинки из public/data/assets.json
 *   pos            — ПОДОШВЫ: x, y в px всей картинки. Чтобы подвинуть — меняй это
 *   depthY         — порядок слоёв (больше — ближе, закрывает дальних); если не указан, равен pos.y
 *   hideIf         — скрыть, когда флаг стоит
 *   frozenUntil    — заморожен (в инее), пока флаг не стоит
 */

/** Экспресс: спальное купе Брюзгина. Проход вдоль кровати и порог слева. */
const spec: MapSpec = {
  levelId: 'STATION', background: 'close_compartment', pixelArt: false, footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[850, 0.96], [930, 1.14], [1050, 1.27]] },
  walkable: [rect(70, 870, 1770, 180), rect(60, 827, 125, 70)],
  hotspots: [
    {
      id: 'tea',
      shape: [
        [472, 651], [472, 546], [531, 546], [548, 518], [582, 518], [609, 548], [649, 548],
        [653, 574], [759, 574], [778, 590], [778, 641], [752, 657], [531, 657],
      ].map(([x, y]) => ({ x, y })),
      approach: { x: 650, y: 911 }, facing: 'ur', cursor: 'eye',
    },
    { id: 'pillow', shape: rect(1744, 482, 101, 135), approach: { x: 1720, y: 911 }, facing: 'ur', cursor: 'hand' },
    { id: 'bryuzgin', shape: rect(1114, 450, 628, 184), approach: { x: 1035, y: 920 }, facing: 'ur', cursor: 'talk', hiddenIf: 'EXPRESS_VERDICT' },
    { id: 'stain', shape: rect(1471, 494, 105, 61), approach: { x: 1500, y: 911 }, facing: 'ur', cursor: 'eye', hiddenIf: 'EXPRESS_VERDICT' },
    { id: 'to_corridor', shape: rect(49, 200, 257, 650), approach: { x: 125, y: 854 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 357, y: 980 }, spitz_spawn: { x: 253, y: 1014 }, discovery_guide: { x: 843, y: 899 } },
  sprites: [
    // Брюзгин (лежит)
    { name: 'bryuzgin', texture: 'bryuzgin_lying', pos: { x: 1430, y: 635 }, depthY: 858, frozenUntil: 'EXPRESS_BRYUZGIN_THAWED', hideIf: 'EXPRESS_VERDICT' },
  ],
};
export default { file: 'train_compartment', spec };
