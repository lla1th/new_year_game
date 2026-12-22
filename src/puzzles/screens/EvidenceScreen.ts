import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { UI_GOLD } from '../../ui/canvasTheme';
import { puzzleButton, puzzleLabel } from './puzzleStyle';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { questionsFor, topicStatus, type SuspectId, type Question } from '../logic/case';

const t = (k: string) => getGameData()?.texts.t(k) ?? k;

export class EvidenceScreen extends OverlayScreen {
    constructor(private readonly who: SuspectId) { super(); }
    private busy = false;

    create(container: GameObjects.Container): void {
        const { state } = this.services;
        const touch = this.mobile;
        const name = getGameData()?.texts.name(this.who) ?? this.who;
        container.add(puzzleLabel(this.scene, 0, touch ? -360 : -315, name, touch ? 48 : 42, { color: UI_GOLD }));
        const topics = questionsFor(state, this.who);
        // Главного вопроса ещё нет — подсказываем, что сделать раньше.
        const status = topicStatus(state, this.who);
        if (status !== 'open') {
            const y = topics.length ? (touch ? -190 + topics.length * 198 : -145 + topics.length * 155) : 0;
            container.add(puzzleLabel(this.scene, 0, y, t(status === 'early' ? 'express.ask.early' : `express.ask.search.${this.who}`),
                touch ? 38 : 30, { wordWrap: { width: touch ? 1240 : 900 } }));
        }
        topics.forEach((topic, i) => {
            const key = 'record' in topic ? topic.record : topic.clue;
            const y = touch ? -220 + i * 198 : -190 + i * 155;
            const done = 'flag' in topic ? state.hasFlag(topic.flag) : state.hasSeenTalk(key);
            container.add(puzzleLabel(this.scene, 0, y, (done ? '✓ ' : '') + t(`clue.${topic.clue}.title`), touch ? 36 : 24, { color: UI_GOLD, wordWrap: { width: 1220 } }));
            puzzleButton(container, 0, y + (touch ? 82 : 60), touch ? 1250 : 930, touch ? 112 : 68, t(`express.question.${key}`), touch ? 35 : 27,
                `ask-card-${topic.clue}`, () => void this.ask(topic));
        });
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
