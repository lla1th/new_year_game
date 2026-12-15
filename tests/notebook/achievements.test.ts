import { readFileSync } from 'node:fs';
import { beforeEach, expect, test } from 'vitest';
import { ACHIEVEMENTS, COMIC_PANELS, earnedIds } from '../../src/game/achievements/achievements';
import { album, comicsOpen, lockAll, markSeen, secretHidden, unlockEarned, unlockIds } from '../../src/game/achievements/album';
import { SHADOW_FLAGS } from '../../src/game/systems/shadowSightings';
import { GameStateModel } from '../../src/state/GameStateModel';
import { loadAchievements } from '../../src/state/SaveService';

function memoryStorage (): Storage {
    const data = new Map<string, string>();
    return {
        get length () { return data.size; }, key: () => null, clear: () => data.clear(),
        getItem: k => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v); }, removeItem: k => { data.delete(k); },
    };
}

beforeEach(() => { album.unlocked = []; album.fresh = []; album.toasts = []; });

test('ачивки выводятся из флагов прогресса', () => {
    const state = new GameStateModel();
    expect(earnedIds(state)).toEqual([]);
    state.setFlag('HOME_SPITZ_FREED');
    state.setFlag('EXP_ACCUSED_FIFA');
    expect(earnedIds(state)).toEqual(['alarm', 'pie']);
    for (const f of SHADOW_FLAGS.slice(0, -1)) state.setFlag(f);
    expect(earnedIds(state)).not.toContain('shadow');
    state.setFlag(SHADOW_FLAGS.at(-1)!);
    expect(earnedIds(state)).toContain('shadow');
});

test('открытые ачивки переживают новую игру и не повторяют тост', () => {
    const storage = memoryStorage();
    const state = new GameStateModel();
    state.setFlag('CHAPEL_BRIEFED');
    state.setFlag('HOME_SPITZ_FREED');
    expect(unlockEarned(state, storage)).toEqual(['alarm', 'snail']);
    expect(album.toasts).toEqual(['alarm', 'snail']);
    expect(unlockEarned(state, storage)).toEqual([]);

    state.reset();
    expect(unlockEarned(state, storage)).toEqual([]);
    expect(loadAchievements(ACHIEVEMENTS.map(a => a.id), storage)).toEqual(['alarm', 'snail']);

    markSeen('alarm');
    expect(album.fresh).toEqual(['snail']);
});

test('комиксы открываются только после прохождения игры и остаются открытыми в новой игре', () => {
    const storage = memoryStorage();
    const state = new GameStateModel();
    state.setFlag('HOME_SPITZ_FREED');
    state.setFlag('CAVE_DONE');
    unlockEarned(state, storage);
    expect(comicsOpen()).toBe(false);
    state.setFlag('GAME_COMPLETED');
    unlockEarned(state, storage);
    expect(comicsOpen()).toBe(true);
    state.reset();
    album.unlocked = loadAchievements(ACHIEVEMENTS.map(a => a.id), storage);
    expect(comicsOpen()).toBe(true);
});

test('после прохождения секретные ачивки подсказывают, как их получить', () => {
    const tangerine = ACHIEVEMENTS.find(a => a.id === 'tangerine')!;
    const alarm = ACHIEVEMENTS.find(a => a.id === 'alarm')!;
    expect(secretHidden(tangerine)).toBe(true);
    expect(secretHidden(alarm)).toBe(false);
    album.unlocked = ['newyear'];
    expect(secretHidden(tangerine)).toBe(false);
});

test('у каждой ачивки есть все тексты комикса и ни одной пометки для автора на виду', () => {
    const ru: Record<string, string> = JSON.parse(readFileSync('public/data/texts/ru.json', 'utf8'));
    const keys = ['notebook.tab.album', 'album.counter', 'album.secret', 'album.secretHow', 'album.wip', 'album.back', 'album.whole', 'album.toast', 'album.toastComic', 'album.afterGame', 'album.toastAllComics', 'ui.menu.achievements', 'ach.page.counter', 'ach.page.comic', 'ach.page.back'];
    for (const { id } of ACHIEVEMENTS) {
        keys.push(`ach.${id}.title`, `ach.${id}.how`, `comic.${id}.title`, `comic.${id}.date`);
        for (let n = 1; n <= COMIC_PANELS; n++) keys.push(`comic.${id}.${n}`);
    }
    for (const k of keys) {
        expect(ru[k], k).toBeTruthy();
        expect(ru[k], k).not.toMatch(/ЗАПОЛНИТЬ/);
    }
});

test('unlockIds открывает выбранные ачивки в порядке Альбома, lockAll закрывает всё', () => {
    const storage = memoryStorage();
    expect(unlockIds(['train', 'alarm', 'nope'], storage)).toEqual(['alarm', 'train']);
    expect(unlockIds(['alarm'], storage)).toEqual([]);
    expect(album.toasts).toEqual(['alarm', 'train']);
    expect(loadAchievements(ACHIEVEMENTS.map(a => a.id), storage)).toEqual(['alarm', 'train']);
    lockAll(storage);
    expect(album.unlocked).toEqual([]);
    expect(loadAchievements(ACHIEVEMENTS.map(a => a.id), storage)).toEqual([]);
});
