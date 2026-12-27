import type { ClueId } from '../game/data/types';

/** Крупные планы улик экспресса (`docs/fix/EXPRESS_CLUES_CHATGPT.md`). */
const CLOSEUPS: Partial<Record<ClueId, string>> = {
    CLUE_SNOWFLAKE: 'snowflake', CLUE_HATBOX: 'hatbox', CLUE_SNAPSHOT: 'snapshot', CLUE_DINNER_TICKET: 'ticket', CLUE_TEA: 'tea',
    CLUE_SALT: 'salt', CLUE_SLIPPERS: 'slippers', CLUE_CRACKER: 'cracker', CLUE_WATCH_HAT: 'watch',
};

export function clueCloseup(id: ClueId): string | null {
    const name = CLOSEUPS[id];
    return name ? `${import.meta.env.BASE_URL}assets/img/clues/clue_close_${name}.webp` : null;
}
