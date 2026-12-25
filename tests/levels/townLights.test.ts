import { test, expect } from 'vitest';
import { harness } from './harness';
import { SQUARE } from '../../src/game/levels/SQUARE';
import { frostAt } from '../../src/game/scenes/townLights';

test('почта и каток зажигают свои фасады независимо, оба выхода ведут обратно', async () => {
    const h = harness(SQUARE);
    await h.enter();
    const frost = (x: number) => frostAt('bg_square', x, f => h.state.hasFlag(f));
    expect([frost(4825), frost(6010)]).toEqual([1, 1]);
    await h.click('to_rink');
    expect(h.screen).toBe('rink');
    await h.click('rink_bell');
    expect(frost(6010)).toBe(1);
    await h.click('skates');
    await h.click('rink_bell');
    await h.click('to_square');
    expect(h.screen).toBe('square');
    expect([frost(4825), frost(6010)]).toEqual([1, 0]);
    await h.click('to_post');
    expect(h.screen).toBe('post');
    await h.click('mailbox');
    expect(frost(4825)).toBe(1);
    await h.click('postcard');
    await h.click('mailbox');
    await h.click('to_square');
    expect(h.screen).toBe('square');
    expect([frost(4825), frost(6010)]).toEqual([0, 0]);
});

test('сначала освещается вход, после расследования весь перрон и дорога на площади', () => {
    const flags = new Set<string>();
    const has = (f: string) => flags.has(f);
    const lights = () => [frostAt('bg_station', 190, has), frostAt('bg_station', 2000, has), frostAt('bg_square', 1282, has)];
    expect(lights()).toEqual([1, 1, 1]);
    flags.add('STATION_TURNSTILE_OPEN');
    expect(lights()).toEqual([0, 1, 1]);
    flags.add('EXPRESS_SOLVED');
    expect(lights()).toEqual([0, 0, 0]);
    flags.add('MIDNIGHT');
    expect(frostAt('bg_square', 6000, has)).toBe(0);
});
