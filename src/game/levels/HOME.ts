import type { LevelScript } from '../script/types';
import { compileScreen } from '../scene/compile';
import apartment from '../../scenes/home/apartment';
import party from '../../scenes/home/party';
import street from '../../scenes/home/street';

/**
 * Пролог: квартира Ксюши и улица у дома (`docs/QUESTS.md` §2, пролог). Улица в первый раз — катсцена
 * и сразу Часовня; после открытия шкафчика — обычный проход между домом и площадью.
 * Экраны описаны в новом формате: `src/scenes/home/*.ts`.
 */
export const HOME: LevelScript = {
    levelId: 'HOME',
    firstScreen: 'apartment',
    screens: {
        apartment: compileScreen(apartment).script,
        party: { ...compileScreen(party).script, illustration: true },
        street: compileScreen(street).script,
    },
};
