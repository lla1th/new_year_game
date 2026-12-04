import { test, expect } from 'vitest';
import { harness, checkLevelData, readJson } from './harness';
import { FACTORY } from '../../src/game/levels/FACTORY';
import { SQUARE } from '../../src/game/levels/SQUARE';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';
import { isFrozen } from '../../src/game/systems/frozen';

test('сани: ключ от саней открывает переулок и остаётся у Ксюши', async () => {
  const h = harness(SQUARE); await h.enter();
  h.state.addItem('ITEM_SLEIGH_KEY');
  await h.click('to_factory');                       // площадь → отдельный экран переулка с санями
  expect(h.log).toContain('goto:SQUARE:sleigh');
  await h.click('to_factory');                       // арка фабрики закрыта санями
  expect(h.log.some(l => l.startsWith('goto:FACTORY'))).toBe(false);
  await h.use('sleigh', 'ITEM_SLEIGH_KEY');
  expect(h.state.hasFlag('SLEIGH_MOVED')).toBe(true);
  expect(h.state.hasItem('ITEM_SLEIGH_KEY')).toBe(true);
  await h.click('to_factory');
  expect(h.log).toContain('goto:FACTORY:');
});

function inHall() {
  const h = harness(FACTORY);
  h.state.addItem('ITEM_COCOA'); h.state.addItem('ITEM_SLEIGH_KEY'); h.state.setFlag('SLEIGH_MOVED');
  return h;
}

test('акт 3 целиком: Пряня, Кондитер, вентиль, склад, мешки, Лёха, ворота', async () => {
  const h = inHall(); await h.enter();
  await h.click('to_storage');                                   // склад заперт
  expect(h.log.some(l => l === 'goto:FACTORY:storage')).toBe(false);

  await h.use('konditer', 'ITEM_SLEIGH_KEY');                         // пока не знает про Пряню — ключ не берёт
  expect(h.state.hasItem('ITEM_SLEIGH_KEY')).toBe(true);
  await h.click('pryanya');
  expect(h.state.hasFlag('FACTORY_PRYANYA_HEARD')).toBe(true);
  await h.use('pryanya', 'ITEM_SLEIGH_KEY');                          // напрямую Пряне — вежливый отказ
  expect(h.state.hasItem('ITEM_SLEIGH_KEY')).toBe(true);
  expect(h.state.hasFlag('FACTORY_RECONCILED')).toBe(false);

  await h.use('konditer', 'ITEM_SLEIGH_KEY');
  expect(h.state.hasItem('ITEM_SLEIGH_KEY')).toBe(false);   // подарок Пряне через Кондитера: ключа больше нет
  expect(h.state.hasFlag('FACTORY_RECONCILED')).toBe(true);
  expect(h.state.hasItem('ITEM_VALVE')).toBe(true);
  expect(h.state.hasItem('ITEM_STORAGE_KEY')).toBe(true);
  expect(h.log).toContain('dialog:factory_reconcile');

  await h.use('vat', 'ITEM_VALVE');
  expect(h.state.hasFlag('FACTORY_VALVE_ON')).toBe(true);
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(false);

  await h.click('to_storage');
  expect(h.log).toContain('goto:FACTORY:storage');
  expect(h.state.hasItem('ITEM_STORAGE_KEY')).toBe(false);
  await h.click('paws');
  expect(h.state.hasClue('CLUE_PAWS')).toBe(true);
  await h.click('sacks');
  expect(h.log).toContain('puzzle:P-SACKS');
  expect(h.state.hasFlag('FACTORY_SACKS_DONE')).toBe(true);
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(true);
  expect(h.log).toContain('dialog:factory_lekha_thaw');

  await h.click('to_square');
  expect(h.log).toContain('goto:SQUARE:sleigh');
  h.state.setFlag('FACTORY_PRYANYA_RODE');
  await h.click('to_square');
  expect(h.log).toContain('goto:SQUARE:');
  expect(h.log.some(l => l.startsWith('goto:STATION'))).toBe(false);
});

test('мешки до вентиля: Лёха ждёт глазурь, вентиль потом завершает акт', async () => {
  const h = inHall(); h.state.setFlag('FACTORY_STORAGE_OPEN'); h.state.addItem('ITEM_VALVE');
  await h.enter('storage');
  await h.click('sacks');
  expect(h.state.hasFlag('FACTORY_SACKS_DONE')).toBe(true);
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(false);
  h.setScreen('hall');
  await h.use('vat', 'ITEM_VALVE');
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(true);
});

test('после двух ошибок в мешках записка М3 — ровно один раз', async () => {
  const h = harness(FACTORY, { puzzles: { 'P-SACKS': false } });
  h.state.setFlag('FACTORY_STORAGE_OPEN');
  await h.enter('storage');
  await h.click('sacks');
  expect(h.log.filter(l => l === 'note:NOTE_M3')).toHaveLength(0);
  h.state.setFlag('FACTORY_SACKS_HELP');                          // экран P-SACKS ставит после 2 ошибок
  await h.click('sacks');
  await h.click('sacks');
  expect(h.log.filter(l => l === 'note:NOTE_M3')).toHaveLength(1);
  expect(h.state.hasFlag('FACTORY_SACKS_DONE')).toBe(false);
});

test('Мармеладыч успокаивается от какао, какао не кончается', async () => {
  const h = inHall(); await h.enter();
  await h.use('marmeladych', 'ITEM_COCOA');
  expect(h.state.hasItem('ITEM_COCOA')).toBe(true);
  expect(h.log).toContain('dialog:factory_marmeladych_cocoa');
  expect(h.state.hasFlag('FACTORY_MARM_COCOA')).toBe(true);
  await h.click('marmeladych_chew');
  expect(h.log).toContain('say:marmeladych:factory.marmeladych_chew.after');
});

test('Лёха замёрзла до FACTORY_DONE', () => {
  const map = parseTiledMap(readJson('assets/maps/factory_hall.json'));
  const lekha = map.sprites.find(s => s.name === 'lekha')!;
  expect(isFrozen(lekha, f => f === 'SLEIGH_MOVED')).toBe(true);
  expect(isFrozen(lekha, f => f === 'FACTORY_DONE')).toBe(false);
});

test('тексты, хотспоты, точки фабрики согласованы', () => checkLevelData(FACTORY, expect));
