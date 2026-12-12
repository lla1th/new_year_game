import type { MusicId } from './volume';

/**
 * Откуда музыка (все треки — с OpenGameArt). CC-BY требует указать автора: строки выводятся в титрах,
 * подробности — `public/assets/audio/CREDITS.md`. Заменили трек — поправьте строку здесь и там.
 */
export interface MusicCredit { id: MusicId; title: string; author: string; license: 'CC0' | 'CC-BY 3.0' | 'CC-BY 4.0'; url: string }

export const MUSIC_CREDITS: readonly MusicCredit[] = [
    { id: 'mus_menu', title: 'Wintery Loop', author: 'Emma_MA', license: 'CC0', url: 'https://opengameart.org/content/wintery-loop' },
    { id: 'mus_home', title: 'Snowland', author: 'Matthew Pablo', license: 'CC-BY 3.0', url: 'https://opengameart.org/content/snowland-town' },
    { id: 'mus_chapel', title: 'Curious Critters', author: 'Matthew Pablo', license: 'CC-BY 3.0', url: 'https://opengameart.org/content/curious-critters' },
    { id: 'mus_square', title: 'Winter Wonderland', author: 'genaralskar', license: 'CC-BY 4.0', url: 'https://opengameart.org/content/winter-wonderland' },
    { id: 'mus_fair', title: 'Roll Up', author: 'Yubatake', license: 'CC-BY 4.0', url: 'https://opengameart.org/content/roll-up' },
    { id: 'mus_factory', title: 'Shake and Bake', author: 'Matthew Pablo', license: 'CC-BY 3.0', url: 'https://opengameart.org/content/shake-and-bake' },
    { id: 'mus_station', title: 'Deliciously Sour', author: 'Matthew Pablo', license: 'CC-BY 3.0', url: 'https://opengameart.org/content/deliciously-sour' },
    { id: 'mus_express', title: 'Trouble Makers', author: 'Matthew Pablo', license: 'CC-BY 3.0', url: 'https://opengameart.org/content/trouble-makers-coolriff-jazz' },
    { id: 'mus_forest', title: 'Mushroom Dance', author: 'bart', license: 'CC-BY 3.0', url: 'https://opengameart.org/content/mushroom-dance' },
    { id: 'mus_cave', title: 'Crystal Cave', author: 'cynicmusic', license: 'CC0', url: 'https://opengameart.org/content/crystal-cave-song18' },
    { id: 'mus_finale', title: 'Lively Meadow', author: 'Matthew Pablo', license: 'CC-BY 3.0', url: 'https://opengameart.org/content/lively-meadow-victory-fanfare-and-song' },
];
