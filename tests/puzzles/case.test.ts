import { canPlace, HAND_SIZE, handPosition, panRange, positionAt, STEP } from '../../src/puzzles/logic/expressLayout';
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { noteFor, questionsFor, SUSPECT_IDS, TOPICS } from '../../src/puzzles/logic/case';
import { activeRecords, CASE_CLUES, CONNECTIONS, findConnection, records, stageOf, STAGES, toggleThread, isCaseProven, versionAgainst, VERSIONS, visitsOpen } from '../../src/puzzles/logic/expressBoard';
import { VISITS } from '../../src/puzzles/logic/visits';
import { ALL_CLUE_IDS } from '../../src/game/data/types';
import { GameStateModel } from '../../src/state/GameStateModel';

test('главный вопрос открывает сама находка, показание — только ответ', () => {
  for (const topic of TOPICS) {
    const main = (state: GameStateModel) => questionsFor(state, topic.who).filter(q => 'record' in q);
    const state = new GameStateModel();
    expect(main(state)).toEqual([]);
    state.addClue(topic.clue);
    expect(main(state)).toEqual([topic]);
    expect(records(state)).not.toContain(topic.record);
    state.setFlag(topic.flag);
    expect(records(state)).toContain(topic.record);
  }
});

/** Проходит дело так, как это может сделать игрок: только открытые вопросы и доступные пары. */
function solve(state: GameStateModel): string[] {
  const path: string[] = [];
  state.setFlag('EXP_GROMOV_BOOK');
  for (let turn = 0; turn < 60 && !isCaseProven(state); turn++) {
    const topic = TOPICS.find(q => !state.hasFlag(q.flag) && questionsFor(state, q.who).includes(q));
    if (topic) { state.setFlag(topic.flag); path.push(topic.who); continue; }
    if (state.hasFlag('EXP_FIFA_CONFESSED')) state.addClue('CLUE_SNOWFLAKE');
    if (visitsOpen(state)) { state.setFlag('EXPRESS_VISITS_DONE'); path.push('visits'); continue; }
    const edge = CONNECTIONS.find(e => !state.hasFlag(e.flag) && findConnection(state, ...e.pair) === e);
    if (!edge) throw new Error(`тупик на шаге ${stageOf(f => state.hasFlag(f))}`);
    for (const node of edge.pair) expect(activeRecords(state)).toContain(node);
    state.setFlag(edge.flag);
  }
  return path;
}

test('дело проходится, даже если все находки собраны заранее', () => {
  const state = new GameStateModel();
  for (const clue of CASE_CLUES) if (clue !== 'CLUE_SNOWFLAKE') state.addClue(clue);
  expect(solve(state)).toEqual(['samovarova', 'peacock', 'plombir', 'ledenchik', 'fifa', 'visits']);
  expect(isCaseProven(state)).toBe(true);
  expect(activeRecords(state)).toEqual([]);
});

test('каждую улику можно обсудить, а снимок доступен обоим собеседникам независимо', () => {
  for (const clue of CASE_CLUES) {
    const state = new GameStateModel();
    state.addClue(clue);
    const topics = SUSPECT_IDS.flatMap(id => questionsFor(state, id));
    expect(topics.length, clue).toBeGreaterThan(0);
    expect(topics.every(q => q.clue === clue)).toBe(true);
    if (clue === 'CLUE_SNAPSHOT') {
      state.markTalkSeen(clue);
      expect(questionsFor(state, 'plombir')).toHaveLength(1);
      expect(questionsFor(state, 'ledenchik')).toContain(TOPICS.find(t => t.who === 'ledenchik'));
    }
  }
});

test('порядок вопросов следует за находками, без приоритета главной улики', () => {
  const state = new GameStateModel();
  state.addClue('CLUE_SLIPPERS');
  state.addClue('CLUE_SANDAL');
  expect(questionsFor(state, 'plombir').map(q => q.clue)).toEqual(['CLUE_SLIPPERS', 'CLUE_SANDAL']);
});

test('можно начать с Фифы и пройти допросы и связи в обратном порядке', () => {
  const state = new GameStateModel();
  for (const q of [...TOPICS].reverse()) {
    state.addClue(q.clue);
    expect(questionsFor(state, q.who)).toContain(q);
    state.setFlag(q.flag);
  }
  for (const clue of CASE_CLUES) state.addClue(clue);
  for (const edge of [...CONNECTIONS].reverse()) {
    if (edge.after) continue;
    expect(findConnection(state, ...edge.pair)).toBe(edge);
    for (const node of edge.pair) expect(activeRecords(state)).toContain(node);
    state.setFlag(edge.flag);
  }
  expect(solve(state)).toEqual(['visits']);
  expect(isCaseProven(state)).toBe(true);
});

