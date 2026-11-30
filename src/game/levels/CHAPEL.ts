import type { HotspotScript, LevelScript, Step } from '../script/types';

const talker = (hotspot: 'tik' | 'tak' | 'pendulum'): HotspotScript =>
    ({ hotspot, onUse: [{ say: hotspot, key: `chapel.${hotspot}.talk` }] });

/** Озарение: три вопроса на доске улик, итог — «Василиса в лесу, где нет дверей» (`docs/QUESTS.md` 5.5). */
const DEDUCE: Step = { openPuzzle: 'P-DEDUCE', onSolved: [{ dialog: 'deduce_done' }, { setFlag: 'DEDUCED' }, { checkpoint: true }] };

/** Освобождение из клетки: У6, затем озарение (`docs/QUESTS.md` 5.3–5.5). */
const CAGE_FREE: Step[] = [{ dialog: 'chapel_cage_free' }, { giveClue: 'CLUE_CAGE' }, { setFlag: 'CAGE_DONE' }, { checkpoint: true }, DEDUCE];

/** Второй визит: «Посиди на её месте» → Ксюша в золотой клетке → игра за шпица (`docs/QUESTS.md` 5.2). */
const CAGE_SCENE: Step[] = [{ setFlag: 'CHAPEL_CAGED' }, { dialog: 'chapel_cage_intro' }, { openPuzzle: 'P-CAGE', onSolved: CAGE_FREE }];

/** Часовня Мудрой улитки (`docs/QUESTS.md` §2, акты 1 и 5). */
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
                { hotspot: 'snail', when: 'DEDUCED', onUse: [{ say: 'snail', key: 'chapel.snail.riddle.4' }] },
                { hotspot: 'snail', when: 'CAGE_DONE', onUse: [DEDUCE, { say: 'snail', key: 'chapel.snail.riddle.3' }] },
                {
                    hotspot: 'snail', when: 'CHAPEL_CAGED',
                    onUse: [{ openPuzzle: 'P-CAGE', onSolved: CAGE_FREE }],
                },
                {
                    hotspot: 'snail', when: 'CHAPEL_BRIEFED',
                    onUse: [{
                        ifFlag: 'EXPRESS_SOLVED',
                        then: [{ ifFlag: 'SVETA_THAWED', then: CAGE_SCENE, else: [{ say: 'snail', key: 'chapel.snail.riddle.2' }] }],
                        else: [{ say: 'snail', key: 'chapel.snail.riddle.1' }],
                    }],
                },
                { hotspot: 'cage', when: 'CAGE_DONE', onUse: [{ say: 'ksyusha', key: 'chapel.cage.after' }] },
                { hotspot: 'cage', when: 'CHAPEL_CAGED', onUse: [{ openPuzzle: 'P-CAGE', onSolved: CAGE_FREE }] },
                talker('tik'),
                talker('tak'),
                talker('pendulum'),
                { hotspot: 'door', when: 'CHAPEL_BRIEFED', onUse: [{ goto: { level: 'SQUARE' } }] },
                { hotspot: 'door', onUse: [{ say: 'ksyusha', key: 'chapel.door.locked' }] },
            ],
        },
    },
};
