import type { LevelScript } from '../script/types';
import { compileScreen } from '../scene/compile';
import chapelScreen from '../../scenes/chapel/chapel';
import towerScreen from '../../scenes/chapel/tower';

/** Часовня Мудрой улитки (`docs/QUESTS.md` §2, акты 1 и 5). Экраны: `src/scenes/chapel/*.ts`. */
export const CHAPEL: LevelScript = {
    levelId: 'CHAPEL',
    firstScreen: 'chapel',
    screens: {
        chapel: compileScreen(chapelScreen).script,
        tower: compileScreen(towerScreen).script,
    },
};
