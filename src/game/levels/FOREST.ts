import type { LevelScript } from '../script/types';
import { compileScreen } from '../scene/compile';
import pathScreen from '../../scenes/forest/path';

/** Тёмный лес (`docs/WORLD_MAP.md` §3 (8)): три развилки, описаны в `src/scenes/forest/path.ts`. */
export const FOREST: LevelScript = {
    levelId: 'FOREST',
    firstScreen: 'path',
    screens: { path: compileScreen(pathScreen).script },
};
