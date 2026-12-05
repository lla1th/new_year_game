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
    id, shape: rect(x - 100, 260, 200, 500), approach: { x, y: 900 }, facing: 'ul', cursor: 'exit',
});

const spec: MapSpec = {
    ...front.spec,
    background: 'bg_train_corridor_rear',
    hotspots: [
        door('door_peacock', 528), door('door_plombir', 925), door('door_ledenchik', 1346),
        { id: 'station_time', shape: rect(234, 386, 131, 109), approach: { x: 302, y: 898 }, facing: 'ul', cursor: 'eye' },
        { ...front.spec.hotspots.find(h => h.id === 'to_platform')!, id: 'to_corridor' },
        front.spec.hotspots.find(h => h.id === 'to_dining')!,
    ],
    points: {
        spawn: { x: 260, y: 930 }, spitz_spawn: { x: 185, y: 950 },
        spawn_from_peacock: { x: 528, y: 900 }, spitz_from_peacock: { x: 468, y: 945 },
        spawn_from_plombir: { x: 925, y: 900 }, spitz_from_plombir: { x: 865, y: 945 },
        spawn_from_ledenchik: { x: 1346, y: 900 }, spitz_from_ledenchik: { x: 1286, y: 945 },
        ...Object.fromEntries(Object.entries(front.spec.points).filter(([id]) => id.endsWith('_from_dining'))),
    },
};
export default { file: 'train_corridor_rear', spec };
