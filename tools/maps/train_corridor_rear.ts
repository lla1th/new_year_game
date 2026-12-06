import front from './train_corridor.ts';
import { rect, type HotspotDef, type MapSpec } from '../mapSpec.ts';

/*
 * СПРАВКА ПО АТРИБУТАМ ЭТОЙ КАРТЫ (после правок: npm run maps:build).
 * Координаты — в пикселях всей картинки, начало слева сверху.
 *
 * background     — ключ фона из public/data/assets.json (bg_*). Передний план берётся сам: bg_x → fg_x
 * hotspots       — кликабельные зоны (поля — ниже)
 * points         — именованные точки: spawn / spitz_spawn — где появляются Ксюша и шпиц; spawn_from_<экран> / spitz_from_<экран> — если пришли с этого экрана; остальные — точки маршрутов
 *
 * Поля кликабельной зоны (hotspots):
 *   id             — имя зоны; по нему src/game/levels/<УРОВЕНЬ>.ts находит, что делать по клику
 *   shape          — область клика: rect(x, y, ширина, высота) или список точек многоугольника
 *   approach       — куда подойдёт Ксюша перед действием (точка внутри walkable)
 *   facing         — куда она смотрит: ul / ur / dl / dr (вверх-влево, вверх-вправо, вниз-влево, вниз-вправо)
 *   cursor         — значок при наведении: eye (осмотреть), talk (говорить), hand (взять), exit (переход)
 */

const door = (id: string, x: number): HotspotDef => ({
    id, shape: rect(x - 95, 320, 190, 460), approach: { x, y: 900 }, facing: 'ul', cursor: 'exit',
});

const spec: MapSpec = {
    ...front.spec,
    background: 'bg_train_corridor_rear',
    blockers: [...(front.spec.blockers ?? []), rect(1690, 750, 210, 82)],
    hotspots: [
        door('door_peacock', 530), door('door_plombir', 938), door('door_ledenchik', 1346),
        { id: 'station_time', shape: rect(242, 427, 108, 72), approach: { x: 302, y: 898 }, facing: 'ul', cursor: 'eye' },
        { id: 'to_dining', shape: rect(12, 234, 221, 544), approach: { x: 190, y: 880 }, facing: 'ul', cursor: 'exit' },
    ],
    points: {
        spawn: { x: 260, y: 930 }, spitz_spawn: { x: 185, y: 950 },
        spawn_from_peacock: { x: 530, y: 900 }, spitz_from_peacock: { x: 470, y: 945 },
        spawn_from_plombir: { x: 938, y: 900 }, spitz_from_plombir: { x: 878, y: 945 },
        spawn_from_ledenchik: { x: 1346, y: 900 }, spitz_from_ledenchik: { x: 1286, y: 945 },
        spawn_from_dining: { x: 190, y: 880 }, spitz_from_dining: { x: 242, y: 935 },
    },
};
export default { file: 'train_corridor_rear', spec };
