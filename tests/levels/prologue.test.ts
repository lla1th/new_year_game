import { test, expect } from 'vitest';
import { harness, checkLevelData, ru, dialogs, readJson } from './harness';
import { HOME } from '../../src/game/levels/HOME';
import { CHAPEL } from '../../src/game/levels/CHAPEL';
import { screenMap } from '../../src/game/script/screenMap';
import { hitTestHotspots } from '../../src/game/systems/hotspots';

test('тарелка и мандарин вне зоны подбора блокнота', () => {
  const { hotspots } = screenMap(HOME.screens.apartment, readJson);
  const hit = (x: number, y: number) => hitTestHotspots(hotspots, { x, y }, () => false)?.id;
  expect(hit(942, 686)).toBeUndefined();
  expect(hit(1009, 702)).toBeUndefined();
  expect(hit(1040, 675)).toBeUndefined();
  expect(hit(1132, 694)).toBe('table');
});

test('пролог: со стола берётся только блокнот, колбаса выманивает шпица', async () => {
  const h = harness(HOME); await h.enter();
  expect(h.log).toContain('cutscene:prologue_clock');
  expect(h.state.hasFlag('HOME_NOTEBOOK_GOT')).toBe(false);
  await h.click('table');
  expect(h.state.hasFlag('HOME_NOTEBOOK_GOT')).toBe(true);
  expect(h.state.hasItem('ITEM_TANGERINE')).toBe(false);
  await h.click('table');
  expect(h.state.hasItem('ITEM_TANGERINE')).toBe(false);
  expect(h.state.hasFlag('HOME_SPITZ_FREED')).toBe(false);
  await h.click('door');
  expect(h.log.some(l => l.startsWith('goto:'))).toBe(false);
  await h.click('fridge');
  expect(h.state.hasItem('ITEM_SAUSAGE')).toBe(true);
  await h.use('sofa', 'ITEM_SAUSAGE');
  expect(h.state.hasFlag('HOME_SPITZ_FREED')).toBe(true);
  expect(h.state.hasItem('ITEM_SAUSAGE')).toBe(false);
  expect(h.log).toContain('dialog:home_intro_a');
  expect(h.log).toContain('chooseName');
  await h.click('door');
  expect(h.state.hasFlag('HOME_LEFT')).toBe(true);
  expect(h.log).toContain('goto:HOME:street');
});

test('старое сохранение с мандарином позволяет забрать блокнот со стола', async () => {
  const h = harness(HOME);
  h.state.addItem('ITEM_TANGERINE');
  await h.enter();
  await h.click('table');
  expect(h.state.hasFlag('HOME_NOTEBOOK_GOT')).toBe(true);
  expect(h.state.itemCount('ITEM_TANGERINE')).toBe(1);
});

test('улица: в первый раз катсцена и сразу в Часовню; после брифинга — просто улица', async () => {
  const h = harness(HOME); h.state.setFlag('HOME_LEFT');
  await h.enter('street');
  expect(h.log).toContain('cutscene:prologue_street');
  expect(h.log).toContain('goto:CHAPEL:');
  const g = harness(HOME); g.state.setFlag('HOME_LEFT'); g.state.setFlag('TOWER_CABINET_OPEN');
  await g.enter('street');
  expect(g.log).not.toContain('cutscene:prologue_street');
  await g.click('to_square');
  expect(g.log).toContain('goto:SQUARE:');
});

test('утверждённые реплики стоят дословно', () => {
  const first = dialogs.home_intro_a[0] as { speaker: string; key: string };
  expect([first.speaker, ru[first.key]]).toEqual(['ksyusha', 'Что случилось, собачка?']);
  const brief = dialogs.chapel_brief as { speaker: string; key: string }[];
  expect(ru[brief[0].key]).toBe('Ты Василиса?');
  expect(brief.some(l => l.speaker === 'snail' && ru[l.key] === 'Замарашка, ты привёл Василису? И-и-и вы так похожи!')).toBe(true);
});

test('тексты, диалоги, хотспоты и точки пролога согласованы с картами', () => {
  checkLevelData(HOME, expect);
  checkLevelData(CHAPEL, expect);
});

test('без лупы можно брать вещи, но осмотр в квартире закрыт', async () => {
  const h = harness(HOME);
  await h.inspect('table');
  expect(h.state.hasFlag('HOME_NOTEBOOK_GOT')).toBe(false);
  await h.click('wall_clock');
  await h.click('fridge');
  expect(h.state.hasItem('ITEM_SAUSAGE')).toBe(true);
  await h.click('fridge');
  expect(h.log.filter(line => line === 'say:ksyusha:common.needLoupe')).toHaveLength(3);
  h.state.setFlag('TOWER_LOUPE_GOT');
  await h.click('wall_clock');
  expect(h.log.at(-1)).toBe('say:ksyusha:home.wall_clock.inspect');
});
