import type { SpeakerId } from '../data/types';
import type { SpriteDef } from '../map/parseTiledMap';

export type NpcState = 'idle' | 'talk' | 'walk' | 'frozen';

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
