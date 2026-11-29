import { test, expect } from 'vitest';
import { useSteps } from '../../src/game/script/selectSteps';
import { GameStateModel } from '../../src/state/GameStateModel';

test('источник обычного предмета срабатывает один раз', () => {
  const s = new GameStateModel(); s.addItem('ITEM_HOOK');
  const steps = useSteps('FAIR', 'hook', { hotspot: 'hook', onUse: [{ giveItem: 'ITEM_HOOK' }] }, s);
  expect(steps).toEqual([{ say: 'ksyusha', key: 'fair.hook.inspect' }]);
});

test('источник стекуемого предмета работает, даже если такой уже есть', () => {
  const s = new GameStateModel(); s.addItem('ITEM_BULB');
  const onUse = [{ giveItem: 'ITEM_BULB' as const }];
  expect(useSteps('FAIR', 'chest', { hotspot: 'chest', onUse }, s)).toBe(onUse);
});
