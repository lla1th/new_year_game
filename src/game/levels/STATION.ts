import type { HotspotScript, LevelScript, Step } from '../script/types';
import type { PuzzleId } from '../data/types';
import { flagOf, type SuspectId } from '../../puzzles/logic/case';

const FLAG = (kind: 'ASKED', id: SuspectId) => flagOf(kind, id);
const PUZZLE = (id: SuspectId) => `P-ASK-${id.toUpperCase()}` as PuzzleId;

const CHECK_TICKET: Step[] = [
    { say: 'ksyusha', key: 'station.walrus.offer' },
    { anim: 'station_check_ticket' },
    { say: 'walrus', key: 'station.walrus.checked' },
    { removeItem: 'ITEM_TRAIN_TICKET' },
    { sfx: 'sfx_factory_door' },
    { setFlag: 'STATION_TURNSTILE_OPEN' },
    { checkpoint: true },
];

const FIND_HOTDOG: Step[] = [{
    ifClue: 'CLUE_HOTDOG', then: [],
    else: [{
        ifFlag: 'EXPRESS_SOLVED', then: [],
        else: [{
            ifFlag: 'EXPRESS_ENTERED', then: [
                { anim: 'station_spitz_hotdog' },
                { giveClue: 'CLUE_HOTDOG' },
                { checkpoint: true },
            ],
        }],
    }],
}];

/** После вердикта финал целиком проходит в вагоне-ресторане. */
const FINISH_CASE: Step[] = [
    { ifFlag: 'EXPRESS_BODY_MOVED', then: [], else: [
        { dialog: 'express_gifts' },
        { say: 'samovarova', key: 'express.gifts.move' },
    ] },
    { walkTo: 'gifts_lookout' },
    { ifFlag: 'EXPRESS_BRYUZGIN_THAWED', then: [], else: [
        { ifFlag: 'EXPRESS_BODY_MOVED', then: [], else: [
            { anim: 'express_move_bryuzgin' },
            { setFlag: 'EXPRESS_BODY_MOVED' },
            { checkpoint: true },
        ] },
        { say: 'samovarova', key: 'express.gifts.arrive' },
        { ifItem: 'ITEM_COCOA',
            then: [{ say: 'ksyusha', key: 'express_gifts.6' }],
            else: [{ say: 'ksyusha', key: 'express.gifts.tea' }],
        },
        { anim: 'express_thaw_staging' },
        { sfx: 'sfx_chime' },
        { setFlag: 'EXPRESS_BRYUZGIN_THAWED' },
        { checkpoint: true },
    ] },
    { dialog: 'express_thaw' },
    { giveClue: 'CLUE_TWO_SPIRITS' },
    { anim: 'express_fifa_apology' },
    { dialog: 'express_fifa_sorry' },
    { giveItem: 'ITEM_STAR' },
    { setFlag: 'EXPRESS_SOLVED' },
    { checkpoint: true },
];

const VERDICT_SCENE: Step[] = [
    { setFlag: 'EXPRESS_VERDICT' },
    { dialog: 'express_verdict' },
    ...FINISH_CASE,
];

const STAIN: Step[] = [{
    ifClue: 'CLUE_HOTDOG',
    then: [{ giveClue: 'CLUE_KETCHUP' }, { say: 'spitz', key: 'express.stain.sniff' }],
    else: [{ say: 'ksyusha', key: 'express.stain.blood' }],
}];

const EARPLUGS: Step[] = [
    { giveClue: 'CLUE_EARPLUGS' }, { say: 'ksyusha', key: 'express.loupe.earplugs' },
];

/** Подозреваемый в вагоне-ресторане: первый раз отнекивается, дальше — экран «предъявить улику»; лупа даёт улику против. */
function suspectScripts(id: SuspectId, opts: { loupe?: Step[]; afterAsk?: Step[]; afterSolved?: Step[] } = {}): HotspotScript[] {
    const ask: Step = { openPuzzle: PUZZLE(id), onSolved: [...(opts.afterSolved ?? []), { checkpoint: true }] };
    const onItem = opts.loupe ? { ITEM_LOUPE: opts.loupe } : undefined;
    return [
        { hotspot: id, when: 'EXPRESS_SOLVED', onUse: [{ say: id, key: `express.${id}.after` }] },
        { hotspot: id, unless: FLAG('ASKED', id), onUse: [{ dialog: `express_ask_${id}` }, ...(opts.afterAsk ?? []), { setFlag: FLAG('ASKED', id) }, ask], onItem },
        { hotspot: id, onUse: [ask], onItem },
    ];
}

