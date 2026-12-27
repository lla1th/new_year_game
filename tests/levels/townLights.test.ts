import { test, expect } from 'vitest';
import { frostAt, locationThawed } from '../../src/game/scenes/townLights';

test.each([
    ['MIDNIGHT', ['bg_street_home', 'bg_chapel', 'bg_tower_mechanism']],
    ['FACTORY_VALVE_ON', ['bg_factory_yard', 'bg_factory_hall', 'bg_factory_storage', 'bg_square_sleigh']],
    ['GATES_OPEN', ['bg_square_gate']],
    ['CAVE_DONE', ['bg_forest', 'bg_cave']],
] as const)('иней и застывший снег исчезают вместе по событию %s', (event, screens) => {
    for (const key of screens) {
        expect(frostAt(key, 500, f => f === 'FAIR_LIT')).toBe(1);
        expect(locationThawed(key, () => false)).toBe(false);
        expect(frostAt(key, 500, f => f === event)).toBe(0);
        expect(locationThawed(key, f => f === event)).toBe(true);
        expect(frostAt(key, 500, f => f === 'MIDNIGHT')).toBe(0);
    }
});

test('в квартире, баре и внутри экспресса свет горит с самого начала', () => {
    for (const key of ['bg_apartment', 'bg_apartment_party', 'bg_bar', 'bg_train_corridor', 'bg_train_corridor_rear',
        'bg_train_dining', 'close_compartment', 'train_fifa', 'train_ledenchik', 'train_peacock', 'train_plombir', 'train_samovarova']) {
        expect(frostAt(key, 500, () => false)).toBe(0);
        expect(locationThawed(key, () => false)).toBe(true);
    }
});

test('ярмарка сохраняет рисованный иней', () => {
    for (const key of ['bg_fair_backyard', 'bg_fair_entrance']) {
        expect(frostAt(key, 500, () => false)).toBe(0);
        expect(locationThawed(key, () => false)).toBe(false);
        expect(locationThawed(key, f => f === 'FAIR_LIT')).toBe(true);
    }
});

test('сначала освещается вход, после расследования весь перрон и дорога на площади', () => {
    const flags = new Set<string>();
    const has = (f: string) => flags.has(f);
    const lights = () => [frostAt('bg_station', 190, has), frostAt('bg_station', 2000, has), frostAt('bg_square', 1762, has)];
    expect(lights()).toEqual([1, 1, 1]);
    flags.add('STATION_TURNSTILE_OPEN');
    expect(lights()).toEqual([0, 1, 1]);
    flags.add('EXPRESS_SOLVED');
    expect(lights()).toEqual([0, 0, 0]);
    flags.add('MIDNIGHT');
    expect(frostAt('bg_square', 3820, has)).toBe(0);
});
