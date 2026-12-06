import { test, expect } from 'vitest';
import { harness, checkLevelData, readJson } from './harness';
import { FACTORY } from '../../src/game/levels/FACTORY';
import { SQUARE } from '../../src/game/levels/SQUARE';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';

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

test('акт 3 целиком: Пряня, Кондитер, вентиль, склад, мешки, билет и дорога на вокзал', async () => {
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
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(false);
  expect(h.state.hasItem('ITEM_TRAIN_TICKET')).toBe(false);
  await h.click('to_hall');
  await h.click('konditer_calm');
  expect(h.log).toContain('puzzle:P-BAKE');
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(true);
  expect(h.log).toContain('say:konditer:factory.konditer.ticket');
  expect(h.state.hasItem('ITEM_TRAIN_TICKET')).toBe(true);

  await h.click('to_square');
  expect(h.log).toContain('goto:SQUARE:sleigh');
  h.state.setFlag('FACTORY_PRYANYA_RODE');
  await h.click('to_square');
  expect(h.log).toContain('goto:SQUARE:');
  expect(h.log.some(l => l.startsWith('goto:STATION'))).toBe(false);
});

test('мешки до вентиля: Кондитер ждёт глазурь и пробную партию', async () => {
  const h = inHall(); h.state.setFlag('FACTORY_STORAGE_OPEN'); h.state.setFlag('FACTORY_RECONCILED'); h.state.addItem('ITEM_VALVE');
  await h.enter('storage');
  await h.click('sacks');
  expect(h.state.hasFlag('FACTORY_SACKS_DONE')).toBe(true);
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(false);
  h.setScreen('hall');
  await h.click('konditer_calm');
  expect(h.log).not.toContain('puzzle:P-BAKE');
  await h.use('vat', 'ITEM_VALVE');
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(false);
  await h.click('konditer_calm');
  expect(h.log).toContain('puzzle:P-BAKE');
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(true);
});

test('до обоих ремонтов Кондитер называет и сахар, и глазурь', async () => {
  const h = inHall();
  h.state.setFlag('FACTORY_RECONCILED');
  await h.enter();
  await h.click('konditer_calm');
  expect(h.log).toContain('say:konditer:factory.need.both');
  expect(h.log).not.toContain('puzzle:P-BAKE');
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

test('закрытую пробную партию можно открыть снова без расхода материалов', async () => {
  const puzzles = { 'P-BAKE': false };
  const h = harness(FACTORY, { puzzles });
  for (const flag of ['FACTORY_RECONCILED', 'FACTORY_SACKS_DONE', 'FACTORY_VALVE_ON'] as const) h.state.setFlag(flag);
  await h.enter();
  await h.click('konditer_calm');
  expect(h.state.hasItem('ITEM_TRAIN_TICKET')).toBe(false);
  puzzles['P-BAKE'] = true;
  await h.click('konditer_calm');
  expect(h.state.hasItem('ITEM_TRAIN_TICKET')).toBe(true);
  await h.click('konditer_calm');
  expect(h.log.filter(entry => entry === 'puzzle:P-BAKE')).toHaveLength(2);
});

test('в сохранении с готовым цехом Кондитер выдаёт билет без пробной партии', async () => {
  const h = harness(FACTORY);
  h.state.setFlag('FACTORY_RECONCILED');
  h.state.setFlag('FACTORY_DONE');
  await h.enter();
  await h.click('konditer_calm');
  expect(h.state.hasItem('ITEM_TRAIN_TICKET')).toBe(true);
  expect(h.log).not.toContain('puzzle:P-BAKE');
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

test('Лёха находится в ресторане экспресса, а не в цеху', () => {
  const factory = parseTiledMap(readJson('assets/maps/factory_hall.json'));
  const dining = parseTiledMap(readJson('assets/maps/train_dining.json'));
  expect(factory.sprites.map(s => s.name)).not.toContain('lekha');
  expect(dining.sprites.map(s => s.name)).toContain('lekha');
});

test('тексты, хотспоты, точки фабрики согласованы', () => checkLevelData(FACTORY, expect));
