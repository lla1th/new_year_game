import type { LevelScript } from '../script/types';
import { compileScreen } from '../scene/compile';
import hallScreen from '../../scenes/factory/hall';
import storageScreen from '../../scenes/factory/storage';
import yardScreen from '../../scenes/factory/yard';

/** Пряничная фабрика — акт 3 (`docs/QUESTS.md` 3.2–3.8): Пряня и Кондитер, вентиль, склад, P-SACKS, билет на вокзал. Экраны: `src/scenes/factory/*.ts`. */
export const FACTORY: LevelScript = {
    levelId: 'FACTORY',
    firstScreen: 'yard',
    screens: {
        yard: compileScreen(yardScreen).script,
        hall: compileScreen(hallScreen).script,
        storage: compileScreen(storageScreen).script,
    },
};
