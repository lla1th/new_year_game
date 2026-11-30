import { test, expect } from 'vitest';
import { harness, checkLevelData } from './harness';
import { STATION } from '../../src/game/levels/STATION';
import { presentCard } from '../../src/puzzles/logic/case';

const ask = (who: string, flags: string[]) => (id: string, st: import('../../src/state/GameStateModel').GameStateModel) => {
  if (id === `P-ASK-${who.toUpperCase()}`) for (const f of flags) st.setFlag(f as never);
};

test('урна даёт ключ и хот-дог один раз; турникет открывается ключом; поезд — только после турникета', async () => {
  const h = harness(STATION); await h.enter();
  await h.click('train_door');
  expect(h.log.some(l => l.startsWith('goto:STATION:corridor'))).toBe(false);
  await h.click('turnstile');
  expect(h.state.hasFlag('STATION_TURNSTILE_OPEN')).toBe(false);
  await h.click('bin');
  expect(h.state.hasItem('ITEM_TURNSTILE_KEY')).toBe(true);
  expect(h.state.hasClue('CLUE_HOTDOG')).toBe(true);
  await h.click('bin');
  expect(h.log.filter(l => l === 'say:ksyusha:station.bin.nope')).toHaveLength(1);
  await h.use('turnstile', 'ITEM_TURNSTILE_KEY');
  expect(h.state.hasFlag('STATION_TURNSTILE_OPEN')).toBe(true);
  expect(h.state.hasItem('ITEM_TURNSTILE_KEY')).toBe(false);
  await h.click('train_door');
  expect(h.log).toContain('goto:STATION:corridor');
});

test('кетчуп — только когда есть хот-дог', async () => {
  const h = harness(STATION); await h.enter('compartment');
  await h.click('stain');
  expect(h.state.hasClue('CLUE_KETCHUP')).toBe(false);
  h.state.addClue('CLUE_HOTDOG');
  await h.click('stain');
  expect(h.state.hasClue('CLUE_KETCHUP')).toBe(true);
});

test('лупа на Брюзгине: сначала снежинка, потом беруши, потом ничего', async () => {
  const h = harness(STATION); await h.enter('compartment');
  await h.use('bryuzgin', 'ITEM_LOUPE');
  expect(h.state.hasClue('CLUE_SNOWFLAKE')).toBe(true);
  expect(h.state.hasClue('CLUE_EARPLUGS')).toBe(false);
  await h.use('bryuzgin', 'ITEM_LOUPE');
  expect(h.state.hasClue('CLUE_EARPLUGS')).toBe(true);
  await h.use('bryuzgin', 'ITEM_LOUPE');
  expect(h.log).toContain('say:ksyusha:express.loupe.nothing');
});

test('допрос: первый раз отнекивается, потом экран; Фифа после признания показывает часы', async () => {
  const h = harness(STATION, { onPuzzle: ask('fifa', ['EXP_FIFA_CONFESSED']) }); await h.enter('dining');
  await h.use('fifa', 'ITEM_LOUPE');
  expect(h.state.hasClue('CLUE_WATCH_HAT')).toBe(true);
  await h.click('fifa');
  expect(h.log).toContain('dialog:express_ask_fifa');
  expect(h.log).toContain('puzzle:P-ASK-FIFA');
  expect(h.state.hasClue('CLUE_WATCH_STOPPED')).toBe(true);
  await h.click('fifa');
  expect(h.log.filter(l => l === 'dialog:express_ask_fifa')).toHaveLength(1);
  expect(presentCard(h.state, 'fifa', 'CLUE_WATCH_STOPPED')).toBe('clear');
});

test('Пломбир при первом допросе даёт свидетельство против Белопера', async () => {
  const h = harness(STATION); await h.enter('dining');
  await h.click('plombir');
  expect(h.state.hasClue('CLUE_PEACOCK_CRY')).toBe(true);
});

test('верный вердикт: подарки, оттаявший Брюзгин, У5 и звезда; доска закрывается', async () => {
  const h = harness(STATION); await h.enter('dining');
  h.state.addItem('ITEM_COCOA');
  await h.click('board');
  expect(h.log).toContain('puzzle:P-VERDICT');
  for (const d of ['express_verdict', 'express_gifts', 'express_thaw', 'express_fifa_sorry']) expect(h.log).toContain(`dialog:${d}`);
  expect(h.state.hasFlag('EXPRESS_SOLVED')).toBe(true);
  expect(h.state.hasFlag('EXPRESS_BRYUZGIN_THAWED')).toBe(true);
  expect(h.state.hasClue('CLUE_TWO_SPIRITS')).toBe(true);
  expect(h.state.hasItem('ITEM_STAR')).toBe(true);
  expect(h.state.hasItem('ITEM_COCOA')).toBe(true);
  h.setScreen('dining');
  await h.click('board');
  expect(h.log.filter(l => l === 'puzzle:P-VERDICT')).toHaveLength(1);
});

test('неверный вердикт не продвигает сюжет', async () => {
  const h = harness(STATION, { puzzles: { 'P-VERDICT': false } }); await h.enter('dining');
  await h.click('board');
  expect(h.state.hasFlag('EXPRESS_SOLVED')).toBe(false);
  expect(h.state.hasItem('ITEM_STAR')).toBe(false);
});

test('тексты, хотспоты, точки экспресса согласованы', () => checkLevelData(STATION, expect));
