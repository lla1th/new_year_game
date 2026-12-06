import type { NoteId } from '../data/types';
import { SHADOW_FLAGS, shadowCount } from '../systems/shadowSightings';
import type { GameStateModel } from '../../state/GameStateModel';

export function noteText(id: NoteId, state: GameStateModel, translate: (key: string) => string): string {
    const body = translate(`note.${id}`);
    return id === 'NOTE_M5' && shadowCount(state) === SHADOW_FLAGS.length
        ? `${body}\n\n${translate('shadow.postscript')}`
        : body;
}
