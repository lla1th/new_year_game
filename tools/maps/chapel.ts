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
 *   flip           — true — отразить по горизонтали (смотрит влево)
 *   anim           — префикс кадровой анимации (по умолчанию — name)
 *   ambient        — префикс реплик «мимоходом», которые персонаж говорит сам
 */

/**
 * Часовня у подножия Часовой башни (`docs/WORLD_MAP.md` §3 (2)). Фон `bg_chapel_t23.png` + `fg_chapel_t23.png`.
 * Опоры (ART_BIBLE T23): Тик и Так — кромка полки Y=557, подошвы Y=600, центры X=1460 и 1576; Маятник — подвес под
 * крюком (816, 626); Улитка — низ подушки (1130, 875), масштаб 86%; дверь слева (143, 805), лестница справа (1783, 804).
 */
const spec: MapSpec = {
  levelId: 'CHAPEL', background: 'bg_chapel', pixelArt: false, footsteps: 'floor', music: 'mus_chapel',
  depthScale: { stops: [[805, 0.81], [950, 0.96], [1060, 1.02]] },
  walkable: [rect(40, 825, 1840, 235), rect(78, 802, 155, 40), rect(1725, 801, 135, 47)],
  blockers: [rect(355, 797, 415, 45), rect(1030, 834, 200, 49)],
  hotspots: [
    { id: 'door', shape: rect(20, 350, 270, 450), approach: { x: 170, y: 870 }, facing: 'ul', cursor: 'exit' },
    { id: 'clock', shape: rect(860, 100, 540, 530), approach: { x: 1130, y: 921 }, facing: 'ur', cursor: 'eye' },
    { id: 'bench', shape: rect(321, 650, 435, 150), approach: { x: 540, y: 900 }, facing: 'ul', cursor: 'eye' },
    { id: 'snail', shape: rect(1020, 700, 220, 190), approach: { x: 960, y: 950 }, facing: 'ur', cursor: 'talk' },
    { id: 'tik', shape: rect(1400, 450, 120, 150), approach: { x: 1480, y: 900 }, facing: 'ur', cursor: 'talk' },
    { id: 'tak', shape: rect(1520, 450, 120, 150), approach: { x: 1620, y: 900 }, facing: 'ur', cursor: 'talk' },
    { id: 'stairs', shape: rect(1672, 180, 228, 630), approach: { x: 1783, y: 860 }, facing: 'ur', cursor: 'exit' },
    { id: 'pendulum', shape: rect(740, 620, 150, 260), approach: { x: 950, y: 940 }, facing: 'ul', cursor: 'talk' },
  ],
  points: {
    spawn: { x: 300, y: 920 }, spitz_spawn: { x: 380, y: 960 },
    spawn_from_square: { x: 175, y: 880 }, spitz_from_square: { x: 240, y: 920 },
    spawn_from_tower: { x: 1740, y: 860 }, spitz_from_tower: { x: 1660, y: 900 },   // вернулись по винтовой лестнице
  },
  sprites: [
    // Мудрая улитка
    { name: 'snail', ambient: 'ambient.snail', texture: 'snail_body', pos: { x: 1130, y: 875 }, flip: true, scale: 0.86 },
    // Тик
    { name: 'tik', anim: 'tik_shelf', ambient: 'ambient.tik_shelf', texture: 'tik', pos: { x: 1460, y: 600 } },
    // Так
    { name: 'tak', anim: 'tak_shelf', ambient: 'ambient.tak_shelf', texture: 'tak', pos: { x: 1576, y: 600 } },
    // подвес маятника — (192, 135) в ячейке 384×384, подошвы ячейки на 243 px ниже: y = 626 + 243
    // Маятник
    { name: 'pendulum', anim: 'pendulum_swing', ambient: 'ambient.pendulum_swing', texture: 'pendulum', pos: { x: 816, y: 869 } },
  ],
};
export default { file: 'chapel', spec };
