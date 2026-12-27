import { expect, test } from 'vitest';
import { newlyLitDistricts } from '../../src/game/scenes/squareMotion';
import type { FlagId } from '../../src/game/data/types';

test.each([
    ['FAIR_LIT', 'SQUARE_SEEN_FAIR'],
    ['FACTORY_VALVE_ON', 'SQUARE_SEEN_FACTORY'],
] as const)('при первом возвращении после %s район оттаивает один раз', (lit, seen) => {
    const flags = new Set<FlagId>();
    const fresh = () => newlyLitDistricts(f => flags.has(f));
    expect(fresh()).toEqual([]);
    flags.add(lit);
    expect(fresh()).toEqual([[lit, seen]]);
    flags.add(seen);
    expect(fresh()).toEqual([]);
    flags.delete(seen);
    flags.add('MIDNIGHT');
    expect(fresh()).toEqual([]);
});
