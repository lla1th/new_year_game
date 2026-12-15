import type { SpeakerId } from '../data/types';
import type { SpriteDef } from '../map/parseTiledMap';

export type NpcState = 'idle' | 'talk' | 'walk' | 'frozen';

// For these pairs the same frame number describes the same part of the movement in both sheets.
const MATCHED_LOOPS = new Set([
    'blesk_hung', 'blesk_sulk', 'crow_shout', 'pendulum_swing', 'penguin_sort',
    'snowman_cork_admire', 'snowman_sweep', 'sveta_sit', 'tak_shelf',
]);

// The mouth frames in these sheets show the prop back in its resting position (idle frame 0).
const GESTURE_LOOPS = new Set([
    'bell_busker', 'beloper_tea', 'lantern_keeper', 'marmeladych_chew', 'plombir_fan', 'walrus_tickets',
]);

export function hasMatchedNpcLoops (def: SpriteDef): boolean
{
    return MATCHED_LOOPS.has(def.anim ?? def.name);
}

export function npcGestureInProgress (def: SpriteDef, frame: string | number | undefined): boolean
{
    return GESTURE_LOOPS.has(def.anim ?? def.name) && frame !== undefined && String(frame) !== '0';
}

/** Ключ анимации (или текстуры, для `frozen`) жителя: префикс — `anim`, по умолчанию имя спрайта. */
export function npcAnimKey (def: SpriteDef, state: NpcState): string
{
    const base = def.anim ?? def.name;
    return state === 'frozen' ? `${base}_frozen` : `${base}_${state}_loop`;
}

/** Видимые спрайты, которые озвучивают реплики `speaker` (`speaker` спрайта, по умолчанию — его имя). */
export function spritesForSpeaker (defs: SpriteDef[], speaker: SpeakerId, visible: (name: string) => boolean): SpriteDef[]
{
    return defs.filter(d => (d.speaker ?? d.name) === speaker && visible(d.name));
}
