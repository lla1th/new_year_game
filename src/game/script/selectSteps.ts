import { STACKABLE_ITEMS, type ItemId, type LevelId, type SpeakerId } from '../data/types';
import type { GameStateModel } from '../../state/GameStateModel';
import type { HotspotScript, Step } from './types';

/** Inspect steps: the script's onInspect or `say ksyusha <lvl>.<hotspot>.inspect`. */
export function inspectSteps(levelId: LevelId, hotspotId: string, s: HotspotScript | undefined): Step[] {
    return s?.onInspect ?? [{ say: 'ksyusha', key: `${levelId.toLowerCase()}.${hotspotId}.inspect` }];
}

/**
 * Use steps: onUse, or inspect when there is none.
 * An item source works once: if onUse gives an item that is already in the inventory, only the inspect text remains.
 * Stackable items (bulbs) are exempt: several sources give the same item, and each source guards itself with a flag.
 */
export function useSteps(levelId: LevelId, hotspotId: string, s: HotspotScript | undefined, state: GameStateModel): Step[] {
    const steps = s?.onUse;
    if (!steps) return inspectSteps(levelId, hotspotId, s);
    const given = steps.find((st): st is { giveItem: ItemId } => 'giveItem' in st);
    if (given && !STACKABLE_ITEMS.includes(given.giveItem) && state.hasItem(given.giveItem)) return inspectSteps(levelId, hotspotId, s);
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

/** True if using the hotspot takes Ksyusha to another level/screen (exit cursor). Puzzle rewards do not count. */
export function leadsAway(steps: Step[]): boolean {
    return steps.some(st => 'goto' in st
        || ('ifFlag' in st && (leadsAway(st.then) || leadsAway(st.else ?? [])))
        || ('ifClue' in st && (leadsAway(st.then) || leadsAway(st.else ?? [])))
        || ('ifItem' in st && (leadsAway(st.then) || leadsAway(st.else ?? [])))
        || ('ifCount' in st && (leadsAway(st.then) || leadsAway(st.else ?? [])))
        || ('ifSpitzName' in st && (leadsAway(st.then) || leadsAway(st.else ?? []))));
}
