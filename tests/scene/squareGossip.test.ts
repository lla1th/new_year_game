import { describe, expect, test } from 'vitest';
import square from '../../src/scenes/square/square';
import { availableTopics } from '../../src/game/talk/topics';
import { GameStateModel } from '../../src/state/GameStateModel';
import type { ScreenGame } from '../../src/game/scene/types';
import dialogs from '../../public/data/dialogs.json';
import ru from '../../public/data/texts/ru.json';
import talks from '../../public/data/talks.json';
import type { TalksFile } from '../../src/game/data/schemas';

function setup() {
  const state = new GameStateModel();
  const log: string[] = [];
  const g = {
    has: f => state.hasFlag(f),
    set: f => { state.setFlag(f); },
    dialog: async id => { log.push(`dialog:${id}`); },
    openTalk: async id => { log.push(`openTalk:${id}`); },
  } as Pick<ScreenGame, 'has' | 'set' | 'dialog' | 'openTalk'> as ScreenGame;
  return { state, log, use: async (name: 'penguin' | 'crow') => { await square.objects[name].onUse!(g); } };
}

describe('спор Сплетникова и Карины на площади', () => {
  test.each(['penguin', 'crow'] as const)('первый клик (%s) запускает спор, дальше у обоих обычное меню', async first => {
    const { log, use } = setup();
    await use(first);
    expect(log).toEqual(['dialog:square_gossip']);
    await use('penguin'); await use('crow');
    expect(log).toEqual(['dialog:square_gossip', 'openTalk:penguin', 'openTalk:crow']);
  });

  test('ворона улетела на вокзал — пингвин сразу открывает меню', async () => {
    const { state, log, use } = setup();
    state.setFlag('STATION_TURNSTILE_OPEN');
    await use('penguin');
    expect(log).toEqual(['openTalk:penguin']);
  });

  test('в споре говорят трое, и у каждой реплики есть текст', () => {
    const lines = dialogs.square_gossip;
    expect(new Set(lines.map(l => l.speaker))).toEqual(new Set(['penguin', 'crow', 'ksyusha']));
    for (const l of lines) expect((ru as Record<string, string>)[l.key], l.key).toBeTruthy();
  });

  test('темы меню после спора те же', () => {
    const state = new GameStateModel();
    const ids = () => (['penguin', 'crow'] as const).map(k => availableTopics((talks as TalksFile)[k], k, state).map(t => t.id));
    const before = ids();
    state.setFlag('SQUARE_GOSSIP_SEEN');
    expect(ids()).toEqual(before);
  });
});
