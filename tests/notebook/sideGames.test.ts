import { expect, test } from 'vitest';
import { noteText } from '../../src/game/notebook/noteText';
import { SHADOW_FLAGS, shadowCount, shadowSighting } from '../../src/game/systems/shadowSightings';
import { GameStateModel } from '../../src/state/GameStateModel';
import { loadGame, saveGame } from '../../src/state/SaveService';

test('рекорд и пойманные тени переживают загрузку, старое сохранение открывается', () => {
    const state = new GameStateModel();
    const earlier = state.toSaveData();
    expect(earlier.galleryScores).toBeUndefined();
    state.galleryScores.lanterns = 1950;
    state.setFlag('FAIR_GALLERY_RECORD');
    state.setFlag('SQUARE_SHADOW_SEEN');

    let saved: string | null = null;
    const storage: Storage = {
        length: 1, key: () => null, clear: () => { saved = null; },
        getItem: () => saved, setItem: (_, value) => { saved = value; }, removeItem: () => { saved = null; },
    };
    saveGame(state.toSaveData(), storage);
    const loaded = loadGame(storage);
    expect(loaded).not.toBeNull();
    state.reset();
    state.loadFrom(loaded!);
    expect(state.galleryScores).toEqual({ lanterns: 1950 });
    expect(state.hasFlag('FAIR_GALLERY_RECORD')).toBe(true);
    expect(shadowCount(state)).toBe(1);

    state.loadFrom(earlier);
    expect(state.galleryScores).toEqual({});
    expect(shadowCount(state)).toBe(0);
});

test('постскриптум только в М5 и только после всех пяти разных теней', () => {
    const state = new GameStateModel();
    const t = (key: string) => key;
    expect(shadowSighting('FAIR', 'entrance')).toBeUndefined();
    expect(shadowSighting('FAIR', 'backyard')?.flag).toBe('FAIR_SHADOW_SEEN');
    for (const flag of SHADOW_FLAGS.slice(0, -1)) state.setFlag(flag);
    state.setFlag('FAIR_SHADOW_SEEN');
    expect(shadowCount(state)).toBe(4);
    expect(noteText('NOTE_M5', state, t)).toBe('note.NOTE_M5');
    state.setFlag('FOREST_SHADOW_SEEN');
    expect(noteText('NOTE_M4', state, t)).toBe('note.NOTE_M4');
    expect(noteText('NOTE_M5', state, t)).toBe('note.NOTE_M5\n\nshadow.postscript');
});
