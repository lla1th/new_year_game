import { describe, expect, it } from 'vitest';
import { DEBUG_STAGES, applyDebugStage } from '../../src/game/debugStages';
import { LEVELS } from '../../src/game/levels';
import { GameStateModel } from '../../src/state/GameStateModel';

describe('этапы debug-панели', () => {
    it('id уникальны, экраны существуют', () => {
        expect(new Set(DEBUG_STAGES.map(s => s.id)).size).toBe(DEBUG_STAGES.length);
        for (const s of DEBUG_STAGES) if (s.screen) expect(Object.keys(LEVELS[s.level].screens), s.id).toContain(s.screen);
    });

    it('пролог — чистая новая игра', () => {
        const st = new GameStateModel();
        st.setFlag('MIDNIGHT');
        st.addItem('ITEM_STAR');
        applyDebugStage(st, 'prologue');
        expect(st.flags).toEqual({});
        expect(st.inventory).toEqual([]);
        expect(st.levelId).toBe('HOME');
    });

    it('флаги и улики копятся, инвентарь — как на старте этапа', () => {
        const st = new GameStateModel();
        applyDebugStage(st, 'cage');
        expect(st.hasFlag('FACTORY_DONE')).toBe(true);
        expect(st.hasFlag('EXPRESS_SOLVED')).toBe(true);
        expect(st.hasFlag('SQUARE_STAR_LIT')).toBe(true);
        expect(st.hasFlag('CAGE_DONE')).toBe(false);
        expect(st.clues).toEqual(expect.arrayContaining(['CLUE_CAT_HAT', 'CLUE_PAWS', 'CLUE_SVETA', 'CLUE_TWO_SPIRITS']));
        expect(st.inventory).toEqual(['ITEM_COCOA']);
        expect([st.levelId, st.screenId]).toEqual(['CHAPEL', 'chapel']);
        expect(st.spitzName).toBe(1);
    });

    it('три лампочки у генератора, детали — только перед механизмом', () => {
        const st = new GameStateModel();
        applyDebugStage(st, 'generator');
        expect(st.itemCount('ITEM_BULB')).toBe(3);
        applyDebugStage(st, 'midnight');
        expect(st.parts).toHaveLength(3);
        applyDebugStage(st, 'finale');
        expect(st.parts).toEqual([]);
        expect(st.hasFlag('MIDNIGHT')).toBe(true);
    });

    it('прыжок назад убирает прогресс, но не «игра пройдена»', () => {
        const st = new GameStateModel();
        st.completed = true;
        applyDebugStage(st, 'finale');
        applyDebugStage(st, 'square');
        expect(st.hasFlag('MIDNIGHT')).toBe(false);
        expect(st.completed).toBe(true);
    });
});
