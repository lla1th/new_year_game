import type { ClueId, ExpressClueId, FlagId, NoteId, SpeakerId } from '../../game/data/types';

/** Дело экспресса (`docs/CASE_FILE.md` §5): кто что скрывает, чем его «сломать» и чем оправдать. */
export type SuspectId = 'samovarova' | 'fifa' | 'peacock' | 'plombir' | 'ledenchik';

export interface SuspectDef {
    id: SuspectId;
    speaker: SpeakerId;
    /** Улика против: предъявить — и подозреваемый признаётся в пакости. */
    against: ExpressClueId;
    /** Оправдание: засчитывается только после признания. */
    alibi: ExpressClueId;
    female: boolean;
}

export const SUSPECTS: readonly SuspectDef[] = [
    { id: 'samovarova', speaker: 'samovarova', against: 'CLUE_SALT', alibi: 'CLUE_TEA', female: true },
    { id: 'fifa', speaker: 'fifa', against: 'CLUE_WATCH_HAT', alibi: 'CLUE_WATCH_STOPPED', female: true },
    { id: 'peacock', speaker: 'peacock', against: 'CLUE_PEACOCK_PROGRAM', alibi: 'CLUE_EARPLUGS', female: false },
    { id: 'plombir', speaker: 'plombir', against: 'CLUE_WET_TRACKS', alibi: 'CLUE_SLIPPERS', female: false },
    { id: 'ledenchik', speaker: 'ledenchik', against: 'CLUE_WRAPPER', alibi: 'CLUE_CRACKER', female: false },
];

/** Четыре доказательства, что убийства не было; на вердикт нужны любые три. */
export const PROOFS: readonly ExpressClueId[] = ['CLUE_KETCHUP', 'CLUE_TEA', 'CLUE_SNOWFLAKE', 'CLUE_WATCH_STOPPED'];

export const suspect = (id: SuspectId): SuspectDef => SUSPECTS.find(s => s.id === id)!;
export const flagOf = (kind: 'ASKED' | 'CONFESSED' | 'CLEARED' | 'ACCUSED', id: SuspectId): FlagId =>
    (kind === 'ACCUSED' ? `EXP_ACCUSED_${id.toUpperCase()}` : `EXP_${id.toUpperCase()}_${kind}`) as FlagId;

export interface CaseState { hasFlag(f: FlagId): boolean }

export type CardResult = 'confess' | 'clear' | 'repeat' | 'wrong';

/** Что произойдёт, если предъявить карточку подозреваемому. Оправдание до признания не засчитывается (`wrong`). */
export function presentCard(state: CaseState, id: SuspectId, card: ClueId): CardResult {
    const s = suspect(id);
    const confessed = state.hasFlag(flagOf('CONFESSED', id));
    const cleared = state.hasFlag(flagOf('CLEARED', id));
    if (card === s.against) return confessed ? 'repeat' : 'confess';
    if (card === s.alibi && confessed) return cleared ? 'repeat' : 'clear';
    return 'wrong';
}

export type Verdict = 'win' | 'wrong_accused' | 'weak';

/** `accused` — обвинённый пассажир или null («Никто: он замер»); `proofs` — карточки в гнёздах. */
export function judge(accused: SuspectId | null, proofs: readonly ClueId[]): Verdict {
    if (accused !== null) return 'wrong_accused';
    const good = new Set(proofs.filter(p => (PROOFS as readonly string[]).includes(p)));
    return good.size >= 3 ? 'win' : 'weak';
}

/** Записка «Не он.» / «Не она.» после неверного обвинения. */
export const noteFor = (id: SuspectId): NoteId => (suspect(id).female ? 'NOTE_M2F' : 'NOTE_M2');