/** Вокзал и Новогодний экспресс — акт 4 (`docs/QUESTS.md` 4.1–4.6): урна, турникет, осмотр, допросы, вердикт, подарки. */
export const STATION: LevelScript = {
    levelId: 'STATION',
    firstScreen: 'platform',
    screens: {
        platform: {
            map: 'assets/maps/station_platform.json',
            hotspots: [
                { hotspot: 'crow', onUse: [{ say: 'crow', key: 'square.crow.talk' }] },
                {
                    hotspot: 'walrus', unless: 'STATION_TURNSTILE_OPEN',
                    onUse: [{ ifItem: 'ITEM_TRAIN_TICKET', then: CHECK_TICKET, else: [{ say: 'walrus', key: 'station.walrus.ask' }] }],
                    onItem: { ITEM_TRAIN_TICKET: CHECK_TICKET },
                },
                { hotspot: 'walrus', onUse: [{ say: 'walrus', key: 'station.walrus.after' }] },
                { hotspot: 'turnstile', unless: 'STATION_TURNSTILE_OPEN', onUse: [{ say: 'ksyusha', key: 'station.turnstile.locked' }] },
                { hotspot: 'turnstile', onUse: [{ say: 'ksyusha', key: 'station.turnstile.opened' }] },
                { hotspot: 'bin', when: 'EXPRESS_ENTERED', onUse: [
                    { ifClue: 'CLUE_HOTDOG', then: [{ say: 'ksyusha', key: 'station.bin.empty' }], else: FIND_HOTDOG },
                ] },
                { hotspot: 'bin', onUse: [{ say: 'ksyusha', key: 'station.bin.inspect' }] },
                { hotspot: 'train_door', when: 'STATION_TURNSTILE_OPEN', onUse: [{ goto: { level: 'STATION', screen: 'corridor' } }] },
                { hotspot: 'train_door', onUse: [{ say: 'ksyusha', key: 'station.train_door.locked' }] },
                { hotspot: 'to_square', onUse: [{ goto: { level: 'SQUARE' } }] },
            ],
        },
        corridor: {
            map: 'assets/maps/train_corridor.json',
            onEnter: [{
                ifFlag: 'EXPRESS_ENTERED', then: [],
                else: [
                    { anim: 'express_corridor_alarm' },
                    { goto: { level: 'STATION', screen: 'compartment' } },
                ],
            }],
            hotspots: [
                { hotspot: 'door_bryuzgin', onUse: [{ goto: { level: 'STATION', screen: 'compartment' } }] },
                { hotspot: 'wet_tracks', onUse: [{ giveClue: 'CLUE_WET_TRACKS' }, { say: 'ksyusha', key: 'station.wet_tracks.found' }] },
                { hotspot: 'to_platform', onUse: [
                    { goto: { level: 'STATION', screen: 'platform' } },
                    ...FIND_HOTDOG,
                ] },
                { hotspot: 'to_dining', onUse: [{ goto: { level: 'STATION', screen: 'dining' } }] },
            ],
        },
        compartment: {
            map: 'assets/maps/train_compartment.json',
            onEnter: [{
                ifFlag: 'EXPRESS_VERDICT',
                then: [{ ifFlag: 'EXPRESS_SOLVED', then: [], else: [{ goto: { level: 'STATION', screen: 'dining' } }] }],
                else: [{
                    ifFlag: 'EXPRESS_ENTERED', then: [],
                    else: [
                        { anim: 'express_compartment_intro' }, { setFlag: 'EXPRESS_ENTERED' }, { checkpoint: true },
                    ],
                }],
            }],
            hotspots: [
                { hotspot: 'tea', when: 'EXPRESS_BRYUZGIN_THAWED', onUse: [{ say: 'ksyusha', key: 'station.tea.thawed' }], onInspect: [{ say: 'ksyusha', key: 'station.tea.thawed' }] },
                { hotspot: 'tea', onUse: [{ giveClue: 'CLUE_TEA' }, { say: 'ksyusha', key: 'station.tea.found' }] },
                { hotspot: 'pillow', onUse: [{ giveClue: 'CLUE_CRACKER' }, { say: 'ksyusha', key: 'station.pillow.found' }] },
                { hotspot: 'boots', onUse: [{ giveClue: 'CLUE_BOOTS' }, { say: 'ksyusha', key: 'express.boots.found' }] },
                {
                    hotspot: 'stain',
                    onUse: STAIN,
                    onItem: { ITEM_LOUPE: STAIN },
                },
                {
                    hotspot: 'bryuzgin',
                    onUse: [{ say: 'ksyusha', key: 'express.bryuzgin.frozen' }],
                    onItem: {
                        ITEM_LOUPE: [{
                            ifClue: 'CLUE_SNOWFLAKE',
                            then: [{ ifClue: 'CLUE_EARPLUGS', then: [{ say: 'ksyusha', key: 'express.loupe.nothing' }], else: EARPLUGS }],
                            else: [
                                { giveClue: 'CLUE_SNOWFLAKE' }, { say: 'ksyusha', key: 'express.loupe.snowflake' },
                                { ifClue: 'CLUE_EARPLUGS', then: [], else: EARPLUGS },
                            ],
                        }],
                    },
                },
                { hotspot: 'to_corridor', onUse: [{ goto: { level: 'STATION', screen: 'corridor' } }] },
            ],
        },
        dining: {
            map: 'assets/maps/train_dining.json',
            onEnter: [
                { ifFlag: 'EXPRESS_VERDICT', then: [
                    // Старые сохранения могли записать оттаивание в купе до переноса финала.
                    { ifFlag: 'EXPRESS_BODY_MOVED', then: [], else: [
                        { ifFlag: 'EXPRESS_BRYUZGIN_THAWED', then: [{ setFlag: 'EXPRESS_BODY_MOVED' }, { checkpoint: true }] },
                    ] },
                    { ifFlag: 'EXPRESS_SOLVED', then: [], else: FINISH_CASE },
                ], else: [
                    { ifFlag: 'EXPRESS_BOARD_BRIEFED', then: [], else: [
                        { dialog: 'express_dining_briefing' },
                        { setFlag: 'EXPRESS_BOARD_BRIEFED' },
                        { checkpoint: true },
                    ] },
                ] },
            ],
            hotspots: [
                { hotspot: 'board', when: 'EXPRESS_SOLVED', onUse: [{ say: 'ksyusha', key: 'express.board.done' }] },
                { hotspot: 'board', when: 'EXPRESS_VERDICT', onUse: FINISH_CASE },
                { hotspot: 'board', onUse: [{ openPuzzle: 'P-VERDICT', onSolved: VERDICT_SCENE }] },
                {
                    hotspot: 'bryuzgin_thawed',
                    onUse: [{ say: 'bryuzgin', key: 'express.bryuzgin.thawed' }],
                    onInspect: [{ say: 'ksyusha', key: 'station.bryuzgin_thawed.inspect' }],
                },
                {
                    hotspot: 'samovarova_finale',
                    onUse: [{ say: 'samovarova', key: 'express.samovarova.after' }],
                    onInspect: [{ say: 'ksyusha', key: 'station.samovarova.inspect' }],
                },
                {
                    hotspot: 'fifa_finale',
                    onUse: [{ say: 'fifa', key: 'express.fifa.after' }],
                    onInspect: [{ say: 'ksyusha', key: 'station.fifa.inspect' }],
                },
                ...suspectScripts('samovarova', { loupe: [{ giveClue: 'CLUE_SALT' }, { say: 'ksyusha', key: 'express.samovarova.salt' }] }),
                ...suspectScripts('fifa', {
                    loupe: [{ giveClue: 'CLUE_WATCH_HAT' }, { say: 'ksyusha', key: 'express.fifa.hat' }],
                    afterSolved: [{ ifFlag: 'EXP_FIFA_CONFESSED', then: [{ giveClue: 'CLUE_WATCH_STOPPED' }] }],
                }),
                ...suspectScripts('peacock'),
                ...suspectScripts('plombir', { afterAsk: [{ giveClue: 'CLUE_PEACOCK_CRY' }] }),
                ...suspectScripts('ledenchik', { loupe: [{ giveClue: 'CLUE_WRAPPER' }, { say: 'ksyusha', key: 'express.ledenchik.wrapper' }] }),
                { hotspot: 'to_corridor', onUse: [{ goto: { level: 'STATION', screen: 'corridor' } }] },
            ],
        },
    },
};
