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
 *   flip           — true — отразить по горизонтали (смотрит влево)
 *   anim           — префикс кадровой анимации (по умолчанию — name)
 *   ambient        — префикс реплик «мимоходом», которые персонаж говорит сам
 *   speaker        — чьи реплики озвучивает спрайт (по умолчанию — name)
 *   canTurn        — на время реплики поворачивается лицом к Ксюше
 *   route          — маршрут: имена точек из points, между которыми ходит житель
 *   showIf         — показывать, только когда флаг стоит
 *   hideIf         — скрыть, когда флаг стоит
 *   frozenUntil    — заморожен (в инее), пока флаг не стоит
 */

/**
 * Экспресс: вагон-ресторан (`docs/WORLD_MAP.md` §3 (6c)). Панорама 2880×1080: `bg_train_dining_t23.png` + `fg_train_dining_t23.png`
 * (нижняя правая столешница на переднем плане, проход по ковру свободен).
 * Опоры: Фифа справа за первым столом, Пломбир и Белопер за вторым.
 * Леденчик слева за третьим, в финале встаёт у своего места. Самоварова проходит у первого стола. Лёха стоит у доски.
 */
const fifaSeat = { x: 900, y: 729 };
const fifaSeatContact = { x: 928, y: 677 };

const spec: MapSpec = {
  levelId: 'STATION', background: 'bg_train_dining', pixelArt: false, width: 2880, footsteps: 'floor', music: 'mus_express',
  depthScale: { stops: [[750, 0.76], [940, 0.96], [1060, 1.02]] },
  walkable: [rect(120, 860, 2640, 200), rect(120, 740, 200, 150), rect(2220, 745, 210, 145)],
  // Столик переднего плана у доски улик.
  blockers: [[{ x: 2640, y: 952 }, { x: 2880, y: 905 }, { x: 2880, y: 1080 }, { x: 2530, y: 1080 }]],
  hotspots: [
    { id: 'napkin', shape: rect(728, 570, 86, 74), approach: { x: 773, y: 911 }, facing: 'ur', cursor: 'eye' },
    { id: 'dinner_ticket', shape: rect(1261, 586, 75, 52), approach: { x: 1301, y: 916 }, facing: 'ul', cursor: 'eye' },
    { id: 'to_corridor', shape: rect(60, 260, 260, 500), approach: { x: 220, y: 900 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_corridor_rear', shape: rect(2200, 310, 245, 444), approach: { x: 2320, y: 880 }, facing: 'ur', cursor: 'exit' },
    { id: 'lekha', shape: rect(2440, 575, 120, 335), approach: { x: 2628, y: 916 }, facing: 'ul', cursor: 'talk' },
    { id: 'board', shape: rect(2560, 240, 260, 280), approach: { x: 2692, y: 930 }, facing: 'ur', cursor: 'hand' },
    { id: 'samovarova', shape: rect(475, 640, 220, 300), approach: { x: 450, y: 999 }, facing: 'ur', cursor: 'talk', hiddenIf: 'EXPRESS_BODY_MOVED' },
    { id: 'fifa', shape: rect(849, 491, 165, 240), approach: { x: 958, y: 895 }, facing: 'ul', cursor: 'talk', hiddenIf: 'EXPRESS_BODY_MOVED' },
    { id: 'plombir', shape: rect(1066, 468, 195, 234), approach: { x: 1120, y: 927 }, facing: 'ur', cursor: 'talk' },
    { id: 'peacock', shape: rect(1373, 487, 188, 245), approach: { x: 1480, y: 926 }, facing: 'ul', cursor: 'talk' },
    { id: 'ledenchik', shape: rect(1653, 518, 174, 312), approach: { x: 1690, y: 930 }, facing: 'ur', cursor: 'talk' },
    { id: 'samovarova_finale', shape: rect(1140, 625, 190, 308), approach: { x: 1058, y: 977 }, facing: 'ur', cursor: 'talk', enabledIf: 'EXPRESS_BODY_MOVED' },
    { id: 'fifa_finale', shape: rect(837, 491, 206, 346), approach: { x: 958, y: 895 }, facing: 'ul', cursor: 'talk', enabledIf: 'EXPRESS_BODY_MOVED' },
    { id: 'bryuzgin_thawed', shape: rect(2005, 561, 172, 261), approach: { x: 1885, y: 962 }, facing: 'ur', cursor: 'talk', enabledIf: 'EXPRESS_BRYUZGIN_THAWED' },
  ],
  points: {
    spawn: { x: 235, y: 920 }, spitz_spawn: { x: 160, y: 935 }, gifts_lookout: { x: 1850, y: 1005 },
    spawn_from_corridor: { x: 235, y: 920 }, spitz_from_corridor: { x: 160, y: 935 },
    spawn_from_corridor_rear: { x: 2320, y: 880 }, spitz_from_corridor_rear: { x: 2275, y: 930 },
    award_lookout: { x: 2410, y: 969 },
    contact_fifa: fifaSeatContact, contact_fifa_finale: fifaSeatContact, contact_peacock: { x: 1456, y: 680 },
    samovarova_a: { x: 580, y: 936 }, samovarova_b: { x: 1070, y: 936 },
  },
  sprites: [
    { name: 'napkin', texture: 'train_napkin', pos: { x: 770, y: 642 }, scale: 0.75 },
    { name: 'dinner_ticket', texture: 'train_dinner_ticket', pos: { x: 1298, y: 636 }, scale: 0.85 },
    // Лёха
    { name: 'lekha', ambient: 'ambient.lekha', texture: 'lekha_body', pos: { x: 2495, y: 882 } },
    // Самоварова (ходит по вагону)
    { name: 'samovarova', anim: 'samovarova_pour', ambient: 'ambient.samovarova_pour', route: ['samovarova_a', 'samovarova_b'], texture: 'samovarova_body', pos: { x: 580, y: 936 }, hideIf: 'EXPRESS_BODY_MOVED' },
    // Фифа
    { name: 'fifa', anim: 'fifa_sit', ambient: 'ambient.fifa_sit', texture: 'fifa_body', pos: fifaSeat, depthY: 708, flip: true, hideIf: 'EXPRESS_BODY_MOVED' },
    // Пломбир
    { name: 'plombir', anim: 'plombir_fan', ambient: 'ambient.plombir_fan', texture: 'plombir_body', pos: { x: 1155, y: 700 }, depthY: 699 },
    // Белопер
    { name: 'peacock', anim: 'beloper_tea', ambient: 'ambient.beloper_tea', texture: 'beloper_body', pos: { x: 1415, y: 729 }, depthY: 709, scale: 0.9, flip: true },
    // Леденчик
    { name: 'ledenchik', ambient: 'ambient.ledenchik_sleep', texture: 'ledenchik_seated', pos: { x: 1733, y: 757 }, depthY: 711, hideIf: 'EXPRESS_BODY_MOVED' },
    { name: 'ledenchik_standing', anim: 'ledenchik_sleep', ambient: 'ambient.ledenchik_sleep', speaker: 'ledenchik', texture: 'ledenchik_body', pos: { x: 1770, y: 823 }, showIf: 'EXPRESS_BODY_MOVED' },
    // Самоварова, вариант для финала
    { name: 'samovarova_finale', anim: 'samovarova_pour', ambient: 'ambient.samovarova_guest', speaker: 'samovarova', texture: 'samovarova_body', pos: { x: 1235, y: 930 }, showIf: 'EXPRESS_BODY_MOVED' },
    // Фифа, вариант для финала
    { name: 'fifa_finale', anim: 'fifa_sit', ambient: 'ambient.fifa_guest', speaker: 'fifa', texture: 'fifa_body', pos: fifaSeat, depthY: 708, flip: true, showIf: 'EXPRESS_BODY_MOVED', hideIf: 'EXPRESS_FIFA_STOOD' },
    { name: 'fifa_standing', ambient: 'ambient.fifa_guest', speaker: 'fifa', texture: 'fifa_stand', pos: { x: 961, y: 832 }, canTurn: true, showIf: 'EXPRESS_FIFA_STOOD' },
    // Брюзгин на носилках
    { name: 'bryuzgin_stretcher', texture: 'express_stretcher', pos: { x: 2050, y: 937 }, showIf: 'EXPRESS_BODY_MOVED', hideIf: 'EXPRESS_BRYUZGIN_THAWED' },
    // Брюзгин, которого несут
    { name: 'bryuzgin_carried', texture: 'bryuzgin_lying', pos: { x: 2050, y: 837 }, depthY: 938, scale: 0.62, frozenUntil: 'EXPRESS_BRYUZGIN_THAWED', showIf: 'EXPRESS_BODY_MOVED', hideIf: 'EXPRESS_BRYUZGIN_THAWED' },
    // Стул Брюзгина
    { name: 'bryuzgin_chair', texture: 'express_dining_chair', pos: { x: 2116, y: 816 }, depthY: 815, showIf: 'EXPRESS_BRYUZGIN_THAWED' },
    // Брюзгин оттаявший, с подарками
    { name: 'bryuzgin_thawed', anim: 'bryuzgin_gifts_sit', ambient: 'ambient.bryuzgin_gifts_sit', speaker: 'bryuzgin', texture: 'bryuzgin_body_gifts', pos: { x: 2062, y: 818 }, flip: true, showIf: 'EXPRESS_BRYUZGIN_THAWED' },
  ],
};
export default { file: 'train_dining', spec };
