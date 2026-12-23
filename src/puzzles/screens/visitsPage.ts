import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { UI_FONT } from '../../ui/canvasTheme';
import { puzzleButton } from './puzzleStyle';
import { toggleVisit, VISIT_CARDS, VISITS, type Visit } from '../logic/visits';

const INK = '#39231a';
const t = (key: string) => getGameData()?.texts.t(key) ?? key;

export type VisitOrder = (Visit | undefined)[];

interface VisitsPage {
    order: VisitOrder;
    /** Порядок хранит доска, чтобы карточки остались на местах после возврата к нитям. */
    change: (order: VisitOrder) => void;
    message: (value: string) => void;
    submit: () => void;
}

/** Страница доски «Кто когда заходил»: пять карточек и пять мест по порядку. Начало координат — середина сцены. */
export function drawVisits(layer: GameObjects.Container, page: VisitsPage): void {
    const { scene } = layer;
    const pitch = 300;
    const width = pitch - 20;
    const height = 190;
    const text = (x: number, y: number, value: string, size: number, room: number, color = INK) => {
        const line = scene.add.text(x, y, value, {
            fontFamily: UI_FONT, fontSize: `${size}px`, color, align: 'center', wordWrap: { width: room },
        }).setOrigin(0.5);
        layer.add(line);
        return line;
    };
    const card = (x: number, y: number, name: string, press: () => void) => {
        const paper = scene.add.rectangle(x, y, width, height, 0xfff3d6).setName(name)
            .setStrokeStyle(2, 0xb78a52).setInteractive({ cursor: 'var(--cursor-action)' });
        paper.on('pointerdown', press);
        layer.add(paper);
        return { paper, caption: text(x, y, '', 32, width - 20, INK) };
    };
    let order = page.order;
    let shown: Visit | undefined;
    const press = (visit: Visit | undefined) => {
        if (!visit) return;
        order = toggleVisit(order, visit);
        shown = visit;
        page.change(order);
        refresh();
    };

    text(0, -52, t('express.visits.title'), 34, 1100, INK).setFontStyle('bold');
    const slotY = -182;
    const trayY = 84;
    const x = (i: number) => (i - 2) * pitch;
    const slots = VISITS.map((_, i) => card(x(i), slotY, `visits-slot-${i}`, () => press(order[i])));
    text(x(0), -312, t('express.visits.first'), 30, width, INK);
    text(x(4), -312, t('express.visits.last'), 30, width, INK);
    const tray = VISIT_CARDS.map((visit, i) => ({ visit, ...card(x(i), trayY, `visits-card-${visit}`, () => press(visit)) }));

    puzzleButton(layer, 0, 415, 420, 112, t('express.visits.submit'), 34, 'visits-go', page.submit).setState(true, true);

    const refresh = () => {
        slots.forEach(({ paper, caption }, i) => {
            const visit = order[i];
            caption.setText(visit ? t(`express.visits.card.${visit}`) : String(i + 1));
            paper.setFillStyle(visit ? 0xfff3d6 : 0x5b3413, visit ? 1 : 0.35);
        });
        for (const { visit, paper, caption } of tray) {
            caption.setText(t(`express.visits.card.${visit}`));
            const placed = order.includes(visit);
            for (const part of [paper, caption]) part.setAlpha(placed ? 0.35 : 1);
            paper.setStrokeStyle(shown === visit ? 5 : 2, shown === visit ? 0xf9bd57 : 0xb78a52);
        }
        page.message(shown ? t(`express.visits.fact.${shown}`) : t('express.visits.start'));
    };
    refresh();
}
