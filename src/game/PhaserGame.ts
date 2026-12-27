import { AUTO, Game, Scale, Types, type Sound } from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './data/types';
import { BootScene } from './scenes/BootScene';
import { LevelScene } from './scenes/LevelScene';
import { OverlayScene } from './scenes/OverlayScene';
import { LEVELS } from './levels';
import './cutscenes/prologue';
import './cutscenes/square';
import './cutscenes/fair';
import './cutscenes/squareTricks';
import './cutscenes/factory';
import './cutscenes/express';
import './cutscenes/finale';
import './cutscenes/forest';
import './cutscenes/chapel';
import '../puzzles/screens';
import { isDebug } from './debug';
import { wantsMobileAssets } from './assets/mobile';
import { AudioManager, setAudio, type SoundManagerLike } from './audio/AudioManager';

LevelScene.resolveLevel = id => LEVELS[id];

const config: Types.Core.GameConfig = {
    type: AUTO,
    backgroundColor: '#000000',
    scale: {
        parent: 'game-container',
        mode: Scale.FIT,
        autoCenter: Scale.CENTER_BOTH,
        width: GAME_WIDTH,
        height: GAME_HEIGHT,
    },
    scene: [BootScene, LevelScene, OverlayScene],
};

const StartGame = (parent: string): Game => {
    const game = new Game({
        ...config, scale: { ...config.scale, parent },
        loader: wantsMobileAssets() ? { maxParallelDownloads: 4 } : {},
    });
    const synth = () => {
        const s = game.sound as Partial<Sound.WebAudioSoundManager>;
        return s.context && s.destination ? { ctx: s.context, out: s.destination } : null;
    };
    const audio = new AudioManager(game.sound as unknown as SoundManagerLike, key => game.cache.audio.exists(key), () => performance.now(), synth);
    setAudio(audio);
    if (isDebug()) (window as unknown as { __audio?: AudioManager }).__audio = audio;   // debug-only handle for checks
    if (isDebug()) (window as unknown as { __game?: Game }).__game = game;   // debug-only handle: e2e of the mini-games (no LevelScene in the menu)
    game.events.on('step', () => audio.update());
    game.events.once('destroy', () => setAudio(null));
    return game;
};

export default StartGame;
