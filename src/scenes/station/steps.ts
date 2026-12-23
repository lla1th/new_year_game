import type { ExpressClueId, PuzzleId, SpeakerId } from '../../game/data/types';
import type { ScreenGame } from '../../game/scene/types';
import type { Step } from '../../game/script/types';
import { movePassengers } from './passengers';

/** Находки, до которых надо добраться: снимок примёрз, табло погасло. */
const PUZZLES: Partial<Record<ExpressClueId, { id: PuzzleId; intro: string }>> = {
    CLUE_SNAPSHOT: { id: 'P-FROST', intro: 'station.snapshot.stuck' },
    CLUE_STATION_TIME: { id: 'P-SIGNALS', intro: 'station.time.dark' },
};

/** Осмотр находки: улика выдаётся один раз (`docs/QUESTS.md` 4.2). */
export function clueActions(clue: ExpressClueId, speaker: SpeakerId = 'ksyusha') {
    const inspect = async (g: ScreenGame) => {
        if (g.hasClue(clue)) return;
        const puzzle = PUZZLES[clue];
        if (puzzle) {
            await g.say('ksyusha', puzzle.intro);
            if (!await g.openPuzzle(puzzle.id)) return;
        }
        g.clue(clue);
        await g.say(speaker, `express.find.${clue}`);
        if (clue === 'CLUE_STATION_TIME') await g.play('express_station_time');
        g.checkpoint();
    };
    return { onInspect: inspect };
}

/** Финал расследования целиком проходит в вагоне-ресторане — длинная цепочка в старом формате шагов, вызывается через `g.run`. */
export const FINISH_CASE: Step[] = [
    { ifFlag: 'EXPRESS_VERDICT_EXPLAINED', then: [], else: [
        // Если Брюзгина уже перенесли в старой версии, сцена объяснения завершилась.
        { ifFlag: 'EXPRESS_BODY_MOVED', then: [], else: [
            { dialog: 'express_verdict' },
            { dialog: 'express_lekha_correction' },
        ] },
        { setFlag: 'EXPRESS_VERDICT_EXPLAINED' },
        { checkpoint: true },
    ] },
    { ifFlag: 'EXPRESS_BODY_MOVED', then: [], else: [
        { dialog: 'express_gifts' },
        { ifFlag: 'EXP_GROMOV_BOOK', then: [{ say: 'gromov', key: 'express.gifts.gromov' }] },
        { say: 'samovarova', key: 'express.gifts.move' },
    ] },
    { ifFlag: 'EXPRESS_BRYUZGIN_THAWED', then: [], else: [
        { walkTo: 'gifts_lookout' },
        // Ролик: тележка, кресло, подарки, какао, Брюзгин оттаивает (`docs/cutscenes/CUTSCENES.md` §5).
        { cutscene: 'bryuzgin_gifts' },
        { setFlag: 'EXPRESS_BODY_MOVED' },
        { run: async g => movePassengers(g) },
        { setFlag: 'EXPRESS_BRYUZGIN_THAWED' },
        { checkpoint: true },
    ] },
    { ifClue: 'CLUE_TWO_SPIRITS', then: [], else: [
        { dialog: 'express_thaw' },
        { say: 'lekha', key: 'express.lekha.two_spirits' },
        { say: 'lekha', key: 'express.lekha.ask_fifa' },
        { giveClue: 'CLUE_TWO_SPIRITS' },
        { checkpoint: true },
    ] },
];

export const RETURN_STAR: Step[] = [
    { ifClue: 'CLUE_STAR_HAIR',
        then: [{ say: 'ksyusha', key: 'express.fifa.ask_star_hair' }],
        else: [{ ifClue: 'CLUE_HATBOX',
            then: [{ say: 'ksyusha', key: 'express.fifa.ask_star_box' }],
            else: [{ say: 'ksyusha', key: 'express.fifa.ask_star' }],
        }],
    },
    { anim: 'express_fifa_apology' },
    { setFlag: 'EXPRESS_FIFA_STOOD' },
    { ifClue: 'CLUE_STAR_HAIR', then: [{ dialog: 'express_fifa_sorry' }], else: [{ dialog: 'express_fifa_sorry_plain' }] },
    // Звезду отдаёт сама Фифа; Лёха только говорит, куда её нести.
    { anim: 'express_star_handover' },
    { giveItem: 'ITEM_STAR' },
    { walkTo: 'award_lookout' },
    { say: 'lekha', key: 'express.lekha.star_handover' },
    { say: 'ksyusha', key: 'express.star.next' },
    { setFlag: 'EXPRESS_SOLVED' },
    { checkpoint: true },
];

/** После вердикта: объяснение, подарки, оттаивание Брюзгина. */
export const VERDICT_SCENE: Step[] = [{ setFlag: 'EXPRESS_VERDICT' }, ...FINISH_CASE];
