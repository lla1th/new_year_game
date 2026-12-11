import { test, expect } from 'vitest';
import { useSteps } from '../../src/game/script/selectSteps';
import { GameStateModel } from '../../src/state/GameStateModel';

test('источник обычного предмета срабатывает один раз', () => {
  const s = new GameStateModel(); s.addItem('ITEM_HOOK'); s.setFlag('TOWER_LOUPE_GOT');
  const steps = useSteps('FAIR', 'hook', { hotspot: 'hook', onUse: [{ giveItem: 'ITEM_HOOK' }] }, s);
  expect(steps).toEqual([{ say: 'ksyusha', key: 'fair.hook.inspect' }]);
});

test('источник стекуемого предмета работает, даже если такой уже есть', () => {
  const s = new GameStateModel(); s.addItem('ITEM_BULB');
  const onUse = [{ giveItem: 'ITEM_BULB' as const }];
  expect(useSteps('FAIR', 'chest', { hotspot: 'chest', onUse }, s)).toBe(onUse);
});

import { itemSteps as itemStepsR } from '../../src/game/script/selectSteps';
test('itemSteps с react и ключом — личная реплика жителя', () => {
  const steps = itemStepsR(undefined, 'ITEM_COCOA', () => 'common.wrongItem.1', { speaker: 'pryanya', has: k => k === 'react.pryanya.ITEM_COCOA' });
  expect(steps).toEqual([{ say: 'pryanya', key: 'react.pryanya.ITEM_COCOA' }]);
});
test('itemSteps с react без ключа — common.wrongItem', () => {
  const steps = itemStepsR(undefined, 'ITEM_COCOA', () => 'common.wrongItem.1', { speaker: 'pryanya', has: () => false });
  expect(steps).toEqual([{ say: 'ksyusha', key: 'common.wrongItem.1' }]);
});
test('onItem сильнее react', () => {
  const s = { hotspot: 'h', onItem: { ITEM_COCOA: [{ say: 'ksyusha' as const, key: 'x' }] } };
  expect(itemStepsR(s, 'ITEM_COCOA', () => 'w', { speaker: 'pryanya', has: () => true })).toEqual(s.onItem.ITEM_COCOA);
});
