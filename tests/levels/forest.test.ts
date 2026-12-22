import { test, expect } from 'vitest';
import { harness, checkLevelData, ru } from './harness';
import { FOREST } from '../../src/game/levels/FOREST';
import { CAVE } from '../../src/game/levels/CAVE';

test('без зова дороги не ведут', async () => {
  const h = harness(FOREST); await h.enter();
  await h.click('path_right');
  expect(h.log).toContain('say:ksyusha:forest.echo.first');
  expect(h.log.some(l => l.startsWith('goto:FOREST'))).toBe(false);
  expect(h.state.hasFlag('FOREST_FORK_1')).toBe(false);
});

test('зов на развилке 1: эхо отовсюду, дорогу показывают следы — и Ксюша сразу идёт по ней', async () => {
  const h = harness(FOREST); await h.enter();
  await h.click('call');
  expect(h.log).toContain('say:ksyusha:forest.call.everywhere');
  expect(h.log).toContain('puzzle:P-ECHO-1');
  expect(h.log).toContain('sfx:sfx_meow');
  expect(h.log).toContain('anim:snow_right');
  expect(h.log).toContain('say:ksyusha:forest.echo.1');
  expect(h.state.hasFlag('FOREST_FORK_1')).toBe(true);
  expect(h.state.hasFlag('FOREST_HEARD')).toBe(false);     // следующий зов нужен заново
});

test('закрыл следы, не выбрав тропу, — развилка на месте, позвать можно снова', async () => {
  const h = harness(FOREST, { puzzles: { 'P-ECHO-1': false } }); await h.enter();
  await h.click('call');
  await h.click('call');
  expect(h.log.filter(l => l === 'puzzle:P-ECHO-1')).toHaveLength(2);
  expect(h.state.hasFlag('FOREST_HEARD')).toBe(false);
  expect(h.state.hasFlag('FOREST_FORK_1')).toBe(false);
});

test('старое сохранение с услышанным зовом: неверная дорога не продвигает, верная ведёт дальше', async () => {
  const h = harness(FOREST); await h.enter();
  h.state.setFlag('FOREST_HEARD');
  await h.click('path_left');
  expect(h.log).toContain('say:ksyusha:forest.echo.wrong');
  expect(h.state.hasFlag('FOREST_FORK_1')).toBe(false);
  expect(h.state.hasFlag('FOREST_HEARD')).toBe(true);   // зов остаётся: можно выбрать другую дорогу
  await h.click('path_right');
  expect(h.state.hasFlag('FOREST_FORK_1')).toBe(true);
});

test('три верные дороги (справа, слева, прямо) → пещера найдена, записка М4 один раз', async () => {
  const h = harness(FOREST); await h.enter();
  await h.click('to_cave');
  expect(h.log.some(l => l.startsWith('goto:CAVE'))).toBe(false);
  await h.click('call');
  expect(h.state.hasFlag('FOREST_FORK_1')).toBe(true);
  expect(h.state.hasFlag('FOREST_HEARD')).toBe(false);     // следующий зов нужен заново
  await h.click('call');
  expect(h.log).toContain('anim:snow_left');
  expect(h.state.hasFlag('FOREST_FORK_2')).toBe(true);
  expect(h.state.hasFlag('CAVE_FOUND')).toBe(false);
  await h.click('call');
  expect(h.log).toContain('anim:snow_ahead');
  expect(h.state.hasFlag('CAVE_FOUND')).toBe(true);
  expect(h.log.filter(l => l === 'note:NOTE_M4')).toHaveLength(1);
  await h.click('call');
  expect(h.log.filter(l => l === 'note:NOTE_M4')).toHaveLength(1);
  await h.click('to_cave');
  expect(h.log).toContain('goto:CAVE:');
  h.state.setFlag('CAVE_DONE');
  await h.click('call');
  await h.click('path_ahead');
  expect(h.log.slice(-2)).toEqual(['say:ksyusha:forest.call.rescued', 'say:ksyusha:forest.call.rescued']);

  const cave = harness(CAVE);
  cave.state.loadFrom(h.state.toSaveData());
  await cave.inspect('vasilisa');
  expect(cave.log.at(-1)).toBe('say:ksyusha:cave.vasilisa.awake');
});

test('решаемо без звука: после следов Ксюша называет дорогу', () => {
  for (const n of [1, 2, 3]) expect(ru[`forest.echo.${n}`], `forest.echo.${n}`).toBeDefined();
});

test('данные леса согласованы', () => checkLevelData(FOREST, expect));
