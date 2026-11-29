import type { HotspotScript, LevelScript } from '../script/types';

const talker = (hotspot: 'tik' | 'tak' | 'pendulum'): HotspotScript =>
    ({ hotspot, onUse: [{ say: hotspot, key: `chapel.${hotspot}.talk` }] });

/** Часовня Мудрой улитки (`docs/QUESTS.md` §2, акт 1). Клетка и игра за шпица — план 4. */
export const CHAPEL: LevelScript = {
    levelId: 'CHAPEL',
    firstScreen: 'chapel',
    screens: {
        chapel: {
            map: 'assets/maps/chapel.json',
            hotspots: [
                {
                    hotspot: 'snail',
                    unless: 'CHAPEL_BRIEFED',
                    onUse: [
                        { dialog: 'chapel_brief' },
                        { giveItem: 'ITEM_LOUPE' },
                        { giveClue: 'CLUE_CAT_HAT' },
                        { setFlag: 'CHAPEL_BRIEFED' },
                        { checkpoint: true },
                    ],
                },
                { hotspot: 'snail', onUse: [{ say: 'snail', key: 'chapel.snail.riddle.1' }] },
                talker('tik'),
                talker('tak'),
                talker('pendulum'),
                { hotspot: 'door', when: 'CHAPEL_BRIEFED', onUse: [{ goto: { level: 'SQUARE' } }] },
                { hotspot: 'door', onUse: [{ say: 'ksyusha', key: 'chapel.door.locked' }] },
            ],
        },
    },
};
