import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { smokeForSnailLine } from '../../src/game/systems/snailSmoke';

const assets = JSON.parse(readFileSync(new URL('../../public/data/assets.json', import.meta.url), 'utf8')) as {
    entries: { key: string; path: string; levels: string[] }[];
};

test('реплики Улитки показывают фигуры дыма по смыслу подсказки', () => {
    const cues = {
        'chapel.brief.1': 'cat',
        'chapel.brief.9': 'key',
        'chapel_cage_intro.1': 'cage',
        'chapel.snail.riddle.4': 'tree',
    };
    for (const [line, shape] of Object.entries(cues)) {
        const key = smokeForSnailLine(line);
        expect(key).toBe(`anim_smoke_${shape}`);
        const asset = assets.entries.find(entry => entry.key === key)!;
        expect(asset.levels.some(level => level === 'CHAPEL' || level === 'common')).toBe(true);
        expect(existsSync(new URL(`../../public/assets/${asset.path}`, import.meta.url))).toBe(true);
    }
    expect(smokeForSnailLine('chapel.brief.2')).toBeUndefined();
});
