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
 * backgroundIf   — второй фон «после события»: { flag, key } — когда флаг стоит, показывается фон key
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
 *   showIf         — показывать, только когда флаг стоит
 *   hideIf         — скрыть, когда флаг стоит
 *   hideIfItem     — скрыть, когда этот предмет уже в инвентаре
 *   frozenUntil    — заморожен (в инее), пока флаг не стоит
 *   thawedTexture  — картинка после разморозки
 */

/**
 * Центральная площадь — хаб (`docs/WORLD_MAP.md` §3 (3)). Панорама 3840×1080: `bg_square_t23.png`,
 * после полуночи — `bg_square_midnight_t23.png`, передний план `fg_square_t23.png`.
 * Ёлка (со Светой), ворота и сани открываются отдельными экранами: `square_tree`, `square_gate`, `square_sleigh`.
 * Возвращение с них — в точку `spawn_from_<экран>` (ту, откуда Ксюша ушла).
 * Опоры (ART_BIBLE T23, таблица «Площадь»): Снеговик (716, 867), Света у ёлки (2260, 816), Пингвин на лавке (2872, 698),
 * Ворона на фонаре (3010, 467), створки ворот (3549, 725), звезда (2017, 76). Все координаты — на всей панораме.
 */
const spec: MapSpec = {
  levelId: 'SQUARE', background: 'bg_square', pixelArt: false, width: 3840, footsteps: 'snow', music: 'mus_town',
  backgroundIf: { flag: 'MIDNIGHT', key: 'bg_square_midnight' },
  depthScale: { stops: [[600, 0.44], [690, 0.64], [850, 0.93], [1060, 1.03]] },
  walkable: [
    rect(40, 760, 3760, 300),
    // переулок к фабрике (вглубь у витрины слева)
    [{ x: 780, y: 600 }, { x: 940, y: 600 }, { x: 1100, y: 776 }, { x: 640, y: 776 }],
    // проход под аркой башни (к Часовне)
    [{ x: 3190, y: 640 }, { x: 3350, y: 640 }, { x: 3440, y: 776 }, { x: 3120, y: 776 }],
  ],
  // Основания реквизита и опоры стоящих жителей на мостовой.
  blockers: [rect(1850, 745, 360, 42), rect(175, 742, 160, 51), rect(2890, 735, 180, 39),
    rect(2220, 920, 80, 26), rect(1700, 801, 60, 34), rect(2105, 815, 60, 34),
    rect(48, 952, 90, 51), rect(3578, 976, 262, 65)],
  hotspots: [
    { id: 'tree', shape: rect(1750, 100, 510, 675), approach: { x: 2040, y: 861 }, facing: 'ur', cursor: 'eye' },
    { id: 'sveta', shape: rect(2190, 545, 150, 395), approach: { x: 2340, y: 926 }, facing: 'ul', cursor: 'eye' },
    { id: 'snowman', shape: rect(620, 640, 220, 240), approach: { x: 535, y: 950 }, facing: 'ur', cursor: 'talk' },
    { id: 'penguin', shape: rect(2790, 520, 200, 190), approach: { x: 2670, y: 801 }, facing: 'ur', cursor: 'talk' },
    { id: 'crow', shape: rect(2960, 380, 100, 120), approach: { x: 3060, y: 790 }, facing: 'ur', cursor: 'talk' },
    { id: 'bench', shape: rect(110, 690, 200, 130), approach: { x: 220, y: 880 }, facing: 'ur', cursor: 'hand' },
    { id: 'to_chapel', shape: rect(3180, 520, 170, 200), approach: { x: 3265, y: 760 }, facing: 'ur', cursor: 'exit' },
    { id: 'to_factory', shape: rect(790, 560, 160, 120), approach: { x: 900, y: 700 }, facing: 'ul', cursor: 'exit' },
    { id: 'pryanya_after_ride', shape: rect(1040, 603, 156, 251), approach: { x: 1300, y: 945 }, facing: 'ul', cursor: 'talk', enabledIf: 'FACTORY_PRYANYA_RODE', hiddenIf: 'MIDNIGHT' },
    { id: 'to_home', shape: rect(0, 700, 90, 330), approach: { x: 110, y: 860 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_station', shape: rect(1230, 615, 200, 190), approach: { x: 1330, y: 845 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_fair', shape: rect(3760, 700, 80, 300), approach: { x: 3720, y: 860 }, facing: 'ur', cursor: 'exit' },
    { id: 'gate', shape: rect(3390, 480, 260, 260), approach: { x: 3500, y: 790 }, facing: 'ur', cursor: 'exit' },
  ],
  points: {
    spawn: { x: 300, y: 900 }, spitz_spawn: { x: 380, y: 940 },
    spawn_from_chapel: { x: 3265, y: 761 }, spitz_from_chapel: { x: 3215, y: 806 },
    spawn_from_entrance: { x: 3720, y: 860 }, spitz_from_entrance: { x: 3758, y: 896 },
    spawn_from_hall: { x: 915, y: 760 }, spitz_from_hall: { x: 845, y: 802 },
    spawn_from_platform: { x: 1330, y: 845 }, spitz_from_platform: { x: 1390, y: 880 },
    spawn_from_tree: { x: 2040, y: 861 }, spitz_from_tree: { x: 1950, y: 840 },
    spawn_from_tower: { x: 2365, y: 891 }, spitz_from_tower: { x: 2435, y: 914 },
    spawn_from_gate: { x: 3500, y: 790 }, spitz_from_gate: { x: 3430, y: 830 },
    spawn_from_sleigh: { x: 900, y: 790 }, spitz_from_sleigh: { x: 840, y: 830 },
  },
  sprites: [
    // Указатель «домой»
    { name: 'home_sign', texture: 'prop_square_sign_home', pos: { x: 329, y: 873 } },
    // Указатель «на фабрику»
    { name: 'factory_sign', texture: 'prop_square_sign_factory', pos: { x: 1002, y: 759 } },
    // Указатель «на вокзал»
    { name: 'station_sign', texture: 'prop_station_sign', pos: { x: 1425, y: 792 } },
    // Указатель «к часовне»
    { name: 'chapel_sign', texture: 'prop_square_sign_chapel', pos: { x: 3140, y: 755 } },
    // Указатель «к воротам»
    { name: 'gate_sign', texture: 'prop_square_sign_gate', pos: { x: 3429, y: 792 } },
    // Указатель «на ярмарку»
    { name: 'fair_sign', texture: 'prop_square_sign_fair', pos: { x: 3695, y: 877 } },
    // Пробка на скамейке
    { name: 'bench_cork', texture: 'prop_champagne_cork', pos: { x: 197, y: 744 }, scale: 0.3, hideIf: 'FAIR_SNOWMAN_NOSE', hideIfItem: 'ITEM_CORK' },
    // Жительница на площади (замороженная до полуночи)
    { name: 'square_guest_woman', texture: 'square_guest_woman', thawedTexture: 'square_guest_woman_happy',
      pos: { x: 1730, y: 818 }, scale: 0.72, frozenUntil: 'MIDNIGHT' },
    // Мальчик на площади (замороженный до полуночи)
    { name: 'square_guest_boy', texture: 'square_guest_boy', thawedTexture: 'square_guest_boy_happy',
      pos: { x: 1952, y: 758 }, depthY: 783, scale: 0.76, frozenUntil: 'MIDNIGHT' },
    // Житель на площади (замороженный до полуночи)
    { name: 'square_guest_man', texture: 'square_guest_man', thawedTexture: 'square_guest_man_happy',
      pos: { x: 2135, y: 831 }, scale: 0.74, frozenUntil: 'MIDNIGHT', flip: true },
    // Как и на крупном плане, глубина соответствует ножкам стремянки на мостовой.
    // Стремянка
    { name: 'stepladder', texture: 'prop_stepladder', pos: { x: 2260, y: 937 }, depthY: 931, scale: 0.3, flip: true },
    // Света (замороженная, на стремянке)
    { name: 'sveta', texture: 'sveta_frozen', pos: { x: 2260, y: 890 }, depthY: 932,
      scale: 0.72, frozenUntil: 'SVETA_THAWED', hideIf: 'SVETA_THAWED', flip: true },
    // Света, оттаявшая (сидит)
    { name: 'sveta_thawed', anim: 'sveta_sit', speaker: 'sveta', texture: 'sveta_body',
      pos: { x: 2233, y: 784 }, depthY: 785, scale: 0.72, showIf: 'SVETA_THAWED', flip: true, ambient: 'ambient.sveta' },
    // Снеговик (подметает)
    { name: 'snowman', anim: 'snowman_sweep', ambient: 'ambient.snowman_sweep', canTurn: true, texture: 'snowman_body', pos: { x: 716, y: 867 }, scale: 1.02, hideIf: 'FAIR_SNOWMAN_NOSE' },
    // Снеговик с пробкой вместо носа
    { name: 'snowman_cork', anim: 'snowman_cork_admire', ambient: 'ambient.snowman_cork_admire', canTurn: true,
      speaker: 'snowman', texture: 'snowman_body', pos: { x: 724, y: 866 }, scale: 1.02, showIf: 'FAIR_SNOWMAN_NOSE', flip: true },
    // Отражение Снеговика в окне
    { name: 'snowman_window_reflection', texture: 'snowman_window_reflection_idle',
      pos: { x: 632, y: 694 }, depthY: 689, scale: 0.52, showIf: 'FAIR_SNOWMAN_NOSE' },
    // Пряня после поездки на санях
    { name: 'pryanya_after_ride', speaker: 'pryanya', anim: 'pryanya_ready', ambient: 'ambient.pryanya_after_ride', texture: 'pryanya_ready_idle', pos: { x: 1120, y: 854 }, scale: 0.88, showIf: 'FACTORY_PRYANYA_RODE', hideIf: 'MIDNIGHT' },
    // Пингвин на лавке
    { name: 'penguin', anim: 'penguin_sort', ambient: 'ambient.penguin_sort', canTurn: true, texture: 'penguin_body', pos: { x: 2872, y: 698 }, scale: 0.94, flip: true },
    // Ворона на фонаре
    { name: 'crow', anim: 'crow_shout', ambient: 'ambient.crow_shout', canTurn: true, texture: 'crow_body', pos: { x: 3010, y: 467 }, scale: 0.93, flip: true },
    // Ворота закрыты
    { name: 'gate_closed', texture: 'prop_town_gate_closed', pos: { x: 3549, y: 725 }, scale: 0.46, hideIf: 'GATES_OPEN' },
    // Ворота открыты
    { name: 'gate_open', texture: 'prop_town_gate_open', pos: { x: 3549, y: 725 }, scale: 0.46, showIf: 'GATES_OPEN' },
    // центр звезды (2017, 76), 40% → низ спрайта (высота 174 px) на 35 px ниже центра; в полуночной панораме звезда уже нарисована
    // Звезда на ёлке
    { name: 'tree_star', texture: 'prop_tree_star_lit', pos: { x: 2017, y: 111 }, scale: 0.4, showIf: 'SQUARE_STAR_LIT', hideIf: 'MIDNIGHT' },
  ],
};
export default { file: 'square', spec };
