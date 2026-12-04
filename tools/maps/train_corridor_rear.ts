import front from './train_corridor.ts';
import { rect, type HotspotDef, type MapSpec } from '../mapSpec.ts';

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
