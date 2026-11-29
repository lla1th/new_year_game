import type { CharactersFile } from './schemas';
import type { MoodId, SpeakerId } from './types';

/**
 * Путь портрета (относительно assets/) для говорящего.
 * Порядок: портрет реакции → обычный портрет → undefined (тогда UI рисует заглушку).
 */
export function resolvePortrait (c: CharactersFile, speaker: SpeakerId, mood?: MoodId): string | undefined {
    if (mood) {
        const m = c.moods?.[speaker]?.[mood];
        if (m) return m;
    }
    return c.portraits[speaker];
}
