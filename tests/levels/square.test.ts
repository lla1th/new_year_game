import { test, expect } from 'vitest';
import { harness, checkLevelData, readJson } from './harness';
import { SQUARE } from '../../src/game/levels/SQUARE';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';
import { isFrozen } from '../../src/game/systems/frozen';
import { isSpriteShown } from '../../src/game/systems/spriteRules';

test('первый вход: SQUARE_REACHED и записка М1 один раз', async () => {
  const h = harness(SQUARE);
  await h.enter(); await h.enter();
  expect(h.log.filter(l => l === 'note:NOTE_M1')).toHaveLength(1);
  expect(h.state.hasFlag('SQUARE_REACHED')).toBe(true);
});

test('Света замёрзшая до SVETA_THAWED', () => {
  const map = parseTiledMap(readJson(SQUARE.screens.square.map));
  const sveta = map.sprites.find(s => s.name === 'sveta')!;
  expect(isFrozen(sveta, () => false)).toBe(true);
  expect(isFrozen(sveta, f => f === 'SVETA_THAWED')).toBe(false);
});

test('Ксюша вешает возвращённую звезду и узнаёт рассказ Светы', async () => {
  const map = parseTiledMap(readJson(SQUARE.screens.square.map));
  const star = map.sprites.find(s => s.name === 'tree_star')!;
  const h = harness(SQUARE);
  await h.enter();
  const visible = () => isSpriteShown(star, f => h.state.hasFlag(f));
  expect(visible()).toBe(false);

  h.state.addItem('ITEM_STAR');
  await h.click('sveta');                      // на площади Света ведёт на экран под ёлкой
  expect(h.screen).toBe('tree');
  await h.use('sveta', 'ITEM_STAR');
  expect(h.state.hasItem('ITEM_STAR')).toBe(false);
  expect(h.state.hasFlag('SVETA_THAWED')).toBe(true);
  expect(visible()).toBe(true);
  expect(h.state.clues).toContain('CLUE_SVETA');
  expect(h.log.slice(-9)).toEqual([
    'say:ksyusha:square.star.returned', 'say:sveta:square.sveta.let_ksyusha',
    'walkTo:star_ladder_start', 'cutscene:ksyusha_hang_star',
    'walkTo:star_ladder_clear',
    'say:sveta:square.sveta.story', 'say:sveta:square.sveta.ribbon', 'say:ksyusha:square.sveta.tower', 'checkpoint',
  ]);
  await h.click('sveta');
  expect(h.log.filter(line => line === 'cutscene:ksyusha_hang_star')).toHaveLength(1);
});

test('Ксюша может применить звезду к ёлке после оттаивания Светы', async () => {
  const h = harness(SQUARE);
  await h.enter('tree');
  h.state.setFlag('SVETA_THAWED');
  h.state.addItem('ITEM_STAR');
  await h.use('tree', 'ITEM_STAR');
  expect(h.log).toContain('cutscene:ksyusha_hang_star');
  expect(h.log).not.toContain('say:ksyusha:square.star.returned');
  expect(h.state.hasFlag('SQUARE_STAR_LIT')).toBe(true);
});

test('пробка берётся один раз', async () => {
  const h = harness(SQUARE); await h.enter();
  await h.click('bench'); await h.click('bench');
  expect(h.state.itemCount('ITEM_CORK')).toBe(1);
});

test('рыжий волос можно записать до экспресса, а после признания осмотр меняется', async () => {
  const h = harness(SQUARE);
  await h.enter('tree');
  await h.inspect('star_hair');
  expect(h.state.hasClue('CLUE_STAR_HAIR')).toBe(true);
  expect(h.state.hasClue('CLUE_SVETA')).toBe(false);
  expect(h.log).toContain('say:ksyusha:square.star_hair.inspect');

  h.state.setFlag('EXPRESS_SOLVED');
  await h.click('star_hair');
  expect(h.state.clues).toEqual(['CLUE_STAR_HAIR']);
  expect(h.log.at(-1)).toBe('say:ksyusha:square.star_hair.solved');
  expect(h.log.filter(line => line === 'checkpoint')).toHaveLength(1);
});

test('снеговик берёт пробку-нос: отдаёт лампочку и лопату один раз', async () => {
  const h = harness(SQUARE); await h.enter(); await h.click('bench');
  await h.use('snowman', 'ITEM_CORK');
  expect(h.state.hasItem('ITEM_CORK')).toBe(false);
  expect(h.state.hasFlag('FAIR_SNOWMAN_NOSE')).toBe(true);
  expect(h.state.itemCount('ITEM_BULB')).toBe(1);
  expect(h.state.hasItem('ITEM_SHOVEL')).toBe(true);
  await h.click('snowman');
  expect(h.state.itemCount('ITEM_BULB')).toBe(1);
});

test('переулок к фабрике закрыт до SLEIGH_MOVED', async () => {
  const h = harness(SQUARE); await h.enter();
  await h.click('to_factory');
  expect(h.log.some(l => l.startsWith('goto:FACTORY'))).toBe(false);
  h.state.setFlag('SLEIGH_MOVED');
  await h.click('to_factory');
  expect(h.log).toContain('goto:FACTORY:');
});

test('поездка Пряни случается в переулке после примирения и только один раз', async () => {
  const h = harness(SQUARE);
  await h.enter('sleigh');
  expect(h.log).not.toContain('cutscene:pryanya_sleigh_ride');

  h.state.setFlag('SLEIGH_MOVED');
  h.state.setFlag('FACTORY_RECONCILED');
  await h.enter('sleigh');
  expect(h.state.hasFlag('FACTORY_PRYANYA_RODE')).toBe(true);
  h.setScreen('square');
  await h.click('to_factory');
  expect(h.screen).toBe('sleigh');
  await h.enter('sleigh');
  expect(h.log.filter(line => line === 'cutscene:pryanya_sleigh_ride')).toHaveLength(1);
});

test('дорога с площади на вокзал открывается после восстановления фабрики', async () => {
  const h = harness(SQUARE);
  await h.enter();
  await h.click('to_station');
  expect(h.log).toContain('say:ksyusha:square.to_station.locked');
  expect(h.log).not.toContain('goto:STATION:');

  h.state.setFlag('FACTORY_DONE');
  await h.click('to_station');
  expect(h.log).toContain('goto:STATION:');
});

test('выходы: ярмарка, Часовня, дом; ворота закрыты', async () => {
  const h = harness(SQUARE); await h.enter();
  await h.click('to_fair'); await h.click('to_chapel'); await h.click('to_home'); await h.click('gate');
  expect(h.log).toEqual(expect.arrayContaining(['goto:FAIR:', 'goto:CHAPEL:', 'goto:HOME:street']));
  expect(h.log.some(l => l.startsWith('goto:FOREST'))).toBe(false);
});

test('тексты, хотспоты и точки площади согласованы', () => checkLevelData(SQUARE, expect));
