import { rect, type HotspotDef, type MapSpec, type SpriteSpec } from './mapSpec.ts';

export function expressCabin(name: string, evidence: HotspotDef, extra: HotspotDef[] = [], sprites: SpriteSpec[] = []): { file: string; spec: MapSpec } {
    const file = `train_${name}`;
    return { file, spec: {
        levelId: 'STATION', background: file, pixelArt: false, footsteps: 'floor', music: 'mus_mystery',
        depthScale: { stops: [[850, 0.96], [930, 1.14], [1050, 1.27]] },
        walkable: [rect(70, 873, 1770, 177), rect(60, 824, 200, 80)],
        hotspots: [evidence, ...extra, {
            id: 'to_corridor', shape: rect(43, 210, 254, 631), approach: { x: 125, y: 860 }, facing: 'ul', cursor: 'exit',
        }],
        points: { spawn: { x: 345, y: 935 }, spitz_spawn: { x: 245, y: 966 } },
        sprites,
    } };
}