test('старое сохранение с частью нитей доводится до конца', () => {
  const state = new GameStateModel();
  for (const clue of CASE_CLUES) state.addClue(clue);
  for (const flag of ['EXPRESS_LINK_TIME', 'EXPRESS_LINK_FROZEN', 'EXPRESS_LINK_THEFT', 'EXP_FIFA_CONFESSED'] as const) state.setFlag(flag);
  solve(state);
  expect(isCaseProven(state)).toBe(true);
});

test('обвинить можно только по собранной версии и до оправдания', () => {
  const state = new GameStateModel();
  for (const clue of CASE_CLUES) state.addClue(clue);
  for (const { who, flag, refutedBy, pair } of VERSIONS) {
    expect(findConnection(state, ...pair)?.flag).toBe(flag);
    expect(versionAgainst(state, pair[1])).toBeUndefined();
    state.setFlag(flag);
    expect(versionAgainst(state, pair[1])).toBe(who);
    state.setFlag(refutedBy);
    expect(versionAgainst(state, pair[1])).toBeUndefined();
  }
});

test('у каждого вывода и показания есть тексты', () => {
  const ru = JSON.parse(readFileSync('public/data/texts/ru.json', 'utf8')) as Record<string, string>;
  const keys = [
    ...CONNECTIONS.flatMap(e => [`express.link.${e.conclusion}.result`, `express.link.${e.conclusion}.lekha`, ...e.witness ? [`express.link.${e.conclusion}.witness`] : []]),
    ...VERSIONS.flatMap(e => [`express.link.${e.conclusion}.result`, `express.link.${e.conclusion}.lekha`]),
    ...[...STAGES.map(s => s.id), 'done'].flatMap(id => [`express.stage.${id}`, `hint.EXPRESS_SOLVED.${id}`]),
    ...VISITS.flatMap(v => [`express.visits.card.${v}`, `express.visits.fact.${v}`]),
    ...['incomplete', 'photo', 'tracks', 'grumble', 'teapot'].map(r => `express.visits.wrong.${r}`),
    ...CASE_CLUES.flatMap(c => [`express.board.card.${c}`, `express.board.source.${c}`, `express.review.${c}`, `express.find.${c}`]),
    ...SUSPECT_IDS.flatMap(id => {
      const state = new GameStateModel();
      ALL_CLUE_IDS.forEach(c => state.addClue(c));
      return questionsFor(state, id).flatMap(q => {
        const key = 'record' in q ? q.record : q.clue;
        return [`express.question.${key}`, `express.answer.${key}`, `clue.${q.clue}.title`];
      });
    }),
  ];
  expect(keys.filter(key => !ru[key])).toEqual([]);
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
  expect(state.expressBoard).toEqual([{ id: 'CLUE_TEA', x: -140, y: -186 }]);
  expect(state.expressThreads).toEqual([]);
});

test('доска растёт в обе стороны, сохраняет произвольные координаты и не даёт закрыть другую запись', () => {
  const pos = positionAt({ x: 113, y: -67 }, STEP);
  expect(pos).toEqual({ x: STEP + 113, y: -67 });
  const cards = [{ id: 'CLUE_TEA' as const, ...pos }, { id: 'CLUE_STAIN' as const, x: -1130, y: 80 }];
  expect(panRange(cards)).toEqual({ left: -2 * STEP, right: 2 * STEP });
  expect(canPlace(cards, { id: 'CLUE_HOTDOG', ...pos })).toBe(false);
  expect(canPlace(cards, { id: 'CLUE_TEA', ...pos })).toBe(true);
  expect(canPlace(cards, { id: 'CLUE_HOTDOG', ...pos, y: 86 })).toBe(true);
});

test('записи лежат рядами по три, не заходят друг на друга, одиночная — посередине', () => {
  expect(handPosition(0, 1).x).toBeCloseTo(0);
  const cards = Array.from({ length: HAND_SIZE }, (_, i) => handPosition(i, HAND_SIZE));
  expect(cards[0].x).toBe(-cards[2].x);
  cards.forEach((a, i) => cards.slice(i + 1).forEach(b =>
    expect(Math.abs(a.x - b.x) >= 440 || Math.abs(a.y - b.y) >= 295).toBe(true)));
});
