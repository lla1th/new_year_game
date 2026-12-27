import { previousVisits } from '../game/map/cityAccess';
import { clampPan, restoreLayout, type Placement } from '../puzzles/logic/expressLayout';
import { records, type BoardNode, type Thread } from '../puzzles/logic/expressBoard';
import type { GalleryCourseId } from '../puzzles/logic/gallery';
import { INVENTORY_SIZE, STACKABLE_ITEMS, type ClueId, type FlagId, type ItemId, type LevelId, type NoteId, type PartId } from '../game/data/types';

type GalleryScores = Partial<Record<GalleryCourseId, number>>;

export interface SaveData {
    version: 3; levelId: LevelId; screenId: string | null;
    flags: Partial<Record<FlagId, boolean>>; inventory: ItemId[]; parts: PartId[];
    clues: ClueId[]; notes: NoteId[];
    completed: boolean; savedAt: string;
    spitzName: 1 | 2 | null; talksSeen: string[];
    expressThreads?: Thread[];
    expressBoard?: Placement[] | (BoardNode | null)[];
    expressScroll?: number;
    visitedScreens?: string[];
    galleryScores?: GalleryScores;
}

/**
 * The single source of truth for game progress. Plain class (no private #fields) so that
 * Vue's reactive() proxy can wrap it.
 */
export class GameStateModel {
    /** Только текущая сессия после титров. В SaveData не входит. */
    holidayWalk = false;
    levelId: LevelId = 'HOME';
    screenId: string | null = null;
    flags: Partial<Record<FlagId, boolean>> = {};
    inventory: ItemId[] = [];
    parts: PartId[] = [];
    /** Найденные улики (Блокнот), по порядку нахождения. */
    clues: ClueId[] = [];
    /** Прочитанные записки «М.». */
    notes: NoteId[] = [];
    completed = false;
    /** Выбранное имя шпица (вариант 1 или 2); null — ещё не выбрано. */
    spitzName: 1 | 2 | null = null;
    /** Ключи просмотренных разговоров. */
    talksSeen: string[] = [];
    expressThreads: Thread[] = [];
    expressBoard: Placement[] = [];
    expressScroll = 0;
    visitedScreens: string[] = [];
    galleryScores: GalleryScores = {};

    hasFlag(f: FlagId): boolean { return this.flags[f] === true; }
    setFlag(f: FlagId): void {
        this.flags[f] = true;
        if (f === 'GAME_COMPLETED') this.completed = true;   // the level select opens after the game is completed
    }

    /** Для временных состояний вроде «насос полон» (флаг снимается). */
    clearFlag(f: FlagId): void { delete this.flags[f]; }

    hasItem(i: ItemId): boolean { return this.inventory.includes(i); }

    itemCount(i: ItemId): number { return this.inventory.filter(x => x === i).length; }

    /**
     * false if the item is already there (except stackable items) or the inventory is full.
     * The limit counts distinct items: stackable copies share one slot.
     */
    addItem(i: ItemId): boolean {
        const has = this.inventory.includes(i);
        if (has && !STACKABLE_ITEMS.includes(i)) return false;
        if (!has && new Set(this.inventory).size >= INVENTORY_SIZE) return false;
        this.inventory.push(i);
        return true;
    }

    removeItem(i: ItemId): void {
        const idx = this.inventory.indexOf(i);
        if (idx >= 0) this.inventory.splice(idx, 1);
    }

    /** false if the clue was already found. */
    addClue(c: ClueId): boolean {
        if (this.clues.includes(c)) return false;
        this.clues.push(c);
        return true;
    }
    hasClue(c: ClueId): boolean { return this.clues.includes(c); }
    addNote(n: NoteId): void { if (!this.notes.includes(n)) this.notes.push(n); }

    markTalkSeen(id: string): void { if (!this.talksSeen.includes(id)) this.talksSeen.push(id); }
    hasSeenTalk(id: string): boolean { return this.talksSeen.includes(id); }

    addPart(p: PartId): void { if (!this.parts.includes(p)) this.parts.push(p); }

    removePart(p: PartId): void {
        const idx = this.parts.indexOf(p);
        if (idx >= 0) this.parts.splice(idx, 1);
    }

    toSaveData(now: Date = new Date()): SaveData {
        return {
            version: 3,
            levelId: this.levelId,
            screenId: this.screenId,
            visitedScreens: [...this.visitedScreens],
            flags: { ...this.flags },
            inventory: [...this.inventory],
            parts: [...this.parts],
            clues: [...this.clues],
            ...(this.expressThreads.length ? { expressThreads: this.expressThreads.map(([a, b]): Thread => [a, b]) } : {}),
            ...(this.expressBoard.length ? { expressBoard: this.expressBoard.map(item => ({ ...item })), expressScroll: this.expressScroll } : {}),
            notes: [...this.notes],
            completed: this.completed,
            savedAt: now.toISOString(),
            spitzName: this.spitzName,
            talksSeen: [...this.talksSeen],
            ...(Object.keys(this.galleryScores).length ? { galleryScores: { ...this.galleryScores } } : {}),
        };
    }

    loadFrom(d: SaveData): void {
        this.holidayWalk = false;
        this.levelId = d.levelId;
        // Удалённые экраны в старых сохранениях ведут на площадь.
        const destination = (screen: string) => {
            return ['post', 'sorting', 'press', 'rink', 'pond', 'annex', 'river', 'west', 'east'].includes(screen) ? 'square' : screen;
        };
        this.screenId = d.levelId === 'SQUARE' && d.screenId ? destination(d.screenId) : d.screenId;
        this.flags = { ...d.flags };
        this.visitedScreens = Array.isArray(d.visitedScreens)
            ? [...new Set(d.visitedScreens.filter(key => typeof key === 'string')
                .map(key => key.startsWith('SQUARE.') ? 'SQUARE.' + destination(key.slice(7)) : key))]
            : previousVisits(flag => this.hasFlag(flag));
        this.inventory = [...d.inventory];
        this.parts = [...d.parts];
        this.clues = [...d.clues];
        const available = records(this);
        this.expressBoard = restoreLayout(d.expressBoard, available);
        this.expressScroll = clampPan(this.expressBoard, Number.isFinite(d.expressScroll) ? d.expressScroll! : 0);
        this.expressThreads = [];
        if (Array.isArray(d.expressThreads)) {
            for (const pair of d.expressThreads) {
                if (!Array.isArray(pair) || pair.length !== 2) continue;
                const [a, b] = pair;
                if (a !== b && available.includes(a) && available.includes(b)) this.expressThreads.push([a, b]);
            }
        }
        this.notes = [...d.notes];
        this.completed = d.completed;
        this.spitzName = d.spitzName;
        this.talksSeen = [...d.talksSeen];
        this.galleryScores = { ...d.galleryScores };
    }

    /** Back to the very beginning: home, nothing collected. */
    reset(): void {
        this.holidayWalk = false;
        this.levelId = 'HOME';
        this.screenId = null;
        this.visitedScreens = [];
        this.flags = {};
        this.inventory = [];
        this.parts = [];
        this.clues = [];
        this.expressBoard = [];
        this.expressScroll = 0;
        this.expressThreads = [];
        this.notes = [];
        this.completed = false;
        this.spitzName = null;
        this.talksSeen = [];
        this.galleryScores = {};
    }
}
