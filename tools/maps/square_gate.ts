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
 * closedBlockers — преграды перед проходом, пока не установлен флаг blockersUntil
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
 *   hiddenIf       — зона скрыта, когда этот флаг стоит
 *
 * Поля жителя или предмета (sprites):
 *   name           — имя; по нему сценарий находит спрайт
 *   texture        — ключ картинки из public/data/assets.json
 *   pos            — ПОДОШВЫ: x, y в px всей картинки. Чтобы подвинуть — меняй это
 *   scale          — размер: 1 = 100%, 0.72 = 72%
 *   anim           — префикс кадровой анимации (по умолчанию — name)
 *   ambient        — префикс реплик «мимоходом», которые персонаж говорит сам
 *   speaker        — чьи реплики озвучивает спрайт (по умолчанию — name)
 *   showIf         — показывать, только когда флаг стоит
 *   hideIf         — скрыть, когда флаг стоит
 */

/**
 * Площадь: городские ворота (отдельный экран, ART_BIBLE T23). Фон `bg_square_gate_t23.png`, 1920×1080.
 * Опоры: створки `prop_town_gate_*` при 145% — верхний левый угол (1065, 413) (низ по центру ≈ (1316, 842));
 * Сова на снегу левого столба (936, 456), 90%; Ксюша и шпиц перед воротами Y≈960, 96%; дорога назад — слева.
 */
const spec: MapSpec = {
  levelId: 'SQUARE', background: 'bg_square_gate', pixelArt: false, footsteps: 'snow', music: 'mus_square',
  depthScale: { stops: [[780, 0.7], [960, 0.96], [1060, 1.02]] },
  walkable: [rect(40, 880, 1840, 180), rect(1110, 840, 420, 72),
    [{ x: 420, y: 765 }, { x: 585, y: 765 }, { x: 700, y: 895 }, { x: 400, y: 895 }],
  ],
  blockers: [rect(800, 815, 300, 79), rect(1530, 810, 240, 91)],
  closedBlockers: [rect(1110, 840, 420, 40)],
  blockersUntil: 'GATES_OPEN',
  hotspots: [
    { id: 'gate', shape: rect(1065, 413, 502, 430), approach: { x: 1316, y: 906 }, facing: 'ur', cursor: 'hand', hiddenIf: 'GATES_OPEN' },
    { id: 'to_forest', shape: rect(1140, 432, 352, 411), approach: { x: 1316, y: 871 }, facing: 'ur', cursor: 'exit', enabledIf: 'GATES_OPEN' },
    { id: 'owl', shape: rect(850, 300, 180, 240), approach: { x: 1150, y: 916 }, facing: 'ul', cursor: 'talk', enabledIf: 'DEDUCED' },
    { id: 'to_square', shape: rect(410, 550, 170, 270), approach: { x: 510, y: 825 }, facing: 'ul', cursor: 'exit' },
  ],
  points: { spawn: { x: 490, y: 907 }, spitz_spawn: { x: 440, y: 945 },
    spawn_from_path: { x: 1316, y: 871 }, spitz_from_path: { x: 1255, y: 899 }, },
  sprites: [
    // Ворота закрыты
    { name: 'gate_closed', texture: 'prop_town_gate_closed', pos: { x: 1316, y: 842 }, scale: 1.45, hideIf: 'GATES_OPEN' },
    // Ворота открыты
    { name: 'gate_open', texture: 'prop_town_gate_open', pos: { x: 1316, y: 842 }, scale: 1.45, showIf: 'GATES_OPEN' },
    // Сова появляется у ворот после озарения: спит, после лая шпица — вяжет
    // Сова-бабушка (спит на столбе)
    { name: 'owl', anim: 'owl_sleep', ambient: 'ambient.owl_sleep', texture: 'owl_body', pos: { x: 936, y: 456 }, scale: 0.9, showIf: 'DEDUCED', hideIf: 'GATES_OPEN' },
    // Сова-бабушка, проснувшаяся (вяжет)
    { name: 'owl_awake', anim: 'owl_knit', ambient: 'ambient.owl_knit', speaker: 'owl', texture: 'owl_body', pos: { x: 936, y: 456 }, scale: 0.9, showIf: 'GATES_OPEN' },
  ],
};
export default { file: 'square_gate', spec };
