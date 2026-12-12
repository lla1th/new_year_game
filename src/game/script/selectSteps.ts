import { STACKABLE_ITEMS, type ItemId, type LevelId, type SpeakerId } from '../data/types';
import type { GameStateModel } from '../../state/GameStateModel';
import type { HotspotScript, Step } from './types';

/**
 * Экраны, где всё видно и без лупы: дома, на улице у дома и в Часовне внизу (до лестницы в башню).
 * `null` — первый экран района (квартира, зал Часовни).
 */
const PLAIN_LOOK_SCREENS: Partial<Record<LevelId, readonly (string | null)[]>> = {
    HOME: [null, 'apartment', 'party', 'street'],
    CHAPEL: [null, 'chapel'],
};

/** Нужна ли лупа, чтобы осматривать на этом экране. */
export function needsLoupe(levelId: LevelId, screenId: string | null): boolean {
    return !PLAIN_LOOK_SCREENS[levelId]?.includes(screenId);
}

/** Inspect steps: the script's onInspect or `say ksyusha <lvl>.<hotspot>.inspect`. */
export function inspectSteps(levelId: LevelId, hotspotId: string, s: HotspotScript | undefined, state: GameStateModel, screenId: string | null = null): Step[] {
    if (needsLoupe(levelId, screenId) && !state.hasFlag('TOWER_LOUPE_GOT')) return [{ say: 'ksyusha', key: 'common.needLoupe' }];
    return s?.onInspect ?? [{ say: 'ksyusha', key: `${levelId.toLowerCase()}.${hotspotId}.inspect` }];
}

/**
 * Use steps: onUse, or inspect when there is none.
 * An item source works once: if onUse gives an item that is already in the inventory, only the inspect text remains.
 * Stackable items (bulbs) are exempt: several sources give the same item, and each source guards itself with a flag.
 */
export function useSteps(levelId: LevelId, hotspotId: string, s: HotspotScript | undefined, state: GameStateModel, screenId: string | null = null): Step[] {
    const steps = s?.onUse;
    if (!steps) return inspectSteps(levelId, hotspotId, s, state, screenId);
    const given = steps.find((st): st is { giveItem: ItemId } => 'giveItem' in st);
    if (given && !STACKABLE_ITEMS.includes(given.giveItem) && state.hasItem(given.giveItem)) return inspectSteps(levelId, hotspotId, s, state, screenId);
    return steps;
}

/**
 * Item-on-hotspot steps: the script's reaction; else a personal `react.<speaker>.<ITEM_ID>` line of the character
 * (if `react` is given and the key exists); else a random `common.wrongItem.*` line (key from `pickWrongKey`).
 */
export function itemSteps(
    s: HotspotScript | undefined, itemId: ItemId, pickWrongKey: () => string,
    react?: { speaker: SpeakerId; has: (key: string) => boolean },
): Step[] {
    const own = s?.onItem?.[itemId];
    if (own) return own;
    const key = react ? `react.${react.speaker}.${itemId}` : '';
    if (react && react.has(key)) return [{ say: react.speaker, key }];
    return [{ say: 'ksyusha', key: pickWrongKey() }];
}

export function conditionalSteps(step: Extract<Step, { then: Step[] }>, state: GameStateModel): Step[] {
    let matches: boolean;
    if ('ifFlag' in step) matches = state.hasFlag(step.ifFlag);
    else if ('ifClue' in step) matches = state.hasClue(step.ifClue);
    else if ('ifNote' in step) matches = state.notes.includes(step.ifNote);
    else if ('ifItem' in step) matches = state.hasItem(step.ifItem);
    else if ('ifCount' in step) matches = state.itemCount(step.ifCount) >= step.atLeast;
    else matches = state.spitzName === step.ifSpitzName;
    return matches ? step.then : step.else ?? [];
}

/** Whether the current use leads to another screen. Puzzle rewards do not count. */
export function leadsAway(steps: Step[], state: GameStateModel): boolean {
    return steps.some(st => 'goto' in st
        || ('run' in st && (typeof st.leaves === 'function' ? st.leaves(state) : st.leaves === true))
        || ('then' in st && leadsAway(conditionalSteps(st, state), state)));
}
