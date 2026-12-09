import type { LevelScript } from '../script/types';
import { compileScreen } from '../scene/compile';
import hallScreen from '../../scenes/factory/hall';
import storageScreen from '../../scenes/factory/storage';

/** Пряничная фабрика — акт 3 (`docs/QUESTS.md` 3.2–3.8): Пряня и Кондитер, вентиль, склад, P-SACKS, билет на вокзал. Экраны: `src/scenes/factory/*.ts`. */
export const FACTORY: LevelScript = {
    levelId: 'FACTORY',
    firstScreen: 'hall',
    screens: {
        hall: compileScreen(hallScreen).script,
        storage: compileScreen(storageScreen).script,
    },
};
