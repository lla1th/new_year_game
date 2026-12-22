import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { boxText, INK, zone } from './fullScene';
import { puzzleButton } from './puzzleStyle';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { questionsFor, topicStatus, type SuspectId, type Question } from '../logic/case';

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
        // Главного вопроса ещё нет — подсказываем, что сделать раньше.
        const status = topicStatus(state, this.who);
        const rows = topics.length + (status === 'open' ? 0 : 1);
        const step = Math.min(250, (PAGE.h - NAME_H) / rows);
        const top = PAGE.y + NAME_H + (PAGE.h - NAME_H - step * rows) / 2;
        topics.forEach((topic, i) => {
            const key = 'record' in topic ? topic.record : topic.clue;
            const y = top + step * i;
            const done = 'flag' in topic ? state.hasFlag(topic.flag) : state.hasSeenTalk(key);
            line(y, 56, (done ? '✓ ' : '') + t(`clue.${topic.clue}.title`), 34);
            puzzleButton(container, PAGE.cx, y + 56 + 64, PAGE.w, 124, t(`express.question.${key}`), 34,
                `ask-card-${topic.clue}`, () => void this.ask(topic));
        });
        if (status !== 'open') line(top + step * topics.length, step - 10, t(status === 'early' ? 'express.ask.early' : `express.ask.search.${this.who}`), 36);
    }

    private async ask(topic: Question): Promise<void> {
        if (this.busy) return;
        this.busy = true;
        const { state, say, progress, checkpoint } = this.services;
        const key = 'record' in topic ? topic.record : topic.clue;
        try {
            await say('ksyusha', `express.question.${key}`);
            await say(this.who, `express.answer.${key}`);
            // Вывод Ксюши после ответа, если он есть (беруши: крик Белопера до Брюзгина не дошёл).
            if (getGameData()?.texts.has(`express.after.${key}`)) await say('ksyusha', `express.after.${key}`);
            if ('flag' in topic) state.setFlag(topic.flag);
            else state.markTalkSeen(key);
            progress();
            checkpoint();
            this.solve();
        } finally { this.busy = false; }
    }
}
