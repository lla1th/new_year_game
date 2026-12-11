import { compileScreen } from '../../src/game/scene/compile';
import backyard from '../../src/scenes/fair/backyard';
import type { MapSpec } from '../mapSpec';

// Экспортируем ту же геометрию панорамы, которую использует игра.
const { map } = compileScreen(backyard);
const spec: MapSpec = {
  ...map, width: backyard.width, depthScale: backyard.depthScale && { stops: backyard.depthScale.stops },
};
export default { file: 'fair_backyard', spec };
