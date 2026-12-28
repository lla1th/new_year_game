import { test, expect } from 'vitest';
import { harness, checkLevelData, ru, dialogs, readJson } from './harness';
import { HOME } from '../../src/game/levels/HOME';
import { CHAPEL } from '../../src/game/levels/CHAPEL';
import { earnedIds } from '../../src/game/achievements/achievements';
import { screenMap } from '../../src/game/script/screenMap';
import { hitTestHotspots } from '../../src/game/systems/hotspots';

test('у мандарина и блокнота отдельные зоны подбора', () => {
  const { hotspots } = screenMap(HOME.screens.apartment, readJson);
  const hit = (x: number, y: number) => hitTestHotspots(hotspots, { x, y }, () => false)?.id;
  expect(hit(942, 686)).toBeUndefined();
  expect(hit(1009, 702)).toBeUndefined();
  expect(hit(1040, 675)).toBe('table_tangerine');
  expect(hit(1132, 694)).toBe('table');
});

test('пролог: клик по блокноту не подбирает мандарин, колбаса выманивает шпица', async () => {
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
  const intro = h.log.indexOf('dialog:home_intro_a');
  expect(intro).toBeGreaterThanOrEqual(0);
  expect(h.log[intro + 1]).toBe('chooseName');
  expect(dialogs.home_intro_a.at(-1)).toMatchObject({ speaker: 'ksyusha', key: 'home.intro.pick_name' });
  await h.click('door');
  expect(h.state.hasFlag('HOME_LEFT')).toBe(true);
  expect(h.log).toContain('goto:HOME:street');

  await h.click('table_tangerine');
  expect(h.state.hasItem('ITEM_TANGERINE')).toBe(false);
  await h.click('to_apartment');
  expect(h.screen).toBe('apartment');
  const { hotspots } = screenMap(HOME.screens.apartment, readJson);
  expect(hitTestHotspots(hotspots, { x: 1040, y: 675 }, f => h.state.hasFlag(f))).toBe(null);
  await h.click('table_tangerine');
  expect(h.state.hasItem('ITEM_TANGERINE')).toBe(false);
});

test('мандарин можно взять один раз и применить к дивану для ачивки', async () => {
  const h = harness(HOME);
  await h.enter();
  await h.click('table_tangerine');
  await h.click('table_tangerine');
  expect(h.count('ITEM_TANGERINE')).toBe(1);
  expect(h.state.hasFlag('HOME_NOTEBOOK_GOT')).toBe(false);
  await h.use('sofa', 'ITEM_TANGERINE');
  expect(h.count('ITEM_TANGERINE')).toBe(0);
  expect(earnedIds(h.state)).toContain('tangerine');
  await h.click('table_tangerine');
  expect(h.count('ITEM_TANGERINE')).toBe(0);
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

test('до встречи с Улиткой Ксюша ещё не слышала о Василисе', () => {
  for (const [key, text] of Object.entries(ru)) {
    if (/^(home\.|talk\.spitz\.home\.|notebook\.diary\.home\.|(?:hint|goal)\.HOME_)/.test(key)) {
      expect(text, key).not.toMatch(/Василис/i);
    }
  }
});

test('после мандарина и колбасы можно познакомиться со шпицем и только потом взять блокнот', async () => {
  const h = harness(HOME);
  await h.enter();
  await h.click('table_tangerine');
  await h.use('sofa', 'ITEM_TANGERINE');
  await h.click('fridge');
  await h.use('sofa', 'ITEM_SAUSAGE');
  expect(h.log.at(h.log.indexOf('dialog:home_intro_a') - 1)).toBe('say:ksyusha:home.sofa.surprise');
  await h.click('table');
  expect(h.log.at(-1)).toBe('say:ksyusha:home.table.notebook');
  await h.click('door');
  expect(h.log).toContain('goto:HOME:street');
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

test('дома осмотр работает без лупы', async () => {
  const h = harness(HOME);
  await h.inspect('table');
  expect(h.state.hasFlag('HOME_NOTEBOOK_GOT')).toBe(false);
  expect(h.log.at(-1)).toBe('say:ksyusha:home.table.notebook.inspect');
  await h.click('wall_clock');
  expect(h.log.at(-1)).toBe('say:ksyusha:home.wall_clock.inspect');
  await h.click('fridge');
  expect(h.state.hasItem('ITEM_SAUSAGE')).toBe(true);
  await h.click('fridge');
  expect(h.log.at(-1)).toBe('say:ksyusha:home.fridge.inspect');
  expect(h.log).not.toContain('say:ksyusha:common.needLoupe');
});

test('лупа нужна в башне, но не на улице у дома и не в зале Часовни', async () => {
  const street = harness(HOME);
  street.setScreen('street');
  await street.inspect('to_square');
  expect(street.log).not.toContain('say:ksyusha:common.needLoupe');
  const chapel = harness(CHAPEL);
  await chapel.inspect('bench');
  expect(chapel.log).not.toContain('say:ksyusha:common.needLoupe');
  chapel.setScreen('tower');
  await chapel.inspect('gap');
  expect(chapel.log.at(-1)).toBe('say:ksyusha:common.needLoupe');
});

test('неиспользованный мандарин Ксюша съедает сама, когда шпиц выманен', async () => {
  const h = harness(HOME);
  await h.enter();
  await h.click('table_tangerine');
  await h.click('fridge');
  await h.use('sofa', 'ITEM_SAUSAGE');
  expect(h.count('ITEM_TANGERINE')).toBe(0);
  expect(h.state.hasFlag('HOME_TANGERINE_EATEN')).toBe(true);
  expect(h.log).toContain('say:ksyusha:home.sofa.tangerine.leftover');
  expect(ru['home.sofa.tangerine.leftover']).toBeTruthy();
});
