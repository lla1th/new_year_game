import type { LevelScript } from '../script/types';
import { compileScreen } from '../scene/compile';
import platformScreen from '../../scenes/station/platform';
import corridorScreen from '../../scenes/station/corridor';
import corridorRearScreen from '../../scenes/station/corridor_rear';
import samovarovaScreen from '../../scenes/station/samovarova';
import fifaScreen from '../../scenes/station/fifa';
import peacockScreen from '../../scenes/station/peacock';
import plombirScreen from '../../scenes/station/plombir';
import ledenchikScreen from '../../scenes/station/ledenchik';
import gromovScreen from '../../scenes/station/gromov';
import compartmentScreen from '../../scenes/station/compartment';
import diningScreen from '../../scenes/station/dining';

/** Вокзал и Новогодний экспресс — акт 4 (`docs/QUESTS.md` 4.1–4.6): урна, турникет, осмотр, допросы, вердикт, подарки. Экраны: `src/scenes/station/*.ts`. */
export const STATION: LevelScript = {
    levelId: 'STATION',
    firstScreen: 'platform',
    screens: {
        platform: compileScreen(platformScreen).script,
        corridor: compileScreen(corridorScreen).script,
        corridor_rear: compileScreen(corridorRearScreen).script,
        samovarova: compileScreen(samovarovaScreen).script,
        fifa: compileScreen(fifaScreen).script,
        peacock: compileScreen(peacockScreen).script,
        plombir: compileScreen(plombirScreen).script,
        ledenchik: compileScreen(ledenchikScreen).script,
        gromov: compileScreen(gromovScreen).script,
        compartment: compileScreen(compartmentScreen).script,
        dining: compileScreen(diningScreen).script,
    },
};
