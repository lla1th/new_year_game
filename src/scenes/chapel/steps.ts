import type { ScreenGame } from '../../game/scene/types';

/** Озарение: сверить показания и собрать улики, ведущие к Василисе и городским воротам. */
export async function deduce(g: ScreenGame): Promise<void> {
  if (!await g.openPuzzle('P-DEDUCE')) return;
  await g.dialog('deduce_done');
  g.set('DEDUCED');
  g.checkpoint();
}

/** Эпизод за шпица идёт на втором этаже башни (клетка падает с крюка); отсюда его и возобновляют. */
export async function cageEpisode(g: ScreenGame): Promise<void> {
  if (!await g.openPuzzle('P-CAGE')) return;
  // SpitzEpisode возвращает успех после внутреннего отпирания и выхода Ксюши.
  g.set('CAGE_DONE');
  g.clue('CLUE_CAGE');
  g.checkpoint();
  await g.dialog('chapel_cage_free');
  await deduce(g);
}
