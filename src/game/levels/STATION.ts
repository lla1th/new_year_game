import type { HotspotScript, LevelScript, ScreenScript, Step } from '../script/types';
import type { ExpressClueId, PuzzleId, SpeakerId } from '../data/types';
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
                { say: 'spitz', key: 'express.find.CLUE_HOTDOG' },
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
    { say: 'lekha', key: 'express.lekha.two_spirits' },
    { anim: 'express_fifa_apology' },
    { dialog: 'express_fifa_sorry' },
    { walkTo: 'award_lookout' },
    { say: 'lekha', key: 'express.lekha.award' },
    { anim: 'express_lekha_award' },
    { giveItem: 'ITEM_STAR' },
    { say: 'ksyusha', key: 'express.lekha.recognize_star' },
    { say: 'lekha', key: 'express.lekha.return_star' },
    { setFlag: 'EXPRESS_SOLVED' },
    { checkpoint: true },
];

const VERDICT_SCENE: Step[] = [
    { setFlag: 'EXPRESS_VERDICT' },
    { dialog: 'express_verdict' },
    { dialog: 'express_lekha_correction' },
    ...FINISH_CASE,
];

function clueAt(hotspot: string, clue: ExpressClueId, speaker: SpeakerId = 'ksyusha', magnifiable = true): HotspotScript {
    const inspect: Step[] = [{ ifClue: clue, then: [], else: [
        { giveClue: clue }, { say: speaker, key: `express.find.${clue}` }, { checkpoint: true },
    ] }];
    return { hotspot, onUse: inspect, onInspect: inspect, onItem: magnifiable ? { ITEM_LOUPE: inspect } : undefined };
}

const doorTo = (hotspot: string, screen: string): HotspotScript => ({
    hotspot, onUse: [{ goto: { level: 'STATION', screen } }],
});

function cabin(name: SuspectId, hotspot: string, clue: ExpressClueId, returnTo: 'corridor' | 'corridor_rear', extra: HotspotScript[] = []): ScreenScript {
    return {
        map: `assets/maps/train_${name}.json`,
        hotspots: [clueAt(hotspot, clue), ...extra, doorTo('to_corridor', returnTo)],
    };
}

