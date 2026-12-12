import { rect, type MapSpec } from '../mapSpec.ts';

/*
 * СПРАВКА ПО АТРИБУТАМ ЭТОЙ КАРТЫ (после правок: npm run maps:build).
 * Координаты — в пикселях всей картинки, начало слева сверху.
 *
 * levelId        — район, к которому относится экран (HOME, SQUARE, FAIR…); как в src/game/levels/
 * background     — ключ фона из public/data/assets.json (bg_*). Передний план берётся сам: bg_x → fg_x
 * pixelArt       — false: рисованная картинка (сглаживается), true: пиксельная
 * width          — ширина сцены в px: 1920 (по умолчанию) или панорама 2880/3840; должна совпадать с PNG. Высота всегда 1080
 * footsteps      — звук шагов Ксюши: snow (снег), floor (пол), metal (металл)
 * music          — ключ музыки экрана
 * depthScale     — размер Ксюши и шпица по высоте: stops = [[Y, масштаб], …] (между Y — плавно); zone — только внутри многоугольника
 * walkable       — где можно ходить: прямоугольники rect(x, y, ширина, высота) или многоугольники из точек
 * blockers       — куда нельзя ходить: основания декораций и жителей на земле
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
 *
 * Поля жителя или предмета (sprites):
 *   name           — имя; по нему сценарий находит спрайт
 *   texture        — ключ картинки из public/data/assets.json
 *   pos            — ПОДОШВЫ: x, y в px всей картинки. Чтобы подвинуть — меняй это
 *   scale          — размер: 1 = 100%, 0.72 = 72%
 *   flip           — true — отразить по горизонтали (смотрит влево)
 *   anim           — префикс кадровой анимации (по умолчанию — name)
 *   ambient        — префикс реплик «мимоходом», которые персонаж говорит сам
 *   hideIf         — скрыть, когда флаг стоит
 */

/**
 * Вокзал: перрон (`docs/WORLD_MAP.md` §3 (6a)). Панорама 2880×1080: `bg_station_t23.png` + `fg_station_t23.png`
 * (турникет на переднем плане перекрывает персонажа при подходе с дальней стороны).
 * Опоры (ART_BIBLE T23): контролёр (960, 877) справа от турникета; урна — низ (1244, 900) при 53%;
 * дорога к площади слева (230, 776); нижняя ступень входа в поезд (2395, 741); Ксюша идёт по Y≈952.
 */
const spec: MapSpec = {
  levelId: 'STATION', background: 'bg_station', pixelArt: false, width: 2880, footsteps: 'floor', music: 'mus_station',
  depthScale: { stops: [[745, 0.74], [950, 0.96], [1060, 1.02]] },
  walkable: [rect(100, 860, 2680, 200), rect(120, 770, 130, 110), rect(2300, 735, 150, 145)],
  // Между основанием турникета и ограждением у ближнего края остаётся проход.
  blockers: [
    rect(1450, 815, 490, 44),
    [{ x: 757, y: 883 }, { x: 832, y: 883 }, { x: 858, y: 900 }, { x: 844, y: 910 },
      { x: 764, y: 910 }, { x: 746, y: 900 }],
    rect(1205, 867, 78, 42),
    [{ x: 783, y: 1008 }, { x: 824, y: 1008 }, { x: 789, y: 1080 }, { x: 733, y: 1080 }],
  ],
  closedBlockers: [rect(720, 855, 115, 210)],
  blockersUntil: 'STATION_TURNSTILE_OPEN',
  hotspots: [
    { id: 'loco', shape: rect(640, 230, 780, 420), approach: { x: 675, y: 937 }, facing: 'ur', cursor: 'eye' },
    { id: 'turnstile', shape: rect(700, 640, 230, 260), approach: { x: 675, y: 950 }, facing: 'ur', cursor: 'hand' },
    { id: 'walrus', shape: rect(880, 620, 160, 270), approach: { x: 690, y: 928 }, facing: 'ur', cursor: 'talk' },
    { id: 'bin', shape: rect(1190, 740, 110, 170), approach: { x: 1244, y: 960 }, facing: 'ur', cursor: 'hand', enabledIf: 'STATION_TURNSTILE_OPEN' },
    { id: 'train_door', shape: rect(2330, 430, 220, 310), approach: { x: 2370, y: 800 }, facing: 'ur', cursor: 'exit', enabledIf: 'STATION_TURNSTILE_OPEN' },
    { id: 'crow', shape: rect(1570, 380, 130, 170), approach: { x: 1640, y: 900 }, facing: 'ur', cursor: 'talk', enabledIf: 'STATION_TURNSTILE_OPEN' },
    { id: 'to_square', shape: rect(60, 560, 260, 280), approach: { x: 210, y: 838 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 400, y: 930 }, spitz_spawn: { x: 320, y: 970 },
    spawn_from_square: { x: 218, y: 866 }, spitz_from_square: { x: 272, y: 920 },
    spawn_from_corridor: { x: 2370, y: 832 }, spitz_from_corridor: { x: 2350, y: 912 }, },
  sprites: [
    // Ящик у прохода
    { name: 'crate_gate', texture: 'station_crate', pos: { x: 774, y: 963 }, hideIf: 'STATION_TURNSTILE_OPEN' },
    // Ворона на снежном краю крыши киоска: лапы (1637, 551), 80%, отражена влево
    // Ворона на крыше киоска
    { name: 'crow', anim: 'crow', ambient: 'ambient.crow_station', texture: 'crow_body', pos: { x: 1637, y: 551 }, scale: 0.8, flip: true },
    // Урна
    { name: 'bin', texture: 'prop_trash_bin', pos: { x: 1244, y: 900 }, scale: 0.53 },
    // Морж-контролёр
    { name: 'walrus', anim: 'walrus_tickets', ambient: 'ambient.walrus_tickets', texture: 'walrus_inspector_body', pos: { x: 960, y: 877 }, flip: true },
  ],
};
export default { file: 'station_platform', spec };
