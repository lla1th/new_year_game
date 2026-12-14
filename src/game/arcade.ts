import { BakeScreen } from '../puzzles/screens/BakeScreen';
import { FifteenScreen } from '../puzzles/screens/FifteenScreen';
import { FrostScreen } from '../puzzles/screens/FrostScreen';
import { GALLERY_CABINET, GalleryScreen } from '../puzzles/screens/GalleryScreen';
import { HideScreen } from '../puzzles/screens/HideScreen';
import { WiresScreen } from '../puzzles/screens/WiresScreen';
import { GameStateModel } from '../state/GameStateModel';
import { loadArcadeGalleryScores, saveArcadeGalleryScores } from '../state/SaveService';
import { getAudio } from './audio/AudioManager';
import { startOverlay } from './controller';
import type { ArcadePuzzle } from './data/puzzles';
import type { OverlayScreen } from './scenes/OverlayScene';

/**
 * Мини-игры после прохождения (главное меню → «Мини-игры»). Каждая — бесконечный вариант сюжетной головоломки:
 * свой фон крупного плана, картинки грузятся сами (район в меню не загружен), счёт и рекорды — отдельно от сохранения.
 */
const GAMES: Record<ArcadePuzzle, { screen: () => OverlayScreen; bgKey?: string; assets?: readonly string[] }> = {
    'P-FROST': { screen: () => new FrostScreen(true) },
    'X1-GALLERY': { screen: () => new GalleryScreen(true), bgKey: GALLERY_CABINET },
    'P-BAKE': { screen: () => new BakeScreen(true), bgKey: 'close_bake' },
    'P-GEN': { screen: () => new WiresScreen(true), bgKey: 'close_generator' },
    'P-HIDE': { screen: () => new HideScreen(true), bgKey: 'close_hide', assets: ['hide_cookie', 'hide_pryanya_blink', 'hide_pryanya_peek'] },
    'P-LOCK15': { screen: () => new FifteenScreen(Math.random, true), bgKey: 'close_lock15', assets: ['lock15_plate', 'lock15_tile'] },
};

export function createArcade () {
    let endlessFrost: FrostScreen | null = null;   // «Три в ряд» помнит раунд между открытиями

    return function openArcadePuzzle (puzzle: ArcadePuzzle, onClose: () => void): (() => void) | null {
        const game = GAMES[puzzle];
        const gallery = puzzle === 'X1-GALLERY';
        const screen = puzzle === 'P-FROST' ? (endlessFrost ??= new FrostScreen(true)) : game.screen();
        const state = new GameStateModel();
        if (gallery) state.galleryScores = loadArcadeGalleryScores();
        const opened = startOverlay({
            screen,
            bgKey: game.bgKey,
            assets: game.assets,
            services: {
                state,
                progress() {},
                checkpoint() { if (gallery) saveArcadeGalleryScores(state.galleryScores); },
                async say() {},
                async note() {},
                sfx: name => getAudio()?.playSfx(name),
            },
            onFinish: () => screen.scene.events.once('shutdown', onClose),
        });
        return opened ? () => screen.close() : null;
    };
}
