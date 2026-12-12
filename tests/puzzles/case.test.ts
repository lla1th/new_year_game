import { canPlace, fanPosition, HAND_SIZE, panRange, positionAt, STEP } from '../../src/puzzles/logic/expressLayout';
import { test, expect } from 'vitest';
import { noteFor, questionsFor, TOPICS } from '../../src/puzzles/logic/case';
import { CONNECTIONS, records, toggleThread, isCaseProven } from '../../src/puzzles/logic/expressBoard';
import { GameStateModel } from '../../src/state/GameStateModel';

test('вопросы открывает находка, показания открывает только ответ нужного пассажира', () => {
  for (const topic of TOPICS) {
    const state = new GameStateModel();
    expect(questionsFor(state, topic.who)).toEqual([]);
    state.addClue(topic.clue);
    for (const { who } of TOPICS) expect(questionsFor(state, who)).toEqual(who === topic.who ? [topic] : []);
    // На доске только карточки, которые участвуют в нитях; остальные находки остаются для допроса.
    const onBoard = CONNECTIONS.some(edge => (edge.pair as readonly string[]).includes(topic.clue));
    expect(records(state)).toEqual(onBoard ? [topic.clue] : []);
    state.setFlag(topic.flag);
    expect(records(state)).toContain(topic.record);
  }
});

test('раскладка сохраняется, сбрасывается и не нужна в старом сохранении', () => {
  const state = new GameStateModel();
  const old = state.toSaveData();
  state.addClue('CLUE_STAIN');
  state.addClue('CLUE_TEA');
  expect(toggleThread(state.expressThreads, 'CLUE_STAIN', 'CLUE_TEA')).toBe(true);
  state.expressBoard = [{ id: 'CLUE_STAIN', x: -821, y: -64 }, { id: 'CLUE_TEA', x: 1743, y: 121 }];
  state.expressScroll = 1401;
  const save = state.toSaveData();
  state.reset();
  expect(state.expressBoard).toEqual([]);
  state.loadFrom(save);
  expect(state.expressBoard).toEqual(save.expressBoard);
  expect(state.expressScroll).toBe(1401);
  expect(state.expressThreads).toEqual([['CLUE_STAIN', 'CLUE_TEA']]);
  expect(isCaseProven(state)).toBe(false);
  expect(toggleThread(state.expressThreads, 'CLUE_TEA', 'CLUE_STAIN')).toBe(false);
  expect(state.expressThreads).toEqual([]);
  state.loadFrom(old);
  expect(state.expressBoard).toEqual([]);
});

test('записка по роду обвинённого', () => {
  expect(noteFor('fifa')).toBe('NOTE_M2F');
  expect(noteFor('peacock')).toBe('NOTE_M2');
});

test('дополнительные вопросы относятся только к собственным находкам пассажира', () => {
  const state = new GameStateModel();
  state.addClue('CLUE_WATCH_CASE');
  state.addClue('CLUE_WET_TRACKS');
  state.addClue('CLUE_CRACKER');
  state.addClue('CLUE_CRY_STATEMENT');
  state.addClue('CLUE_TEA_ORDER');
  const expected = {
    fifa: 'CLUE_WATCH_CASE', plombir: 'CLUE_WET_TRACKS', ledenchik: 'CLUE_CRACKER',
    peacock: 'CLUE_CRY_STATEMENT', samovarova: 'CLUE_TEA_ORDER',
  };
  for (const { who } of TOPICS) {
    expect(questionsFor(state, who).map(q => q.clue)).toEqual([expected[who]]);
  }
});

test('раскладка из сохранения не раскрывает чужие показания и ненайденные предметы', () => {
  const state = new GameStateModel();
  state.addClue('CLUE_TEA');
  state.loadFrom({
    ...state.toSaveData(),
    expressBoard: ['POUR', 'CLUE_TEA', 'CLUE_TEA', 'CLUE_CRACKER', 'TIME_STOPPED'],
    expressThreads: [['POUR', 'CLUE_TEA']],
  });
  expect(state.expressBoard).toEqual([{ id: 'CLUE_TEA', x: -140, y: -198 }]);
  expect(state.expressThreads).toEqual([]);
});

test('доска растёт в обе стороны, сохраняет произвольные координаты и не даёт закрыть другую запись', () => {
  const pos = positionAt({ x: 113, y: -67 }, STEP);
  expect(pos).toEqual({ x: STEP + 113, y: -67 });
  const cards = [{ id: 'CLUE_TEA' as const, ...pos }, { id: 'CLUE_STAIN' as const, x: -1130, y: 80 }];
  expect(panRange(cards)).toEqual({ left: -2 * STEP, right: 2 * STEP });
  expect(canPlace(cards, { id: 'CLUE_HOTDOG', ...pos })).toBe(false);
  expect(canPlace(cards, { id: 'CLUE_TEA', ...pos })).toBe(true);
  expect(canPlace(cards, { id: 'CLUE_HOTDOG', ...pos, y: 61 })).toBe(true);
});

test('бумажки расходятся веером от центра, одиночная запись стоит прямо', () => {
  expect(fanPosition(0, 1)).toEqual({ x: 0, y: 12, angle: 0 });
  const a = fanPosition(0, HAND_SIZE), b = fanPosition(HAND_SIZE - 1, HAND_SIZE);
  expect(a.x).toBe(-b.x);
  expect(a.angle).toBe(-b.angle);
  expect(a.y).toBeGreaterThan(fanPosition(2, HAND_SIZE).y);
});
