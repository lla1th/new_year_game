import { expect, test } from 'vitest';
import fairBackyard from '../../public/assets/maps/fair_backyard.json';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';
import { hitTestHotspots } from '../../src/game/systems/hotspots';
import { buildTiledMap } from '../../tools/mapSpec';
import fairBackyardSource from '../../tools/maps/fair_backyard';

test('крюк висит вертикально справа от сундука, и его можно взять за рукоять', () => {
  expect(buildTiledMap(fairBackyardSource.spec)).toEqual(fairBackyard);
  const { sprites, hotspots } = parseTiledMap(fairBackyard);
  expect(sprites.find(s => s.name === 'wall_hook')).toMatchObject({ rotation: -41 });
  expect(hitTestHotspots(hotspots, { x: 1580, y: 565 }, () => false)?.id).toBe('hook');
  expect(hitTestHotspots(hotspots, { x: 1500, y: 600 }, () => false)?.id).toBe('chest');
});