/** Разговор и предъявление находок пассажиру в вагоне-ресторане. */
function suspectScripts(id: SuspectId): HotspotScript[] {
    const ask: Step = { openPuzzle: PUZZLE(id), onSolved: [{ checkpoint: true }] };
    return [
        { hotspot: id, when: 'EXPRESS_SOLVED', onUse: [{ say: id, key: `express.${id}.after` }] },
        { hotspot: id, unless: FLAG('ASKED', id), onUse: [{ dialog: `express_ask_${id}` }, { setFlag: FLAG('ASKED', id) }, ask] },
        { hotspot: id, onUse: [ask] },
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
            onEnter: [{ anim: 'express_front_labels' }, {
                ifFlag: 'EXPRESS_ENTERED', then: [],
                else: [
                    { anim: 'express_corridor_alarm' },
                    { goto: { level: 'STATION', screen: 'compartment' } },
                ],
            }],
            hotspots: [
                doorTo('door_left', 'samovarova'),
                doorTo('door_bryuzgin', 'compartment'),
                doorTo('door_third', 'fifa'),
                clueAt('wet_tracks', 'CLUE_WET_TRACKS'),
                { hotspot: 'to_platform', onUse: [
                    { goto: { level: 'STATION', screen: 'platform' } },
                    ...FIND_HOTDOG,
                ] },
                doorTo('to_dining', 'corridor_rear'),
            ],
        },
        corridor_rear: {
            map: 'assets/maps/train_corridor_rear.json',
            onEnter: [{ anim: 'express_rear_labels' }],
            hotspots: [
                doorTo('door_peacock', 'peacock'), doorTo('door_plombir', 'plombir'), doorTo('door_ledenchik', 'ledenchik'),
                clueAt('station_time', 'CLUE_STATION_TIME'), doorTo('to_corridor', 'corridor'), doorTo('to_dining', 'dining'),
            ],
        },
        samovarova: cabin('samovarova', 'order_drawer', 'CLUE_SALT', 'corridor'),
        fifa: cabin('fifa', 'hat', 'CLUE_WATCH_HAT', 'corridor'),
        peacock: cabin('peacock', 'music_stand', 'CLUE_PEACOCK_PROGRAM', 'corridor_rear'),
        plombir: cabin('plombir', 'sandals', 'CLUE_SANDAL', 'corridor_rear', [clueAt('snapshot', 'CLUE_SNAPSHOT')]),
        ledenchik: cabin('ledenchik', 'wrapper', 'CLUE_WRAPPER', 'corridor_rear'),
        compartment: {
            map: 'assets/maps/train_compartment.json',
            onEnter: [{
                ifFlag: 'EXPRESS_VERDICT',
                then: [{ ifFlag: 'EXPRESS_SOLVED', then: [], else: [{ goto: { level: 'STATION', screen: 'dining' } }] }],
                else: [{
                    ifFlag: 'EXPRESS_ENTERED', then: [],
                    else: [
                        { anim: 'express_compartment_intro' }, { setFlag: 'EXPRESS_ENTERED' }, { giveClue: 'CLUE_STAIN' },
                        { say: 'ksyusha', key: 'express.find.CLUE_STAIN' }, { checkpoint: true },
                    ],
                }],
            }],
            hotspots: [
                { hotspot: 'tea', when: 'EXPRESS_BRYUZGIN_THAWED', onUse: [{ say: 'ksyusha', key: 'station.tea.thawed' }], onInspect: [{ say: 'ksyusha', key: 'station.tea.thawed' }] },
                clueAt('tea', 'CLUE_TEA'),
                clueAt('saucer', 'CLUE_TEA_ORDER'),
                clueAt('pillow', 'CLUE_CRACKER'),
                clueAt('slippers', 'CLUE_SLIPPERS'),
                clueAt('napkin', 'CLUE_NAPKIN'),
                clueAt('watch_case', 'CLUE_WATCH_CASE'),
                clueAt('earplug_packet', 'CLUE_EARPLUGS'),
                clueAt('dinner_ticket', 'CLUE_DINNER_TICKET'),
                clueAt('stain', 'CLUE_STAIN', 'ksyusha', false),
                { hotspot: 'bryuzgin', onUse: [{ say: 'ksyusha', key: 'express.bryuzgin.frozen' }] },
                doorTo('to_corridor', 'corridor'),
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
                    { ifFlag: 'EXPRESS_LEKHA_BRIEFED', then: [], else: [
                        { dialog: 'express_lekha_briefing' },
                        { giveClue: 'CLUE_CRY_STATEMENT' },
                        { say: 'ksyusha', key: 'express.find.CLUE_CRY_STATEMENT' },
                        { setFlag: 'EXPRESS_LEKHA_BRIEFED' },
                        { checkpoint: true },
                    ] },
                ] },
            ],
            hotspots: [
                { hotspot: 'board', when: 'EXPRESS_SOLVED', onUse: [{ openPuzzle: 'P-VERDICT' }] },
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
                { hotspot: 'lekha', when: 'EXPRESS_SOLVED', onUse: [{ say: 'lekha', key: 'express.lekha.return_star' }] },
                { hotspot: 'lekha', when: 'EXPRESS_VERDICT', onUse: FINISH_CASE },
                { hotspot: 'lekha', onUse: [{ openPuzzle: 'P-VERDICT', onSolved: VERDICT_SCENE }] },
                ...suspectScripts('samovarova'), ...suspectScripts('fifa'), ...suspectScripts('peacock'),
                ...suspectScripts('plombir'), ...suspectScripts('ledenchik'),
                doorTo('to_corridor', 'corridor_rear'),
            ],
        },
    },
};
