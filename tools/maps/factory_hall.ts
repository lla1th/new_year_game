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
 *   flip           — true — отразить по горизонтали (смотрит влево)
 *   anim           — префикс кадровой анимации (по умолчанию — name)
 *   ambient        — префикс реплик «мимоходом», которые персонаж говорит сам
 *   speaker        — чьи реплики озвучивает спрайт (по умолчанию — name)
 *   canTurn        — на время реплики поворачивается лицом к Ксюше
 *   route          — маршрут: имена точек из points, между которыми ходит житель
 *   showIf         — показывать, только когда флаг стоит
 *   hideIf         — скрыть, когда флаг стоит
 */

/**
 * Пряничная фабрика: цех (`docs/WORLD_MAP.md` §3 (5a)). Панорама 2880×1080: `bg_factory_hall_t23.png` + `fg_factory_hall_t23.png`
 * (передняя часть конвейера закрывает Мармеладыча в позе пряток).
 * Опоры (ART_BIBLE T23): Кондитер ходит от (742, 870) до (997, 853); Мармеладыч (1312, 728); Лёха (1611, 855) у бака;
 * Пряня (2292, 797) отражён влево; склад (165, 737), ворота к вокзалу (2696, 733), выход на площадь (1440, 1040).
 */
const spec: MapSpec = {
  levelId: 'FACTORY', background: 'bg_factory_hall', pixelArt: false, width: 2880, footsteps: 'floor', music: 'mus_town',
  depthScale: { stops: [[735, 0.76], [950, 0.96], [1060, 1.02]] },
  walkable: [rect(100, 800, 2680, 260), rect(100, 725, 140, 110), rect(2610, 725, 170, 110)],
  hotspots: [
    { id: 'marmeladych', shape: rect(1210, 480, 220, 270), approach: { x: 1490, y: 877 }, facing: 'ul', cursor: 'talk', hiddenIf: 'FACTORY_MARM_COCOA' },
    { id: 'marmeladych_chew', shape: rect(1109, 450, 158, 287), approach: { x: 1060, y: 894 }, facing: 'ur', cursor: 'talk', enabledIf: 'FACTORY_MARM_COCOA' },
    { id: 'konditer', shape: rect(700, 560, 210, 320), approach: { x: 902, y: 940 }, facing: 'ul', cursor: 'talk', hiddenIf: 'FACTORY_RECONCILED' },
    { id: 'konditer_calm', shape: rect(914, 530, 168, 327), approach: { x: 823, y: 928 }, facing: 'ur', cursor: 'talk', enabledIf: 'FACTORY_RECONCILED' },
    { id: 'pryanya', shape: rect(2190, 520, 190, 290), approach: { x: 2080, y: 901 }, facing: 'ur', cursor: 'talk', hiddenIf: 'FACTORY_RECONCILED' },
    { id: 'pryanya_ready', shape: rect(2230, 510, 170, 303), approach: { x: 2112, y: 897 }, facing: 'ur', cursor: 'talk', enabledIf: 'FACTORY_RECONCILED', hiddenIf: 'FACTORY_PRYANYA_RODE' },
    { id: 'ovens', shape: rect(420, 300, 480, 380), approach: { x: 740, y: 900 }, facing: 'ul', cursor: 'eye' },
    { id: 'vat', shape: rect(1600, 200, 420, 380), approach: { x: 1800, y: 900 }, facing: 'ur', cursor: 'hand' },
    { id: 'conveyor', shape: rect(1700, 610, 420, 140), approach: { x: 1900, y: 900 }, facing: 'ur', cursor: 'eye' },
    { id: 'to_storage', shape: rect(60, 520, 220, 280), approach: { x: 175, y: 786 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_square', shape: rect(1190, 1010, 500, 70), approach: { x: 1440, y: 1040 }, facing: 'dl', cursor: 'exit' },
  ],
  points: { spawn: { x: 1440, y: 960 }, spitz_spawn: { x: 1360, y: 990 },
    spawn_from_storage: { x: 175, y: 822 }, spitz_from_storage: { x: 240, y: 878 }, konditer_oven: { x: 742, y: 870 }, konditer_desk: { x: 997, y: 853 } },
  sprites: [
    // Мармеладыч у конвейера
    { name: 'marmeladych', anim: 'marmeladych_hide', ambient: 'ambient.marmeladych_hide', texture: 'marmeladych_body', pos: { x: 1312, y: 728 }, hideIf: 'FACTORY_MARM_COCOA' },
    // Мармеладыч пересаживается на ящик перед конвейером.
    { name: 'marmeladych_chew', speaker: 'marmeladych', anim: 'marmeladych_chew', ambient: 'ambient.marmeladych_chew', canTurn: true, texture: 'marmeladych_body', pos: { x: 1188, y: 720 }, depthY: 747, showIf: 'FACTORY_MARM_COCOA' },
    // Кондитер (ходит по цеху)
    { name: 'konditer', anim: 'konditer_papers', ambient: 'ambient.konditer_papers', route: ['konditer_oven', 'konditer_desk'], texture: 'konditer_body', pos: { x: 742, y: 870 }, hideIf: 'FACTORY_RECONCILED' },
    // Кондитер, вариант после примирения
    { name: 'konditer_calm', speaker: 'konditer', anim: 'konditer_calm', ambient: 'ambient.konditer_calm', canTurn: true, texture: 'konditer_body', pos: { x: 997, y: 853 }, showIf: 'FACTORY_RECONCILED' },
    // Пряня (бьёт по конвейеру)
    { name: 'pryanya', anim: 'pryanya_strike', ambient: 'ambient.pryanya_strike', canTurn: true, texture: 'pryanya_body_strike', pos: { x: 2292, y: 797 }, flip: true, hideIf: 'FACTORY_RECONCILED' },
    // Пряня, вариант после примирения
    { name: 'pryanya_ready', speaker: 'pryanya', anim: 'pryanya_ready', ambient: 'ambient.pryanya_ready', texture: 'pryanya_ready_idle', pos: { x: 2310, y: 800 }, flip: true, showIf: 'FACTORY_RECONCILED', hideIf: 'FACTORY_PRYANYA_RODE' },
  ],
};
export default { file: 'factory_hall', spec };
