import type { HotspotScript, LevelScript, Step } from '../script/types';
import { FINALE_CLOCK } from './finale';

const talker = (hotspot: 'tik' | 'tak' | 'pendulum'): HotspotScript =>
    ({ hotspot, onUse: [{ say: hotspot, key: `chapel.${hotspot}.talk` }] });

/** Озарение: сверить показания и собрать улики, ведущие к Василисе и городским воротам. */
const DEDUCE: Step = { openPuzzle: 'P-DEDUCE', onSolved: [{ dialog: 'deduce_done' }, { setFlag: 'DEDUCED' }, { checkpoint: true }] };

/** SpitzEpisode возвращает успех после внутреннего отпирания и выхода Ксюши. */
const CAGE_FREE: Step[] = [{ setFlag: 'CAGE_DONE' }, { giveClue: 'CLUE_CAGE' }, { checkpoint: true }, { dialog: 'chapel_cage_free' }, DEDUCE];

/** Улитка отправляет проверить щеколду. Захлопывают её уже на втором этаже. */
const CAGE_SCENE: Step[] = [{ dialog: 'chapel_cage_intro' }, { setFlag: 'CHAPEL_CAGED' }, { goto: { level: 'CHAPEL', screen: 'tower' } }];

/** Эпизод за шпица идёт на втором этаже башни (клетка падает с крюка); отсюда его и возобновляют. */
const CAGE_EPISODE: Step = { openPuzzle: 'P-CAGE', onSolved: CAGE_FREE };
const CLOCK_RUNNING: Step[] = [{ say: 'ksyusha', key: 'tower.mechanism.running' }];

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
            onEnter: [
                { ifFlag: 'CHAPEL_CAGED', then: [{ ifFlag: 'CAGE_DONE', then: [], else: [CAGE_EPISODE] }], else: [] },
            ],
            hotspots: [
                { hotspot: 'cage_open', onUse: [{ say: 'ksyusha', key: 'chapel.cage.after' }] },
                { hotspot: 'cage_latch', when: 'CHAPEL_CAGED', unless: 'CAGE_DONE', onUse: [CAGE_EPISODE] },
                { hotspot: 'cage', onUse: [{ say: 'ksyusha', key: 'chapel.cage.inspect' }] },
                { hotspot: 'cage_tinsel', onUse: [{ ifClue: 'CLUE_CAGE_TINSEL', then: [], else: [{ giveClue: 'CLUE_CAGE_TINSEL' }, { checkpoint: true }] }, { say: 'ksyusha', key: 'chapel.cage_tinsel.inspect' }] },
                { hotspot: 'mechanism', when: 'MIDNIGHT', onUse: CLOCK_RUNNING, onInspect: CLOCK_RUNNING },
                {
                    hotspot: 'mechanism', when: 'CAVE_DONE', onUse: FINALE_CLOCK,
                    onInspect: [{ say: 'ksyusha', key: 'tower.mechanism.ready' }],
                },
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
