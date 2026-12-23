import { BakeScreen } from '../puzzles/screens/BakeScreen';
import { FifteenScreen } from '../puzzles/screens/FifteenScreen';
import { FrostScreen } from '../puzzles/screens/FrostScreen';
import { GalleryScreen } from '../puzzles/screens/GalleryScreen';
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
 * свои картинки (`bg` и `art` экрана) грузятся сами (район в меню не загружен), счёт и рекорды — отдельно от сохранения.
 */
const GAMES: Record<ArcadePuzzle, { screen: () => OverlayScreen }> = {
    'P-FROST': { screen: () => new FrostScreen(true) },
    'X1-GALLERY': { screen: () => new GalleryScreen(true) },
    'P-BAKE': { screen: () => new BakeScreen(true) },
    'P-GEN': { screen: () => new WiresScreen(true) },
    'P-HIDE': { screen: () => new HideScreen(true) },
    'P-LOCK15': { screen: () => new FifteenScreen(Math.random, true) },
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
