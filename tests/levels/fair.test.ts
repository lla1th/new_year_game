import { test, expect } from 'vitest';
import { harness, checkLevelData, readJson } from './harness';
import { FAIR } from '../../src/game/levels/FAIR';
import { SQUARE } from '../../src/game/levels/SQUARE';
import { screenMap } from '../../src/game/script/screenMap';
import { isFrozen } from '../../src/game/systems/frozen';
import { backgroundFor } from '../../src/game/systems/spriteRules';

async function playAct2() {
  const sq = harness(SQUARE); await sq.enter();
  sq.state.addItem('ITEM_LOUPE');
  await sq.click('bench');
  await sq.use('snowman', 'ITEM_CORK');
  expect(sq.state.itemCount('ITEM_BULB')).toBe(1);
  expect(sq.state.hasItem('ITEM_SHOVEL')).toBe(true);

  const h = harness(FAIR); h.state.loadFrom(sq.state.toSaveData());
  await h.enter('backyard');
  await h.click('generator');                         // сарай завален — генератор недоступен
  expect(h.state.hasFlag('FAIR_BULBS_IN')).toBe(false);
  await h.use('shed', 'ITEM_SHOVEL');
  expect(h.state.hasFlag('FAIR_SHED_DUG')).toBe(true);
  expect(h.state.hasFlag('FAIR_DRIFT_BULB')).toBe(true);   // лампочка нашлась в сугробе
  expect(h.state.hasItem('ITEM_SHOVEL')).toBe(false);
  expect(h.state.itemCount('ITEM_BULB')).toBe(2);
  await h.click('chest');
  expect(h.state.hasClue('CLUE_COSTUME_TAG')).toBe(true);
  expect(h.state.itemCount('ITEM_BULB')).toBe(2);           // сундук лампочку не даёт
  await h.click('chest');
  expect(h.state.itemCount('ITEM_BULB')).toBe(2);
  await h.click('hook');
  expect(h.state.hasItem('ITEM_HOOK')).toBe(true);
  await h.use('generator', 'ITEM_BULB');              // двух мало
  expect(h.state.itemCount('ITEM_BULB')).toBe(2);

  h.setScreen('entrance');
  await h.use('blesk', 'ITEM_HOOK');
  expect(h.state.itemCount('ITEM_BULB')).toBe(3);
  h.setScreen('backyard');
  await h.click('lever');                              // рубильник как рубильник
  expect(h.state.hasClue('CLUE_FUR')).toBe(false);
  await h.use('lever', 'ITEM_LOUPE');
  expect(h.state.hasClue('CLUE_FUR')).toBe(true);
  await h.use('generator', 'ITEM_BULB');
  return h;
}

test('акт 2 целиком: три лампочки, P-GEN, свет, Ника, какао и ключ от саней', async () => {
  const h = await playAct2();
  expect(h.log).toContain('puzzle:P-GEN');
  expect(h.state.itemCount('ITEM_BULB')).toBe(0);
  expect(h.state.hasFlag('FAIR_LIT')).toBe(true);
  expect(h.state.hasItem('ITEM_COCOA')).toBe(true);
  expect(h.state.hasItem('ITEM_SLEIGH_KEY')).toBe(true);
  expect(h.log).toContain('cutscene:fair_lights');
  expect(h.log).toContain('dialog:fair_nika_thaw');
});

test('недорешённый P-GEN: лампочки остаются в генераторе, свет не включается', async () => {
  const sq = harness(SQUARE);
  const h = harness(FAIR, { puzzles: { 'P-GEN': false } });
  for (const i of ['ITEM_BULB', 'ITEM_BULB', 'ITEM_BULB'] as const) h.state.addItem(i);
  h.state.setFlag('FAIR_SHED_DUG');
  await h.enter('backyard');
  await h.use('generator', 'ITEM_BULB');
  expect(h.state.hasFlag('FAIR_BULBS_IN')).toBe(true);
  expect(h.state.hasFlag('FAIR_LIT')).toBe(false);
  await h.click('generator');                         // снова открывает P-GEN без лампочек
  expect(h.log.filter(l => l === 'puzzle:P-GEN')).toHaveLength(2);
  void sq;
});

test('после света: фон со светом и Ника оттаявшая (в т.ч. из сохранения)', () => {
  const map = screenMap(FAIR.screens.entrance, readJson);
  const lit = (f: string) => f === 'FAIR_LIT';
  expect(backgroundFor(map, lit)).toBe('bg_fair_entrance_lit');
  expect(isFrozen(map.sprites.find(s => s.name === 'nika')!, lit)).toBe(false);
  expect(isFrozen(map.sprites.find(s => s.name === 'nika')!, () => false)).toBe(true);
});

test('тексты, хотспоты, точки ярмарки согласованы', () => checkLevelData(FAIR, expect));

test('зазывала открывает тир только после включения огней, повторный вход доступен', async () => {
  const h = harness(FAIR, { puzzles: { 'X1-GALLERY': false } });
  await h.enter('entrance');
  await h.click('vendor');
  expect(h.log).not.toContain('puzzle:X1-GALLERY');
  h.state.setFlag('FAIR_LIT');
  await h.click('vendor');
  await h.click('vendor');
  expect(h.log.filter(entry => entry === 'puzzle:X1-GALLERY')).toHaveLength(2);
});
