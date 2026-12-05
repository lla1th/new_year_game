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
 * sprites        — жители и предметы на экране (поля — ниже)
 *
 * Поля кликабельной зоны (hotspots):
 *   id             — имя зоны; по нему src/game/levels/<УРОВЕНЬ>.ts находит, что делать по клику
 *   shape          — область клика: rect(x, y, ширина, высота) или список точек многоугольника
 *   approach       — куда подойдёт Ксюша перед действием (точка внутри walkable)
 *   facing         — куда она смотрит: ul / ur / dl / dr (вверх-влево, вверх-вправо, вниз-влево, вниз-вправо)
 *   cursor         — значок при наведении: eye (осмотреть), talk (говорить), hand (взять), exit (переход)
 *
 * Поля жителя или предмета (sprites):
 *   name           — имя; по нему сценарий находит спрайт
 *   texture        — ключ картинки из public/data/assets.json
 *   pos            — ПОДОШВЫ: x, y в px всей картинки. Чтобы подвинуть — меняй это
 *   scale          — размер: 1 = 100%, 0.72 = 72%
 *   showIf         — показывать, только когда флаг стоит
 *   hideIf         — скрыть, когда флаг стоит
 *   hideIfItem     — скрыть, когда этот предмет уже в инвентаре
 */

/**
 * Ярмарка: задворки (`docs/WORLD_MAP.md` §3 (4b)). Фон `bg_fair_backyard_t23.png` + `fg_fair_backyard_t23.png`.
 * Опоры (ART_BIBLE T23): генератор — низ (438, 704) при 79%; рубильник — центр пластины (618, 535) при 49%;
 * сундук (1020, 658), средний крючок (1020, 505); Ксюша идёт по Y≈895.
 */
const spec: MapSpec = {
  levelId: 'FAIR', background: 'bg_fair_backyard', pixelArt: false, footsteps: 'snow', music: 'mus_town',
  depthScale: { stops: [[800, 0.8], [950, 0.96], [1060, 1.02]] },
  walkable: [rect(145, 840, 1695, 220), rect(260, 780, 465, 80), rect(735, 780, 555, 80)],
  blockers: [[{ x: 130, y: 800 }, { x: 240, y: 800 }, { x: 250, y: 925 }, { x: 145, y: 970 }]],
  hotspots: [
    { id: 'shed', shape: [
      { x: 170, y: 720 }, { x: 218, y: 649 }, { x: 286, y: 579 }, { x: 340, y: 531 }, { x: 535, y: 530 },
      { x: 559, y: 569 }, { x: 638, y: 600 }, { x: 700, y: 694 }, { x: 720, y: 776 }, { x: 160, y: 776 },
    ], approach: { x: 420, y: 880 }, facing: 'ul', cursor: 'hand', hiddenIf: 'FAIR_SHED_DUG' },
    { id: 'generator', shape: rect(300, 540, 280, 190), approach: { x: 460, y: 890 }, facing: 'ul', cursor: 'gear', enabledIf: 'FAIR_SHED_DUG' },
    { id: 'lever', shape: rect(570, 470, 100, 130), approach: { x: 660, y: 890 }, facing: 'ul', cursor: 'eye', enabledIf: 'FAIR_SHED_DUG' },
    { id: 'chest', shape: rect(890, 540, 260, 190), approach: { x: 1020, y: 890 }, facing: 'ur', cursor: 'hand' },
    { id: 'hook', shape: rect(970, 430, 100, 100), approach: { x: 1020, y: 890 }, facing: 'ur', cursor: 'hand' },
    { id: 'stage', shape: rect(1310, 260, 520, 480), approach: { x: 1560, y: 890 }, facing: 'ur', cursor: 'eye' },
    { id: 'to_entrance', shape: rect(1760, 700, 160, 320), approach: { x: 1700, y: 900 }, facing: 'ur', cursor: 'exit' },
  ],
  points: { spawn: { x: 1600, y: 920 }, spitz_spawn: { x: 1660, y: 960 } },
  sprites: [
    // Сугроб закрывает вход в сарай, пока его не раскопают лопатой (FAIR_SHED_DUG).
    // depthY меньше, чем у лампочки (755), чтобы лампочка торчала поверх сугроба.
    { name: 'shed_snowdrift', texture: 'prop_shed_snowdrift', pos: { x: 440, y: 780 }, depthY: 750, hideIf: 'FAIR_SHED_DUG' },
    // Лампочка в сугробе
    { name: 'drift_bulb', texture: 'ITEM_BULB', pos: { x: 445, y: 755 }, scale: 0.45, hideIf: 'FAIR_DRIFT_BULB' },
    // Крюк на стене
    { name: 'wall_hook', texture: 'ITEM_HOOK', pos: { x: 1020, y: 530 }, scale: 0.78, hideIf: 'FAIR_HOOK_TAKEN', hideIfItem: 'ITEM_HOOK' },
    // Генератор
    { name: 'generator', texture: 'anim_generator', pos: { x: 438, y: 704 }, scale: 0.79, showIf: 'FAIR_SHED_DUG' },
    // пластина (618, 535) — центр; спрайт рубильника 80×134 при 49% стоит низом на 33 px ниже центра
    // Рубильник (опущен)
    { name: 'lever', texture: 'prop_lever_down', pos: { x: 618, y: 568 }, scale: 0.49, showIf: 'FAIR_SHED_DUG', hideIf: 'FAIR_LIT' },
    // Лопата в сугробе
    { name: 'shovel_in_drift', texture: 'prop_shovel_in_drift', pos: { x: 300, y: 900 }, showIf: 'FAIR_SHED_DUG' },
    // Рубильник (поднят)
    { name: 'lever_up', texture: 'prop_lever_up', pos: { x: 618, y: 568 }, scale: 0.49, showIf: 'FAIR_LIT' },
  ],
};
export default { file: 'fair_backyard', spec };
