import { expect, test } from 'vitest';
import { wantsHomeScreenHint } from '../../src/ui/homeScreenHint';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1';

test('подсказка «На экран Домой» — только на iPhone, в браузере и один раз', () => {
    expect(wantsHomeScreenHint(IPHONE, false, false)).toBe(true);
    expect(wantsHomeScreenHint(IPHONE, true, false)).toBe(false);
    expect(wantsHomeScreenHint(IPHONE, false, true)).toBe(false);
    expect(wantsHomeScreenHint('Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile Safari/537.36', false, false)).toBe(false);
});
