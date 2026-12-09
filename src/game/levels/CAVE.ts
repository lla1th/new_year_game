import type { LevelScript } from '../script/types';
import { compileScreen } from '../scene/compile';
import caveScreen from '../../scenes/cave/cave';

/** Пещера — убежище Василисы (`docs/WORLD_MAP.md` §3 (9)); экран описан в `src/scenes/cave/cave.ts`. */
export const CAVE: LevelScript = {
    levelId: 'CAVE',
    firstScreen: 'cave',
    screens: { cave: compileScreen(caveScreen).script },
};
