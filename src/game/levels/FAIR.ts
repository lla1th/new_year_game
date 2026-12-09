import type { LevelScript } from '../script/types';
import { compileScreen } from '../scene/compile';
import entranceScreen from '../../scenes/fair/entrance';
import backyardScreen from '../../scenes/fair/backyard';

/** Ярмарка — акт 2 (`docs/QUESTS.md` §2): три лампочки, P-GEN, разморозка Ники. Экраны: `src/scenes/fair/*.ts`. */
export const FAIR: LevelScript = {
    levelId: 'FAIR',
    firstScreen: 'entrance',
    screens: {
        entrance: compileScreen(entranceScreen).script,
        backyard: compileScreen(backyardScreen).script,
    },
};
