import type { HotspotScript, LevelScript, Step } from '../script/types';
import { FINALE_CLOCK } from './finale';

const talker = (hotspot: 'tik' | 'tak' | 'pendulum'): HotspotScript =>
    ({ hotspot, onUse: [{ say: hotspot, key: `chapel.${hotspot}.talk` }] });

/** Озарение: три вопроса на доске улик, итог — «Василиса в лесу, где нет дверей» (`docs/QUESTS.md` 5.5). */
const DEDUCE: Step = { openPuzzle: 'P-DEDUCE', onSolved: [{ dialog: 'deduce_done' }, { setFlag: 'DEDUCED' }, { checkpoint: true }] };

/** Освобождение из клетки: У6, затем озарение (`docs/QUESTS.md` 5.3–5.5). */
const CAGE_FREE: Step[] = [{ dialog: 'chapel_cage_free' }, { giveClue: 'CLUE_CAGE' }, { setFlag: 'CAGE_DONE' }, { checkpoint: true }, DEDUCE];

/** Второй визит: «Посиди на её месте» → Ксюша в золотой клетке → игра за шпица (`docs/QUESTS.md` 5.2). */
const CAGE_SCENE: Step[] = [{ setFlag: 'CHAPEL_CAGED' }, { dialog: 'chapel_cage_intro' }, { checkpoint: true }, { goto: { level: 'CHAPEL', screen: 'tower' } }];

/** Эпизод за шпица идёт на втором этаже башни (клетка падает с крюка); отсюда его и возобновляют. */
const CAGE_EPISODE: Step = { openPuzzle: 'P-CAGE', onSolved: CAGE_FREE };

/** Часовня Мудрой улитки (`docs/QUESTS.md` §2, акты 1 и 5). */
export const CHAPEL: LevelScript = {
    levelId: 'CHAPEL',
    firstScreen: 'chapel',
    screens: {
        chapel: {
            map: 'assets/maps/chapel.json',
            // Сохранение или перезагрузка посреди эпизода за шпица: клетка снова закрыта, коробки на старте (спека §5.3).
            onEnter: [{ ifFlag: 'CHAPEL_CAGED', then: [{ ifFlag: 'CAGE_DONE', then: [], else: [{ goto: { level: 'CHAPEL', screen: 'tower' } }] }], else: [] }],
            hotspots: [
                {
                    hotspot: 'snail',
                    unless: 'CHAPEL_BRIEFED',
                    onUse: [
                        { dialog: 'chapel_brief' },
                        { setFlag: 'CHAPEL_BRIEFED' },
                        { giveClue: 'CLUE_CAT_HAT' },
                        { checkpoint: true },
                    ],
                },
                { hotspot: 'snail', when: 'DEDUCED', onUse: [{ say: 'snail', key: 'chapel.snail.riddle.4' }] },
                { hotspot: 'snail', when: 'CAGE_DONE', onUse: [DEDUCE, { say: 'snail', key: 'chapel.snail.riddle.3' }] },
                {
                    hotspot: 'snail', when: 'CHAPEL_CAGED',
                    onUse: [{ goto: { level: 'CHAPEL', screen: 'tower' } }],
                },
                {
                    hotspot: 'snail', when: 'CHAPEL_BRIEFED',
                    onUse: [{
                        ifFlag: 'EXPRESS_SOLVED',
                        then: [{ ifFlag: 'SVETA_THAWED', then: CAGE_SCENE, else: [{ say: 'snail', key: 'chapel.snail.riddle.2' }] }],
                        else: [{ say: 'snail', key: 'chapel.snail.riddle.1' }],
                    }],
                },
                talker('tik'),
                talker('tak'),
                talker('pendulum'),
                { hotspot: 'stairs', when: 'CHAPEL_BRIEFED', onUse: [{ goto: { level: 'CHAPEL', screen: 'tower' } }] },
                { hotspot: 'stairs', onUse: [{ say: 'ksyusha', key: 'chapel.stairs.locked' }] },
                { hotspot: 'door', when: 'TOWER_CABINET_OPEN', onUse: [{ goto: { level: 'SQUARE' } }] },
                { hotspot: 'door', when: 'CHAPEL_BRIEFED', onUse: [{ say: 'ksyusha', key: 'chapel.door.investigate' }] },
                { hotspot: 'door', onUse: [{ say: 'ksyusha', key: 'chapel.door.locked' }] },
            ],
        },
        tower: {
            map: 'assets/maps/tower_mechanism.json',
            // После пещеры детали ставятся в механизм: полночь бьёт в башне, праздник — на площади.
            onEnter: [
                { ifFlag: 'CHAPEL_CAGED', then: [{ ifFlag: 'CAGE_DONE', then: [], else: [CAGE_EPISODE] }], else: [] },
                { ifFlag: 'CAVE_DONE', then: [{ ifFlag: 'MIDNIGHT', then: [], else: FINALE_CLOCK }], else: [] },
            ],
            hotspots: [
                { hotspot: 'cage', when: 'CAGE_DONE', onUse: [{ say: 'ksyusha', key: 'chapel.cage.after' }] },
                { hotspot: 'cage', when: 'CHAPEL_CAGED', onUse: [CAGE_EPISODE] },
                { hotspot: 'cage', onUse: [{ say: 'ksyusha', key: 'chapel.cage.inspect' }] },
                { hotspot: 'cage_tinsel', onUse: [{ ifClue: 'CLUE_CAGE_TINSEL', then: [], else: [{ giveClue: 'CLUE_CAGE_TINSEL' }, { checkpoint: true }] }, { say: 'ksyusha', key: 'chapel.cage_tinsel.inspect' }] },
                { hotspot: 'mechanism', onUse: [{ say: 'ksyusha', key: 'tower.mechanism.empty' }] },
                {
                    hotspot: 'cabinet', unless: 'TOWER_CABINET_OPEN',
                    onUse: [{
                        openPuzzle: 'P-GEARS',
                        onSolved: [
                            { setFlag: 'TOWER_CABINET_OPEN' },
                            { dialog: 'tower_cabinet' },
                            { giveItem: 'ITEM_LOUPE' },
                            { checkpoint: true },
                        ],
                    }],
                },
                { hotspot: 'cabinet', onUse: [{ say: 'ksyusha', key: 'tower.cabinet.open' }] },
                {
                    hotspot: 'gap',
                    onUse: [{ say: 'ksyusha', key: 'tower.gap.use' }],
                    onItem: { ITEM_LOUPE: [{ setFlag: 'TOWER_GAP_SEEN' }, { ifClue: 'CLUE_GAP_FUR', then: [], else: [{ giveClue: 'CLUE_GAP_FUR' }, { checkpoint: true }] }, { say: 'ksyusha', key: 'tower.gap.hair' }] },
                },
                { hotspot: 'to_chapel', onUse: [{ goto: { level: 'CHAPEL', screen: 'chapel' } }] },
            ],
        },
    },
};
