import { test, expect } from 'vitest';
import { availableTopics, talkKey, topicMarksSeen } from '../../src/game/talk/topics';
import { GameStateModel } from '../../src/state/GameStateModel';
import type { TalkDef } from '../../src/game/data/schemas';

const def: TalkDef = { speaker: 'nika', topics: [
  { id: 'fair', menuKey: 'k1', dialog: 'd1', unless: 'FAIR_LIT' },
  { id: 'cat', menuKey: 'k2', dialog: 'd2', when: 'FAIR_LIT', once: true },
  { id: 'cocoa', menuKey: 'k3', dialog: 'd3', when: 'SLEIGH_MOVED' },
] };

test('filters by flag and once (districts do not gate topics)', () => {
  const s = new GameStateModel(); s.levelId = 'FACTORY';
  expect(availableTopics(def, 'nika', s).map(t => t.id)).toEqual(['fair']);
  s.setFlag('FAIR_LIT');
  expect(availableTopics(def, 'nika', s).map(t => t.id)).toEqual(['cat']);
  s.setFlag('SLEIGH_MOVED'); s.markTalkSeen('nika.cat');
  expect(availableTopics(def, 'nika', s).map(t => t.id)).toEqual(['cocoa']);
});
test('a once topic stays hidden after a save / load round trip', () => {
  const s = new GameStateModel(); s.setFlag('FAIR_LIT'); s.markTalkSeen(talkKey('nika', 'cat'));
  const t = new GameStateModel(); t.loadFrom(s.toSaveData());
  expect(availableTopics(def, 'nika', t).map(x => x.id)).not.toContain('cat');
});
test('no topics → empty list (menu shows only «Ладно, пока»)', () => {
  const s = new GameStateModel(); s.setFlag('FAIR_LIT');
  const only: TalkDef = { speaker: 'nika', topics: [def.topics[0]] };
  expect(availableTopics(only, 'nika', s)).toEqual([]);
  expect(availableTopics({ speaker: 'nika', topics: [] }, 'nika', s)).toEqual([]);
});

test('hint and plain topics are never marked as seen', () => {
  expect(topicMarksSeen({ id: 'next', menuKey: 'k', hint: true })).toBe(false);
  expect(topicMarksSeen({ id: 'clock', menuKey: 'k', dialog: 'd' })).toBe(false);
  expect(topicMarksSeen({ id: 'hat', menuKey: 'k', dialog: 'd', once: true })).toBe(true);
});
