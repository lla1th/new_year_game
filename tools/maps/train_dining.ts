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
 * Опоры (ART_BIBLE T23; в ячейке 384×384 центр = левый верх + 192): Фифа (669, 767), Пломбир (1407, 693) отражён,
 * Белопер (1759, 768), Леденчик (2332, 814) отражён к залу, Самоварова ходит по Y=936, доска улик (2692, 380),
 * дверь в коридор — порог (205, 753).
 */
const spec: MapSpec = {
  levelId: 'STATION', background: 'bg_train_dining', pixelArt: false, width: 2880, footsteps: 'floor', music: 'mus_mystery',
  depthScale: { stops: [[750, 0.76], [940, 0.96], [1060, 1.02]] },
  walkable: [rect(120, 860, 2640, 200), rect(120, 740, 200, 150)],
  // Столик переднего плана у доски улик.
  blockers: [[{ x: 2640, y: 952 }, { x: 2880, y: 905 }, { x: 2880, y: 1080 }, { x: 2530, y: 1080 }]],
  hotspots: [
    { id: 'to_corridor', shape: rect(60, 260, 260, 500), approach: { x: 220, y: 900 }, facing: 'ul', cursor: 'exit' },
    { id: 'lekha', shape: rect(2440, 575, 120, 335), approach: { x: 2628, y: 916 }, facing: 'ul', cursor: 'talk' },
    { id: 'board', shape: rect(2560, 240, 260, 280), approach: { x: 2692, y: 930 }, facing: 'ur', cursor: 'hand' },
    { id: 'samovarova', shape: rect(320, 640, 220, 300), approach: { x: 254, y: 999 }, facing: 'ur', cursor: 'talk', hiddenIf: 'EXPRESS_BODY_MOVED' },
    { id: 'fifa', shape: rect(570, 430, 210, 340), approach: { x: 844, y: 925 }, facing: 'ul', cursor: 'talk', hiddenIf: 'EXPRESS_BODY_MOVED' },
    { id: 'plombir', shape: rect(1290, 330, 230, 370), approach: { x: 1210, y: 927 }, facing: 'ur', cursor: 'talk' },
    { id: 'peacock', shape: rect(1660, 430, 200, 350), approach: { x: 1910, y: 926 }, facing: 'ul', cursor: 'talk' },
    { id: 'ledenchik', shape: rect(2230, 480, 200, 340), approach: { x: 2190, y: 941 }, facing: 'ur', cursor: 'talk' },
    { id: 'samovarova_finale', shape: rect(1140, 625, 190, 308), approach: { x: 1058, y: 977 }, facing: 'ur', cursor: 'talk', enabledIf: 'EXPRESS_BODY_MOVED' },
    { id: 'fifa_finale', shape: rect(1447, 641, 170, 265), approach: { x: 1718, y: 979 }, facing: 'ul', cursor: 'talk', enabledIf: 'EXPRESS_BODY_MOVED' },
    { id: 'bryuzgin_thawed', shape: rect(2005, 561, 172, 261), approach: { x: 1885, y: 962 }, facing: 'ur', cursor: 'talk', enabledIf: 'EXPRESS_BRYUZGIN_THAWED' },
  ],
  points: {
    spawn: { x: 235, y: 920 }, spitz_spawn: { x: 160, y: 935 }, gifts_lookout: { x: 1850, y: 1005 },
    award_lookout: { x: 2410, y: 969 },
    samovarova_a: { x: 420, y: 936 }, samovarova_b: { x: 1232, y: 936 },
  },
  sprites: [
    // Лёха
    { name: 'lekha', ambient: 'ambient.lekha', texture: 'lekha_body', pos: { x: 2495, y: 882 } },
    // Самоварова (ходит по вагону)
    { name: 'samovarova', anim: 'samovarova_pour', ambient: 'ambient.samovarova_pour', route: ['samovarova_a', 'samovarova_b'], texture: 'samovarova_body', pos: { x: 420, y: 936 }, hideIf: 'EXPRESS_BODY_MOVED' },
    // Фифа
    { name: 'fifa', anim: 'fifa_sit', ambient: 'ambient.fifa_sit', canTurn: true, texture: 'fifa_body', pos: { x: 669, y: 767 }, hideIf: 'EXPRESS_BODY_MOVED' },
    // Пломбир
    { name: 'plombir', anim: 'plombir_fan', ambient: 'ambient.plombir_fan', texture: 'plombir_body', pos: { x: 1407, y: 693 }, flip: true },
    // Белопер
    { name: 'peacock', anim: 'beloper_tea', ambient: 'ambient.beloper_tea', texture: 'beloper_body', pos: { x: 1759, y: 768 } },
    // Леденчик
    { name: 'ledenchik', anim: 'ledenchik_sleep', ambient: 'ambient.ledenchik_sleep', texture: 'ledenchik_body', pos: { x: 2332, y: 814 }, flip: true },
    // Самоварова, вариант для финала
    { name: 'samovarova_finale', anim: 'samovarova_pour', ambient: 'ambient.samovarova_guest', speaker: 'samovarova', texture: 'samovarova_body', pos: { x: 1235, y: 930 }, showIf: 'EXPRESS_BODY_MOVED' },
    // Фифа, вариант для финала
    { name: 'fifa_finale', anim: 'fifa_sit', ambient: 'ambient.fifa_guest', speaker: 'fifa', texture: 'fifa_body', pos: { x: 1550, y: 895 }, showIf: 'EXPRESS_BODY_MOVED' },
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
