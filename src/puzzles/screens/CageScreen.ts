import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';

const t = (k: string) => getGameData()?.texts.t(k) ?? k;
const BTN = { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#3e2723', backgroundColor: '#f3e9d2', padding: { x: 16, y: 12 } };

/**
 * P-CAGE: эпизод за шпица (`docs/QUESTS.md` §3). Ксюша заперта в золотой клетке.
 * 1) обнюхать прутья — царапины когтей, один прут шатается; 2) потянуть прут — не хватает сил;
 * 3) гавкнуть на Тика и Така — они в панике раскачивают Маятник, прут выскакивает.
 */
export class CageScreen extends OverlayScreen {
    private stage = 0;   // 0 — ничего не найдено, 1 — царапины найдены, 2 — прут пробован, 3 — свобода
    private busy = false;
    private cage: GameObjects.Image | null = null;
    private loose: GameObjects.Image | null = null;

    isSolved(): boolean { return this.stage >= 3; }

    create(container: GameObjects.Container): void {
        const s = this.scene;
        container.add(s.add.text(0, -360, t('chapel.cage.title'), { fontFamily: 'Georgia, serif', fontSize: '36px', color: '#ffffff' }).setOrigin(0.5));
        const has = (k: string) => s.textures.exists(k);
        if (has('prop_golden_cage_closed')) { this.cage = s.add.image(-300, -20, 'prop_golden_cage_closed').setScale(0.6); container.add(this.cage); }
        if (has('prop_cage_bar_loose')) { this.loose = s.add.image(-300, -20, 'prop_cage_bar_loose').setScale(0.6).setVisible(this.stage >= 1); container.add(this.loose); }
        if (has('tik')) container.add(s.add.image(280, -150, 'tik').setScale(0.4));
        if (has('tak')) container.add(s.add.image(440, -150, 'tak').setScale(0.4));
        if (has('pendulum')) container.add(s.add.image(360, 90, 'pendulum').setScale(0.5));
        const acts: [string, string, () => Promise<void>][] = [
            ['sniff', t('chapel.cage.act.sniff'), () => this.sniff()],
            ['tug', t('chapel.cage.act.tug'), () => this.tug()],
            ['bark', t('chapel.cage.act.bark'), () => this.bark()],
        ];
        acts.forEach(([id, label, fn], i) => {
            const b = s.add.text(-380 + i * 380, 300, label, { ...BTN, fixedWidth: 340, align: 'center' }).setOrigin(0.5)
                .setInteractive({ useHandCursor: true }).setName(`cage-${id}`);
            b.on('pointerdown', () => { void this.guard(fn); });
            container.add(b);
        });
    }

    private async guard(fn: () => Promise<void>): Promise<void> {
        if (this.busy || this.stage >= 3) return;
        this.busy = true;
        try { await fn(); } finally { this.busy = false; }
    }

    private async sniff(): Promise<void> {
        if (this.stage === 0) {
            this.stage = 1; this.loose?.setVisible(true);
            await this.services.say('spitz', 'chapel.cage.scratch');
            await this.services.say('ksyusha', 'chapel.cage.ksyusha_scratch');
        } else await this.services.say('spitz', 'chapel.cage.sniff_again');
    }

    private async tug(): Promise<void> {
        if (this.stage === 0) { await this.services.say('ksyusha', 'chapel.cage.order_look'); return; }
        if (this.stage === 1) { this.stage = 2; await this.services.say('spitz', 'chapel.cage.tug_weak'); await this.services.say('ksyusha', 'chapel.cage.ksyusha_scare'); }
        else await this.services.say('spitz', 'chapel.cage.tug_weak');
    }

    private async bark(): Promise<void> {
        if (this.stage < 2) { await this.services.say('ksyusha', this.stage === 0 ? 'chapel.cage.order_look' : 'chapel.cage.order_tug'); return; }
        this.services.sfx('sfx_spitz_bark');
        await this.services.say('tik', 'chapel.cage.tik_panic');
        await this.services.say('tak', 'chapel.cage.tak_panic');
        this.services.sfx('sfx_crate_hit');
        this.stage = 3; this.loose?.setVisible(false);
        this.services.progress();
        this.scene.time.delayedCall(500, () => this.solve());
    }
}
