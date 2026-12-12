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
 * walkable       — где можно ходить: прямоугольники rect(x, y, ширина, высота) или многоугольники из точек
 * hotspots       — кликабельные зоны (поля — ниже)
 * points         — именованные точки: spawn / spitz_spawn — где появляются Ксюша и шпиц; spawn_from_<экран> / spitz_from_<экран> — если пришли с этого экрана; остальные — точки маршрутов
 */

/** Финальный кадр праздника дома после вызова Курьера. Персонажи уже расставлены на иллюстрации. */
const spec: MapSpec = {
  levelId: 'HOME', background: 'bg_apartment_party', pixelArt: false, footsteps: 'floor', music: 'mus_finale',
  walkable: [rect(40, 900, 1840, 160)],
  hotspots: [],
  points: { spawn: { x: 760, y: 992 } },
};
export default { file: 'home_party', spec };
