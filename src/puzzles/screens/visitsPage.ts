import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { UI_FONT, UI_GOLD } from '../../ui/canvasTheme';
import { puzzleButton } from './puzzleStyle';
import { toggleVisit, VISIT_CARDS, VISITS, type Visit } from '../logic/visits';

const t = (key: string) => getGameData()?.texts.t(key) ?? key;

export type VisitOrder = (Visit | undefined)[];

interface VisitsPage {
    mobile: boolean;
    order: VisitOrder;
    /** Порядок хранит доска, чтобы карточки остались на местах после возврата к нитям. */
    change: (order: VisitOrder) => void;
    submit: () => void;
    back: () => void;
}

/** Страница доски «Кто когда заходил»: пять карточек и пять мест по порядку. Возвращает строку пояснений. */
export function drawVisits(layer: GameObjects.Container, page: VisitsPage): (message: string) => void {
    const { scene } = layer;
    const { mobile } = page;
    const pitch = mobile ? 266 : 222;
    const width = pitch - 16;
    const height = mobile ? 172 : 128;
    const text = (x: number, y: number, value: string, size: number, room: number, color = '#f1dfb8') => {
        const line = scene.add.text(x, y, value, {
            fontFamily: UI_FONT, fontSize: `${size}px`, color, align: 'center', wordWrap: { width: room },
        }).setOrigin(0.5);
        layer.add(line);
        return line;
    };
    const card = (x: number, y: number, name: string, press: () => void) => {
        const paper = scene.add.rectangle(x, y, width, height, 0xf6e6c6).setName(name)
            .setStrokeStyle(2, 0xb78a52).setInteractive({ cursor: 'var(--cursor-action)' });
        paper.on('pointerdown', press);
        layer.add(paper);
        return { paper, caption: text(x, y, '', mobile ? 32 : 24, width - 18, '#39231a') };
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

    text(0, mobile ? -372 : -284, t('express.visits.title'), mobile ? 42 : 30, 1100, UI_GOLD);
    const slotY = mobile ? -210 : -160;
    const trayY = mobile ? 30 : 38;
    const x = (i: number) => (i - 2) * pitch;
    const slots = VISITS.map((_, i) => card(x(i), slotY, `visits-slot-${i}`, () => press(order[i])));
    const captionY = slotY - height / 2 - (mobile ? 24 : 18);
    text(x(0), captionY, t('express.visits.first'), mobile ? 30 : 20, width);
    text(x(4), captionY, t('express.visits.last'), mobile ? 30 : 20, width);
    const tray = VISIT_CARDS.map((visit, i) => ({ visit, ...card(x(i), trayY, `visits-card-${visit}`, () => press(visit)) }));

    layer.add(scene.add.rectangle(0, mobile ? 212 : 196, mobile ? 1330 : 1100, mobile ? 142 : 100, 0x241413, 0.62));
    const message = text(0, mobile ? 212 : 196, '', mobile ? 34 : 24, mobile ? 1280 : 1050);
    const buttonY = mobile ? 355 : 318;
    const buttonHeight = mobile ? 104 : 52;
    puzzleButton(layer, mobile ? -230 : -190, buttonY, mobile ? 420 : 340, buttonHeight, t('express.visits.submit'), 24, 'visits-go', page.submit).setState(true, true);
    puzzleButton(layer, mobile ? 230 : 190, buttonY, mobile ? 420 : 340, buttonHeight, t('express.board.link.back'), 24, 'verdict-back', page.back);

    const refresh = () => {
        slots.forEach(({ paper, caption }, i) => {
            const visit = order[i];
            caption.setText(visit ? t(`express.visits.card.${visit}`) : String(i + 1));
            paper.setFillStyle(visit ? 0xf6e6c6 : 0x9d7a53, visit ? 1 : 0.45);
        });
        for (const { visit, paper, caption } of tray) {
            caption.setText(t(`express.visits.card.${visit}`));
            const placed = order.includes(visit);
            for (const part of [paper, caption]) part.setAlpha(placed ? 0.35 : 1);
            paper.setStrokeStyle(shown === visit ? 5 : 2, shown === visit ? 0xf9bd57 : 0xb78a52);
        }
        message.setText(shown ? t(`express.visits.fact.${shown}`) : t('express.visits.start'));
    };
    refresh();
    return value => { message.setText(value); };
}
