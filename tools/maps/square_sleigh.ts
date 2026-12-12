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
 * closedBlockers — дополнительные запреты, пока НЕ стоит флаг blockersUntil (закрытый проход)
 * blockersUntil  — флаг, после которого closedBlockers перестают действовать (проход открыт)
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
 *   showIf         — показывать, только когда флаг стоит
 *   hideIf         — скрыть, когда флаг стоит
 */

/**
 * Площадь: переулок с санями (отдельный экран, ART_BIBLE T23). Фон `bg_square_sleigh_t23.png`, 1920×1080.
 * Витрина и спуск к площади слева, фабричная арка в глубине, карман для парковки справа.
 * Сани — два слоя 784×405. Привязка по центру полозьев: в колее (1125, 660), 52%, в кармане (1546, 767), 59%.
 */
const sleighStart = { x: 1125, y: 660 };
const sleighScale = 0.52;
// Опоры в PNG кузова 784×405. В карту записываются их мировые координаты в начале поездки.
const sleighAnchor = (x: number, y: number) => ({
  x: sleighStart.x + (x - 392) * sleighScale,
  y: sleighStart.y + (y - 405) * sleighScale,
});
const sleighDisembark = { x: 1385, y: 802 };

const spec: MapSpec = {
  levelId: 'SQUARE', background: 'bg_square_sleigh', pixelArt: false, footsteps: 'snow', music: 'mus_square',
  depthScale: { stops: [[560, 0.4], [760, 0.7], [917, 0.96], [1060, 1.04]] },
  walkable: [[
    { x: 100, y: 1060 }, { x: 100, y: 900 }, { x: 650, y: 780 }, { x: 1000, y: 600 }, { x: 1300, y: 560 },
    { x: 1500, y: 700 }, { x: 1800, y: 800 }, { x: 1880, y: 1060 },
  ]],
  closedBlockers: [rect(960, 627, 325, 36)],
  blockersUntil: 'SLEIGH_MOVED',
  hotspots: [
    { id: 'sleigh', shape: rect(921, 449, 408, 211), approach: { x: 1015, y: 694 }, facing: 'ur', cursor: 'hand', hiddenIf: 'SLEIGH_MOVED' },
    { id: 'sleigh_parked', shape: rect(1340, 540, 410, 225), approach: sleighDisembark, facing: 'ur', cursor: 'eye', enabledIf: 'SLEIGH_MOVED', hiddenIf: 'FACTORY_SLEIGH_DEPARTED' },
    { id: 'to_factory', shape: rect(1170, 330, 250, 170), approach: { x: 1250, y: 590 }, facing: 'ur', cursor: 'exit' },
    { id: 'to_square', shape: rect(0, 600, 180, 460), approach: { x: 220, y: 940 }, facing: 'ul', cursor: 'exit' },
  ],
  points: {
    spawn: { x: 330, y: 960 }, spitz_spawn: { x: 590, y: 917 },
    spawn_from_hall: { x: 1120, y: 680 }, spitz_from_hall: { x: 1070, y: 725 },
    sleigh_step: sleighAnchor(128, 328),
    sleigh_seat: sleighAnchor(315, 186),
    sleigh_disembark: sleighDisembark,
    spitz_sleigh_wait: { x: 1318, y: 833 },
    sleigh_lookout: { x: 787, y: 851 }, spitz_lookout: { x: 690, y: 879 },
    konditer_sleigh_wait: { x: 1550, y: 896 },
    pryanya_sleigh_step: { x: 1354, y: 799 },
    pryanya_sleigh_board: { x: 1442, y: 735 },
    pryanya_sleigh_turn: { x: 1678, y: 827 },
    pryanya_sleigh_exit: { x: -240, y: 983 },
  },
  sprites: [
    // Сани Ники — задний слой
    { name: 'sleigh_back', texture: 'prop_nika_sleigh_back', pos: sleighStart, depthY: 652, scale: sleighScale, hideIf: 'SLEIGH_MOVED' },
    // Сани Ники — передний слой
    { name: 'sleigh_front', texture: 'prop_nika_sleigh_front', pos: sleighStart, depthY: 662, scale: sleighScale, hideIf: 'SLEIGH_MOVED' },
    // Припаркованные сани — задний слой
    { name: 'sleigh_parked_back', texture: 'prop_nika_sleigh_back', pos: { x: 1546, y: 767 }, depthY: 760, scale: 0.59, showIf: 'SLEIGH_MOVED', hideIf: 'FACTORY_SLEIGH_DEPARTED' },
    // Припаркованные сани — передний слой
    { name: 'sleigh_parked_front', texture: 'prop_nika_sleigh_front', pos: { x: 1546, y: 767 }, depthY: 770, scale: 0.59, showIf: 'SLEIGH_MOVED', hideIf: 'FACTORY_SLEIGH_DEPARTED' },
  ],
};
export default { file: 'square_sleigh', spec };
