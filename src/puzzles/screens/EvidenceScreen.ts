import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { boxText, INK, zone } from './fullScene';
import { puzzleButton } from './puzzleStyle';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { questionsFor, type SuspectId, type Question } from '../logic/case';

const t = (k: string) => getGameData()?.texts.t(k) ?? k;
const NOTEBOOK = 'pz_ask_notebook';
/** Чистая бумага блокнота (без колец, карандаша и веточки). */
const PAGE = zone(27.5, 71.5, 5, 82);
const NAME_H = 80;

/** Блокнот Ксюши поверх купе того, кого она спрашивает. */
export class EvidenceScreen extends OverlayScreen {
    readonly fullscreen = true;
    readonly bg: string;
    readonly art = [NOTEBOOK];
    constructor(private readonly who: SuspectId) { super(); this.bg = `train_${who}`; }
    private busy = false;

    create(container: GameObjects.Container): void {
        const { state } = this.services;
        const notebook = this.scene.add.image(910, 540, NOTEBOOK);
        container.add([this.scene.add.rectangle(960, 540, 1920, 1080, 0x160d18, .42), notebook.setScale(1040 / notebook.height)]);
        const line = (y: number, height: number, value: string, size: number, bold = false) =>
            boxText(container, { ...PAGE, y, h: height, cy: y + height / 2 }, size, bold ? { ...INK, fontStyle: 'bold' } : INK).set(value);
        line(PAGE.y, NAME_H, getGameData()?.texts.name(this.who) ?? this.who, 50, true);

        const topics = questionsFor(state, this.who);
        const rows = topics.length;
        if (!rows) { line(PAGE.y + NAME_H, 120, t('express.ask.empty'), 36); return; }
        const step = Math.min(250, (PAGE.h - NAME_H) / rows);
        const top = PAGE.y + NAME_H + (PAGE.h - NAME_H - step * rows) / 2;
        topics.forEach((topic, i) => {
            const key = 'record' in topic ? topic.record : topic.clue;
            const y = top + step * i;
            const done = 'flag' in topic ? state.hasFlag(topic.flag) : state.hasSeenTalk(key);
            line(y, 46, (done ? '✓ ' : '') + t(`clue.${topic.clue}.title`), 34);
            puzzleButton(container, PAGE.cx, y + 46 + (step - 54) / 2, PAGE.w, step - 54, t(`express.question.${key}`), 34,
                `ask-card-${topic.clue}`, () => void this.ask(topic));
        });
    }

    private async ask(topic: Question): Promise<void> {
        if (this.busy) return;
        this.busy = true;
        const { state, say, progress, checkpoint } = this.services;
        const key = 'record' in topic ? topic.record : topic.clue;
        const recorded = 'flag' in topic ? state.hasFlag(topic.flag) : state.hasSeenTalk(key);
        try {
            await say('ksyusha', `express.question.${key}`);
            await say(this.who, `express.answer.${key}`);
            if (recorded) { this.solve(); return; }
            if ('flag' in topic) state.setFlag(topic.flag);
            else state.markTalkSeen(key);
            progress();
            checkpoint();
            this.solve();
        } finally { this.busy = false; }
    }
}
