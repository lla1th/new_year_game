import post from '../../scenes/square/post';
import rink from '../../scenes/square/rink';
import type { LevelScript } from '../script/types';
import { compileScreen } from '../scene/compile';
import squareScreen from '../../scenes/square/square';
import treeScreen from '../../scenes/square/tree';
import gateScreen from '../../scenes/square/gate';
import barScreen from '../../scenes/square/bar';
import sleighScreen from '../../scenes/square/sleigh';
import sorting from '../../scenes/square/sorting';
import press from '../../scenes/square/press';
import pond from '../../scenes/square/pond';

/**
 * Центральная площадь — хаб и место возвращения звезды Свете (`docs/QUESTS.md` §2).
 */
export const SQUARE: LevelScript = {
    levelId: 'SQUARE',
    firstScreen: 'square',
    screens: {
        // Новый формат: src/scenes/square/square.ts
        square: compileScreen(squareScreen).script,
        bar: compileScreen(barScreen).script,
        post: compileScreen(post).script,
        sorting: compileScreen(sorting).script,
        press: compileScreen(press).script,
        pond: compileScreen(pond).script,
        rink: compileScreen(rink).script,
        // Под ёлкой, ворота и переулок с санями: src/scenes/square/{tree,gate,sleigh}.ts
        tree: compileScreen(treeScreen).script,
        gate: compileScreen(gateScreen).script,
        sleigh: compileScreen(sleighScreen).script,
    },
};
