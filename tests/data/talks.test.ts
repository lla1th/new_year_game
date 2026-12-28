import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import type { DialogsFile, TalksFile } from '../../src/game/data/schemas';
import { DISTRICT_ORDER, FLAG_IDS } from '../../src/game/data/types';
import { availableTopics } from '../../src/game/talk/topics';
import { GameStateModel } from '../../src/state/GameStateModel';

const read = <T>(p: string): T => JSON.parse(readFileSync(new URL(`../../public/data/${p}`, import.meta.url), 'utf8')) as T;
const ru = read<Record<string, string>>('texts/ru.json');
const dialogs = read<DialogsFile>('dialogs.json');
const talks = read<TalksFile>('talks.json');

describe('talks', () => {
  test('до разгадки маршрут не выдаёт имя, а вывод не требует необязательных находок', () => {
    expect(ru['deduce.route.instruction']).not.toMatch(/Василис/);
    expect(ru['chapel.snail.riddle.2']).not.toMatch(/шерст|сундук/i);
    expect(ru['deduce_done.0b']).toMatch(/склад.*ёлк.*перрон.*ворот/i);
    expect(ru['deduce_done.2']).not.toMatch(/шерст|костюм/i);
    expect(ru['deduce_done.2']).toMatch(/Василис/);
  });

  test('рассказ о замысле Василисы остаётся за ней, даже если рисунки пропущены', () => {
    expect(ru['notebook.diary.cage.text']).not.toMatch(/выгон|корон|героин/i);
    expect(ru['cave_talk.2']).not.toMatch(/ярмарк|костюм|табличк/i);
    expect(dialogs.cave_talk).toContainEqual({ speaker: 'vasilisa', key: 'cave_talk.3b' });
    expect(ru['cave_pictures_read.2']).not.toMatch(/каждое утро/);
  });

  test('every topic points to an existing dialog and has a menu text', () => {
    for (const [id, def] of Object.entries(talks)) for (const t of def.topics) {
      expect(ru[t.menuKey], `${id}.${t.id}`).toBeDefined();
      if (!t.hint && !t.evidence) expect(dialogs[t.dialog!], `${id}.${t.id}`).toBeDefined();
      else expect(t.dialog).toBeUndefined();
    }
    expect(ru['talk.bye']).toBe('Ладно, пока');
  });
  test('the spitz is always available to talk to', () => {
    expect(Object.keys(talks)).toContain('spitz');
  });
  test('шпиц не обсуждает убийство после вердикта и не ждёт полуночи после боя Часов', () => {
    const state = new GameStateModel();
    state.levelId = 'STATION';
    state.setFlag('EXPRESS_ENTERED');
    state.setFlag('FACTORY_DONE');
    const topics = () => availableTopics(talks.spitz, 'spitz', state).map(t => t.id);
    expect(topics()).toContain('murder');
    expect(topics()).toContain('tradition');
    state.setFlag('EXPRESS_VERDICT');
    expect(topics()).not.toContain('murder');
    state.setFlag('MIDNIGHT');
    expect(topics()).not.toContain('tradition');
    expect(topics()).toContain('midnight');
  });
  test('разговоры о поездке Пряни появляются после поездки, даже если цех закончен раньше', () => {
    const state = new GameStateModel();
    state.levelId = 'FACTORY';
    state.setFlag('FACTORY_RECONCILED');
    state.setFlag('FACTORY_DONE');
    const spitzTopics = () => availableTopics(talks.spitz, 'spitz', state).map(t => t.id);
    const penguinTopics = () => availableTopics(talks.penguin, 'penguin', state).map(t => t.id);
    expect(spitzTopics()).not.toContain('sleigh');
    expect(penguinTopics()).not.toContain('factory');
    state.setFlag('FACTORY_PRYANYA_RODE');
    expect(spitzTopics()).toContain('sleigh');
    expect(penguinTopics()).toContain('factory');
  });
  test('every talk dialog line has a text and a speaker; flags are known', () => {
    for (const def of Object.values(talks)) for (const t of def.topics) {
      for (const f of [t.when, t.unless].flat()) if (f) expect(FLAG_IDS).toContain(f);
      for (const l of t.level ?? []) expect(DISTRICT_ORDER).toContain(l);
      for (const l of t.dialog ? dialogs[t.dialog] : []) {
        expect(ru[l.key], l.key).toBeDefined();
        expect(l.speaker).toBeTruthy();
      }
    }
  });
  test('the spitz has the hint topic, and {spitz} in texts is resolved to {name.spitz}', () => {
    expect(talks.spitz.topics.some(t => t.hint)).toBe(true);
    for (const [k, v] of Object.entries(ru)) if (k.startsWith('talk.')) expect(v, k).not.toContain('{spitz}');
  });
  test('chat topics are one-off and the menu has a label for them', () => {
    expect(ru['talk.chat.menu']).toBeDefined();
    for (const def of Object.values(talks)) for (const t of def.topics) if (t.chat) expect(t.once).toBe(true);
  });
  test('the spitz has something to say about the current district at each stage', () => {
    const stages: [typeof DISTRICT_ORDER[number], string[], string][] = [
      ['CHAPEL', ['HOME_SPITZ_FREED', 'HOME_NAME_CHOSEN', 'HOME_LEFT', 'CHAPEL_BRIEFED'], 'tower'],
      ['SQUARE', ['SQUARE_REACHED'], 'square'],
      ['FAIR', [], 'fair_dark'],
      ['FAIR', ['FAIR_LIT'], 'record'],
      ['FACTORY', [], 'factory_smell'],
      ['STATION', ['FACTORY_DONE'], 'station'],
      ['STATION', ['EXPRESS_ENTERED'], 'murder'],
      ['STATION', ['EXPRESS_SOLVED'], 'hotdog'],
      ['SQUARE', ['SQUARE_STAR_LIT'], 'theory'],
      ['FOREST', ['DEDUCED'], 'forest'],
      ['SQUARE', ['CAVE_DONE', 'MIDNIGHT'], 'midnight'],
    ];
    const s = new GameStateModel();
    for (const [level, flags, topic] of stages) {
      for (const f of flags) s.setFlag(f as typeof FLAG_IDS[number]);
      s.levelId = level;
      const ids = availableTopics(talks.spitz, 'spitz', s).map(t => t.id);
      expect(ids, `${level} ${flags.join(',')}`).toContain(topic);
      expect(ids.at(-1)).toBe('next');
    }
  });
});
