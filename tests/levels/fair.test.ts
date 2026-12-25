import { test, expect } from 'vitest';
import { harness, checkLevelData, readJson, ru } from './harness';
import { FAIR } from '../../src/game/levels/FAIR';
import { SQUARE } from '../../src/game/levels/SQUARE';
import { screenMap } from '../../src/game/script/screenMap';
import { NavGrid } from '../../src/game/nav/NavGrid';
import { isFrozen } from '../../src/game/systems/frozen';
import { backgroundFor } from '../../src/game/systems/spriteRules';

test('Ника придерживает какао до освобождения места и не дублирует ключ из саней', async () => {
  const h = harness(FAIR);
  h.state.setFlag('FAIR_LIT');
  h.state.inventory = ['ITEM_CORK', 'ITEM_HOOK', 'ITEM_BUCKET_SNOW', 'ITEM_STAR', 'ITEM_CANE'];
  await h.enter('entrance');
  await h.click('nika');
  expect(h.state.hasItem('ITEM_SLEIGH_KEY')).toBe(true);
  expect(h.state.hasItem('ITEM_COCOA')).toBe(false);
  expect(h.log).toContain('say:ksyusha:common.pickup_inventory_full');
  h.state.removeItem('ITEM_SLEIGH_KEY');
  h.state.setFlag('SLEIGH_MOVED');
  await h.click('nika');
  expect(h.state.itemCount('ITEM_COCOA')).toBe(1);
  expect(h.state.hasItem('ITEM_SLEIGH_KEY')).toBe(false);
});

async function playAct2() {
  const sq = harness(SQUARE); await sq.enter();
  await sq.click('bench');
  await sq.inspect('bench');
  expect(sq.log.at(-1)).toBe('say:ksyusha:square.bench.empty');
  await sq.click('to_bar'); await sq.enter();
  await sq.click('hmurych');
  await sq.click('to_square');
  await sq.use('snowman', 'ITEM_CORK');
  await sq.inspect('snowman');
  expect(sq.log.at(-1)).toBe('say:ksyusha:square.snowman.cork.inspect');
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
  await h.click('lever');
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
  await h.click('to_backyard');
  await h.inspect('generator');
  expect(h.log.at(-1)).toBe('say:ksyusha:fair.generator.running');
  await h.inspect('hook');
  expect(h.log.at(-1)).toBe('say:ksyusha:fair.hook.gone');
  await h.click('to_entrance');
  await h.inspect('cocoa_bar');
  expect(h.log.at(-1)).toBe('say:ksyusha:fair.cocoa_bar.lit');
});

test('недорешённый P-GEN: лампочки остаются в генераторе, свет не включается', async () => {
  const sq = harness(SQUARE);
  const h = harness(FAIR, { puzzles: { 'P-GEN': false } });
  for (const i of ['ITEM_BULB', 'ITEM_BULB', 'ITEM_BULB'] as const) h.state.addItem(i);
  h.state.setFlag('FAIR_SHED_DUG');
  await h.enter('backyard');
  await h.inspect('generator');
  expect(h.log.at(-1)).toBe('say:ksyusha:fair.generator.inspect');
  await h.use('generator', 'ITEM_BULB');
  expect(h.state.hasFlag('FAIR_BULBS_IN')).toBe(true);
  expect(h.state.hasFlag('FAIR_LIT')).toBe(false);
  await h.inspect('generator');
  expect(h.log.at(-1)).toBe('say:ksyusha:fair.generator.bulbs');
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

test('Ника отвечает на предметы только после оттаивания и оставляет ключ у Ксюши', async () => {
  const h = harness(FAIR);
  h.state.addItem('ITEM_SLEIGH_KEY');
  for (const item of ['ITEM_SHOVEL', 'ITEM_BULB', 'ITEM_SLEIGH_KEY'] as const) {
    await h.use('nika', item);
    expect(h.log.at(-1)).toBe('say:ksyusha:fair.nika.frozen');
  }
  h.state.setFlag('FAIR_LIT');
  await h.use('nika', 'ITEM_SLEIGH_KEY');
  expect(h.log.at(-1)).toBe('say:nika:fair.nika.keep_sleigh_key');
  expect(h.state.hasItem('ITEM_SLEIGH_KEY')).toBe(true);
});

test('тексты, хотспоты, точки ярмарки согласованы', () => checkLevelData(FAIR, expect));

test('за Блеском закрыт весь проход под павильоном, снаружи можно подойти к шару', () => {
  const map = screenMap(FAIR.screens.entrance, readJson);
  const nav = new NavGrid(map.walkable, map.blockers, 16, map.widthPx);
  for (const x of [1384, 1584, 1784]) {
    expect(nav.isWalkable({ x, y: 808 })).toBe(false);
  }

  const left = { x: 1300, y: 832 };
  const right = { x: 1840, y: 832 };
  const approach = map.hotspots.find(h => h.id === 'blesk_hung')!.approach!;
  expect(nav.findPath(left, approach).at(-1)).toEqual(approach);
  const route = nav.findPath(left, right);
  expect(route.at(-1)).toEqual(right);
  expect(route.some(point => point.y > 912)).toBe(true);
});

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

test('карусель и сцена: до света — осмотр, после — катание и спектакль', async () => {
  const h = harness(FAIR);
  await h.enter('entrance');
  await h.click('carousel');
  expect(h.log.at(-1)).toBe('say:ksyusha:fair.carousel.inspect');
  h.setScreen('backyard');
  await h.click('stage');
  expect(h.log.at(-1)).toBe('say:ksyusha:fair.stage.inspect');
  expect(h.log.some(l => l.startsWith('cutscene:'))).toBe(false);

  h.state.setFlag('FAIR_LIT');
  await h.click('stage');
  expect(h.log).toContain('cutscene:fair_puppet_show');
  expect(h.state.hasFlag('FAIR_SHOW_SEEN')).toBe(true);
  await h.click('stage');
  expect(h.log.at(-1)).toBe('cutscene:fair_puppet_show_short');
  h.setScreen('entrance');
  await h.click('carousel');
  await h.click('carousel');
  expect(h.log.filter(l => l === 'cutscene:fair_carousel_ride')).toHaveLength(2);
  for (const guest of ['guest1', 'guest2']) {
    await h.click(guest);
    expect(h.log.at(-1)).toMatch(new RegExp(`fair\\.${guest}\\.talk$`));
  }
});

test('подписи катания и спектакля есть в текстах', () => {
  for (const n of [1, 2, 3]) for (const line of [1, 2]) expect(ru[`fair.carousel.ride.${n}.${line}`]).toBeTruthy();
  for (const n of [1, 2, 3, 4, 5]) expect(ru[`fair.show.${n}`]).toBeTruthy();
  for (const n of [1, 2]) expect(ru[`fair.show.again.${n}`]).toBeTruthy();
});
