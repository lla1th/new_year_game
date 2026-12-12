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
 * Центральная площадь — хаб (`docs/WORLD_MAP.md` §3 (3)). Панорама 4320×1080: `bg_square_t23.png`,
 * после полуночи — `bg_square_midnight_t23.png`, передний план `fg_square_t23.png`.
 * Ёлка (со Светой), ворота и сани открываются отдельными экранами: `square_tree`, `square_gate`, `square_sleigh`.
 * Возвращение с них — в точку `spawn_from_<экран>` (ту, откуда Ксюша ушла).
 * Опоры: Снеговик (716, 867), Пингвин на лавке (2785, 691), Ворона на фонаре (2945, 505),
 * створки ворот (3682, 673), звезда (2017, 76). Все координаты — на всей панораме.
 */
const spec: MapSpec = {
  levelId: 'SQUARE', background: 'bg_square', pixelArt: false, width: 4320, footsteps: 'snow', music: 'mus_square',
  backgroundIf: { flag: 'MIDNIGHT', key: 'bg_square_midnight' },
  depthScale: { stops: [[600, 0.44], [690, 0.64], [850, 0.93], [1060, 1.03]] },
  walkable: [
    // У правой лавки мостовая доходит до нижнего ряда клеток, перед её ножкой.
    [{ x: 40, y: 760 }, { x: 4280, y: 760 }, { x: 4280, y: 1072 }, { x: 3952, y: 1072 },
      { x: 3952, y: 1060 }, { x: 40, y: 1060 }],
    [{ x: 30, y: 680 }, { x: 95, y: 680 }, { x: 132, y: 780 }, { x: 30, y: 780 }],
    // переулок к фабрике (вглубь у витрины слева)
    [{ x: 780, y: 600 }, { x: 940, y: 600 }, { x: 1100, y: 776 }, { x: 640, y: 776 }],
    [{ x: 1240, y: 660 }, { x: 1350, y: 660 }, { x: 1460, y: 780 }, { x: 1200, y: 780 }],
    [{ x: 3180, y: 680 }, { x: 3280, y: 680 }, { x: 3380, y: 785 }, { x: 3080, y: 785 }],
    [{ x: 3620, y: 675 }, { x: 3725, y: 675 }, { x: 3820, y: 780 }, { x: 3560, y: 780 }],
    [{ x: 3920, y: 650 }, { x: 4040, y: 650 }, { x: 4110, y: 785 }, { x: 3850, y: 785 }],
  ],
  // Основания реквизита и опоры стоящих жителей на мостовой.
  blockers: [rect(1850, 745, 360, 42), rect(153, 750, 173, 53), rect(2940, 725, 115, 42),
    rect(2220, 920, 80, 26),
    rect(48, 952, 90, 51), rect(4058, 976, 262, 83)],
  hotspots: [
    { id: 'tree', shape: rect(1750, 100, 510, 675), approach: { x: 2040, y: 861 }, facing: 'ur', cursor: 'eye' },
    { id: 'snowman', shape: rect(620, 640, 220, 240), approach: { x: 535, y: 950 }, facing: 'ur', cursor: 'talk' },
    { id: 'penguin', shape: rect(2695, 515, 175, 190), approach: { x: 2680, y: 801 }, facing: 'ur', cursor: 'talk' },
    { id: 'crow', shape: rect(2895, 410, 100, 125), approach: { x: 3010, y: 790 }, facing: 'ul', cursor: 'talk' },
    { id: 'bench', shape: rect(149, 665, 194, 147), approach: { x: 238, y: 880 }, facing: 'ur', cursor: 'hand' },
    { id: 'to_chapel', shape: rect(3145, 505, 175, 198), approach: { x: 3235, y: 740 }, facing: 'ur', cursor: 'exit' },
    { id: 'to_factory', shape: rect(790, 560, 160, 120), approach: { x: 900, y: 700 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_home', shape: rect(0, 565, 105, 388), approach: { x: 109, y: 865 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_station', shape: rect(1200, 495, 165, 230), approach: { x: 1300, y: 735 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_fair', shape: rect(3860, 490, 260, 245), approach: { x: 3975, y: 760 }, facing: 'ur', cursor: 'exit' },
    { id: 'gate', shape: rect(3555, 440, 255, 235), approach: { x: 3680, y: 755 }, facing: 'ur', cursor: 'exit' },
  ],
  points: {
    spawn: { x: 300, y: 900 }, spitz_spawn: { x: 380, y: 940 },
    spawn_from_street: { x: 110, y: 895 }, spitz_from_street: { x: 184, y: 916 },
    spawn_from_chapel: { x: 3235, y: 740 }, spitz_from_chapel: { x: 3190, y: 779 },
    spawn_from_entrance: { x: 3975, y: 760 }, spitz_from_entrance: { x: 4030, y: 815 },
    spawn_from_hall: { x: 915, y: 760 }, spitz_from_hall: { x: 845, y: 802 },
    spawn_from_platform: { x: 1300, y: 735 }, spitz_from_platform: { x: 1360, y: 795 },
    spawn_from_tree: { x: 2040, y: 861 }, spitz_from_tree: { x: 1950, y: 840 },
    spawn_from_tower: { x: 2365, y: 891 }, spitz_from_tower: { x: 2435, y: 914 },
    spawn_from_gate: { x: 3680, y: 755 }, spitz_from_gate: { x: 3610, y: 805 },
    spawn_from_sleigh: { x: 900, y: 790 }, spitz_from_sleigh: { x: 840, y: 830 },
  },
  sprites: [
    // Указатель «домой»
    { name: 'home_sign', texture: 'prop_square_sign_home', pos: { x: 111, y: 847 } },
    // Указатель «на фабрику»
    { name: 'factory_sign', texture: 'prop_square_sign_factory', pos: { x: 1002, y: 759 } },
    // Указатель «на вокзал»
    { name: 'station_sign', texture: 'prop_station_sign', pos: { x: 1375, y: 750 } },
    // Указатель «к часовне»
    { name: 'chapel_sign', texture: 'prop_square_sign_chapel', pos: { x: 3100, y: 735 } },
    // Указатель «к воротам»
    { name: 'gate_sign', texture: 'prop_square_sign_gate', pos: { x: 3570, y: 755 } },
    // Указатель «на ярмарку»
    { name: 'fair_sign', texture: 'prop_square_sign_fair', pos: { x: 3880, y: 765 } },
    // Пробка на скамейке
    { name: 'bench_cork', texture: 'prop_champagne_cork', pos: { x: 233, y: 746 }, scale: 0.3, hideIf: 'FAIR_SNOWMAN_NOSE', hideIfItem: 'ITEM_CORK' },
    // Стремянка под ёлкой
    { name: 'stepladder', texture: 'prop_stepladder', pos: { x: 2260, y: 937 }, depthY: 931, scale: 0.3, flip: true },
    // Снеговик (подметает)
    { name: 'snowman', anim: 'snowman_sweep', ambient: 'ambient.snowman_sweep', canTurn: true, texture: 'snowman_body', pos: { x: 716, y: 867 }, scale: 1.02, hideIf: 'FAIR_SNOWMAN_NOSE' },
    // Снеговик с пробкой вместо носа
    { name: 'snowman_cork', anim: 'snowman_cork_admire', ambient: 'ambient.snowman_cork_admire', canTurn: true,
      speaker: 'snowman', texture: 'snowman_body', pos: { x: 724, y: 866 }, scale: 1.02, showIf: 'FAIR_SNOWMAN_NOSE', flip: true },
    // Отражение Снеговика в окне
    { name: 'snowman_window_reflection', texture: 'snowman_window_reflection_idle',
      pos: { x: 632, y: 694 }, depthY: 689, scale: 0.52, showIf: 'FAIR_SNOWMAN_NOSE' },
    // Пряня после поездки на санях
    // Пингвин на лавке
    { name: 'penguin', anim: 'penguin_sort', ambient: 'ambient.penguin_sort', canTurn: true, texture: 'penguin_body', pos: { x: 2785, y: 691 }, scale: 0.94, flip: true },
    // Ворона на фонаре
    { name: 'crow', anim: 'crow_shout', ambient: 'ambient.crow_shout', canTurn: true, texture: 'crow_body', pos: { x: 2945, y: 505 }, scale: 0.93, flip: true },
    // Ворота закрыты
    { name: 'gate_closed', texture: 'prop_town_gate_closed', pos: { x: 3682, y: 673 }, scale: 0.72, hideIf: 'GATES_OPEN' },
    // Ворота открыты
    { name: 'gate_open', texture: 'prop_town_gate_open', pos: { x: 3682, y: 673 }, scale: 0.72, showIf: 'GATES_OPEN' },
    // центр звезды (2017, 76), 40% → низ спрайта (высота 174 px) на 35 px ниже центра; в полуночной панораме звезда уже нарисована
    // Звезда на ёлке
    { name: 'tree_star', texture: 'prop_tree_star_lit', pos: { x: 2017, y: 111 }, scale: 0.4, showIf: 'SQUARE_STAR_LIT', hideIf: 'MIDNIGHT' },
  ],
};
export default { file: 'square', spec };
