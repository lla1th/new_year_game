import type { ClueId, CursorKind, Facing, FlagId, ItemId, LevelId, NoteId, PuzzleId, SpeakerId, MoodId } from '../data/types';
import type { TalkResult } from '../data/schemas';
import type { Step } from '../script/types';

export type Pt = [number, number];
export type PolyDef = Pt[];

/** Условие: флаг, отрицание флага, предмет в инвентаре или функция (функции допустимы не везде). */
export type Condition = FlagId | { not: FlagId } | { hasItem: ItemId } | ((g: ScreenGame) => boolean);

export type HighlightMode =
    | 'glow' | 'none'
    | { contour: 'click' | PolyDef }
    | { arrow: Pt; dir: 'up' | 'down' | 'left' | 'right' };

export interface HighlightSpec {
    hover?: HighlightMode; hint?: HighlightMode; tap?: HighlightMode;
    style?: { color?: string; outline?: string; width?: number };
    /** Режим для всех триггеров, у которых нет своего. */ mode?: HighlightMode;
    when?: Condition;
    /** Подсвечивать вместе с этими объектами (слои одного предмета). */
    with?: string[];
}

export interface SpriteSpec {
    /** Имя спрайта для катсцен, если отличается от имени объекта. */ name?: string;
    texture: string; anim?: string; ambient?: string; speaker?: SpeakerId; canTurn?: boolean; route?: string[]; rotation?: number;
}

export interface BoxOrShape {
    size?: Pt; offset?: Pt;
    shape?: PolyDef; absolute?: boolean;
}

export interface ObjectState {
    when: Condition;
    at?: Pt; scale?: number; flip?: boolean; visible?: boolean; name?: string;
    sprite?: Partial<SpriteSpec>;
    click?: BoxOrShape; approach?: { at: Pt; face: Facing };
}

export type ExitSide = 'left' | 'right' | 'up' | 'down';
export interface ExitTarget { district: LevelId; screen?: string }

export interface SceneObjectDef {
    at: Pt; scale?: number; flip?: boolean; depthY?: number;
    sprite?: SpriteSpec;
    states?: ObjectState[];
    frozen?: { until: FlagId; thawed?: string };
    click?: BoxOrShape;
    approach?: { at: Pt; face: Facing };
    blocker?: BoxOrShape;
    cursor?: CursorKind;
    /** Переход; `when` — стрелка выхода и курсор только пока условие истинно. */
    exit?: { to: ExitTarget | ((g: ScreenGame) => ExitTarget); side: ExitSide; when?: Condition };
    highlight?: HighlightSpec;
    supported?: boolean;
    enabledIf?: FlagId; hiddenIf?: FlagId;
    onUse?: (g: ScreenGame) => Promise<unknown>;
    onInspect?: (g: ScreenGame) => Promise<void>;
    onItem?: Partial<Record<ItemId, (g: ScreenGame) => Promise<void>>>;
}

/** Разговор жителей между собой мимоходом: реплики идут по очереди, пока оба в кадре. */
export interface BanterDef { when: FlagId; lines: [sprite: string, key: string][] }

export interface ScreenDef {
    id: string; district: LevelId;
    background: string; pixelArt?: boolean; width?: 1920 | 2880 | 3240 | 3456 | 3840 | 4320 | 4800;
    /** Левая граница вырезки полноразмерной панорамы в пикселях. */
    backgroundOffsetX?: number;
    footsteps: 'snow' | 'floor' | 'metal'; music: string;
    backgroundIf?: { flag: FlagId; key: string };
    depthScale?: { stops: [number, number][]; zone?: PolyDef };
    walkable: PolyDef[];
    /** Основания реквизита, не привязанные к объектам. */
    blockers?: PolyDef[];
    /** Основания, которые мешают ходить, пока не взведён флаг `blockersUntil` (запертые ворота, ограждение). */
    closedBlockers?: PolyDef[]; blockersUntil?: FlagId;
    points: Record<string, Pt>;
    arrivals?: Record<string, { ksyusha: Pt; spitz: Pt }>;
    banter?: BanterDef[];
    onEnter?: (g: ScreenGame) => Promise<void>;
    objects: Record<string, SceneObjectDef>;
}

/** API действий (спека §5.4): обёртка над ScriptContext. */
export interface ScreenGame {
    has(flag: FlagId): boolean; set(flag: FlagId): void; clear(flag: FlagId): void;
    hasSpace(): boolean; hasItem(item: ItemId): boolean; give(item: ItemId): void; giveOnce(item: ItemId): boolean; take(item: ItemId): void;
    count(item: ItemId): number; hasClue(id: ClueId): boolean; clue(id: ClueId): void; hasNote(id: NoteId): boolean;
    spitzName(): 1 | 2 | null;
    say(speaker: SpeakerId, key: string, mood?: MoodId): Promise<void>;
    dialog(id: string): Promise<void>;
    walkTo(target: string | Pt): Promise<void>;
    face(dir: Facing): void;
    play(anim: string): Promise<void>;
    cutscene(name: string): Promise<void>;
    sfx(name: string, pan?: -1 | 0 | 1): void;
    wait(ms: number): Promise<void>;
    goto(district: LevelId, screen?: string): Promise<void>;
    openPuzzle(id: PuzzleId): Promise<boolean>;
    openTalk(id: string): Promise<TalkResult>;
    note(id: NoteId): Promise<void>;
    checkpoint(): void;
    chooseName(): Promise<void>;
    notebookArrive(): Promise<void>;
    highlight(object: string, mode: HighlightMode, opts?: { until?: FlagId }): void;
    unhighlight(object: string): void;
    /** Реплика «не подходит» (общая для неподходящего предмета). */
    wrongItem(): Promise<void>;
    /** Исполнить старый массив шагов. */
    run(steps: Step[]): Promise<void>;
}
