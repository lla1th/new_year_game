import { FrostScreen } from '../puzzles/screens/FrostScreen';
import { GALLERY_CABINET, GalleryScreen } from '../puzzles/screens/GalleryScreen';
import { GameStateModel } from '../state/GameStateModel';
import { loadArcadeGalleryScores, saveArcadeGalleryScores } from '../state/SaveService';
import { getAudio } from './audio/AudioManager';
import { startOverlay } from './controller';
import type { ArcadePuzzle } from './data/puzzles';
import { createScreen } from './scenes/OverlayScene';

export function createArcade () {
    let endlessFrost: FrostScreen | null = null;

    return function openArcadePuzzle (puzzle: ArcadePuzzle, onClose: () => void): (() => void) | null {
        const gallery = puzzle === 'X1-GALLERY';
        const screen = puzzle === 'P-FROST' ? (endlessFrost ??= new FrostScreen(true))
            : gallery ? new GalleryScreen(true) : createScreen(puzzle);
        if (!screen) return null;
        const state = new GameStateModel();
        if (gallery) state.galleryScores = loadArcadeGalleryScores();
        const opened = startOverlay({
            screen,
            bgKey: gallery ? GALLERY_CABINET : undefined,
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
