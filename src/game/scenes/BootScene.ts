import { Scene } from 'phaser';
import { isDistrictMusic, loadLevelAssets } from '../assets/loadLevelAssets';
import { getGameData } from '../data/gameData';
import { getAudio } from '../audio/AudioManager';

/** Loads the sounds and the menu music (district themes load with their district), then idles until the main menu starts a level (controller.startLevel). */
export class BootScene extends Scene
{
    constructor ()
    {
        super('BootScene');
    }

    create ()
    {
        const manifest = getGameData()?.manifest;
        if (manifest) {
            void loadLevelAssets(this, 'HOME', { entries: manifest.entries.filter(e => e.kind === 'audio' && !isDistrictMusic(e)) })
                .then(() => getAudio()?.refresh());   // the menu music may have been requested before it was loaded
        }
    }
}
