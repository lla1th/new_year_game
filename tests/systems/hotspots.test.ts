import { describe, test, expect } from 'vitest';
import { exitSide, hitTestHotspots, hitTestNearbyExits, hitTestTouch } from '../../src/game/systems/hotspots';
import type { HotspotDef } from '../../src/game/map/parseTiledMap';

const sofa: HotspotDef = {
  id: 'sofa', shape: [{ x: 760, y: 560 }, { x: 1040, y: 560 }, { x: 1040, y: 680 }, { x: 760, y: 680 }],
  approach: { x: 700, y: 700 }, facing: 'dr', cursor: 'hand',
};
const pillow: HotspotDef = { ...sofa, id: 'pillow', shape: [{ x: 780, y: 580 }, { x: 840, y: 580 }, { x: 840, y: 640 }, { x: 780, y: 640 }] };

test('the same exit points toward the approach from either side', () => {
  expect(exitSide(sofa, 500)).toBe('right');
  expect(exitSide(sofa, 900)).toBe('left');
});

test('клик у края прохода находит ближайший доступный выход', () => {
  const left: HotspotDef = { ...pillow, id: 'left', cursor: 'exit' };
  const right: HotspotDef = { ...left, id: 'right', shape: left.shape.map(p => ({ x: p.x + 120, y: p.y })) };
  expect(hitTestNearbyExits([left, right], { x: 855, y: 610 }, () => true)?.id).toBe('left');
  expect(hitTestNearbyExits([left, right], { x: 855, y: 610 }, h => h.id !== 'left')?.id).toBe('right');
  expect(hitTestNearbyExits([left, right], { x: 865, y: 690 }, () => true)).toBeNull();
});

test('when aligned with the approach, the exit points in the authored facing direction', () => {
  expect(exitSide(sofa, sofa.approach.x)).toBe('right');
  expect(exitSide({ ...sofa, facing: 'ul' }, sofa.approach.x)).toBe('left');
});

describe('hitTestHotspots', () => {
  test('hit / miss / enabledIf', () => {
    expect(hitTestHotspots([sofa], { x: 800, y: 600 }, () => false)?.id).toBe('sofa');
    expect(hitTestHotspots([sofa], { x: 10, y: 10 }, () => false)).toBeNull();
    expect(hitTestHotspots([{ ...sofa, enabledIf: 'HOME_SPITZ_FREED' }], { x: 800, y: 600 }, () => false)).toBeNull();
    expect(hitTestHotspots([{ ...sofa, enabledIf: 'HOME_SPITZ_FREED' }], { x: 800, y: 600 }, () => true)?.id).toBe('sofa');
  });
  test('hiddenIf', () => {
    expect(hitTestHotspots([{ ...sofa, hiddenIf: 'HOME_SPITZ_FREED' }], { x: 800, y: 600 }, () => true)).toBeNull();
    expect(hitTestHotspots([{ ...sofa, hiddenIf: 'HOME_SPITZ_FREED' }], { x: 800, y: 600 }, () => false)?.id).toBe('sofa');
  });
  test('the last one in the list wins on overlap; a hidden top one falls through', () => {
    expect(hitTestHotspots([sofa, pillow], { x: 800, y: 600 }, () => false)?.id).toBe('pillow');
    expect(hitTestHotspots([pillow, sofa], { x: 800, y: 600 }, () => false)?.id).toBe('sofa');
    expect(hitTestHotspots([sofa, { ...pillow, hiddenIf: 'HOME_SPITZ_FREED' }], { x: 800, y: 600 }, () => true)?.id).toBe('sofa');
  });
  test('житель важнее предмета и выхода под ним (Кондитер у печей, Ника у выхода)', () => {
    const baker: HotspotDef = { ...pillow, id: 'konditer', cursor: 'talk' };
    expect(hitTestHotspots([baker, sofa], { x: 800, y: 600 }, () => false)?.id).toBe('konditer');
    expect(hitTestHotspots([baker, { ...sofa, cursor: 'exit' }], { x: 800, y: 600 }, () => false)?.id).toBe('konditer');
    expect(hitTestHotspots([baker, sofa], { x: 1000, y: 600 }, () => false)?.id).toBe('sofa');   // вне жителя — предмет
    expect(hitTestHotspots([{ ...baker, hiddenIf: 'HOME_SPITZ_FREED' }, sofa], { x: 800, y: 600 }, () => true)?.id).toBe('sofa');
  });
  test('мелкая улика, лежащая на жителе, остаётся сверху (пятно на Брюзгине)', () => {
    const body: HotspotDef = { ...sofa, id: 'bryuzgin', cursor: 'talk' };
    const stain: HotspotDef = { ...pillow, id: 'stain', cursor: 'eye' };
    expect(hitTestHotspots([body, stain], { x: 800, y: 600 }, () => false)?.id).toBe('stain');
  });
  test('при перекрытии жителей клик получает тот, кто стоит спереди', () => {
    const front: HotspotDef = { ...sofa, id: 'samovarova', cursor: 'talk' };
    const back: HotspotDef = { ...pillow, id: 'plombir', cursor: 'talk' };
    const point = { x: 800, y: 600 };
    expect(hitTestHotspots([front, back], point, () => false, candidate => candidate === front)).toBe(front);
    expect(hitTestHotspots([back, front], point, () => false, candidate => candidate === front)).toBe(front);
  });
});

describe('hitTestTouch: палец рядом с мелкой областью', () => {
  const none = () => false;

  test('мелкая область дотягивается до зоны касания, но не дальше', () => {
    expect(hitTestTouch([pillow], { x: 880, y: 610 }, 150, none)?.id).toBe('pillow');   // 60 + 2×45 = 150
    expect(hitTestTouch([pillow], { x: 890, y: 610 }, 150, none)).toBeNull();
  });

  test('крупная область не растёт: рядом с ней можно ходить', () => {
    const big: HotspotDef = { ...sofa, shape: [{ x: 0, y: 0 }, { x: 300, y: 0 }, { x: 300, y: 300 }, { x: 0, y: 300 }] };
    expect(hitTestTouch([big], { x: 305, y: 150 }, 150, none)).toBeNull();
  });

  test('из двух мелких выбирается ближайшая, спрятанная не считается', () => {
    const right: HotspotDef = { ...pillow, id: 'right', shape: pillow.shape.map(p => ({ x: p.x + 90, y: p.y })) };
    expect(hitTestTouch([pillow, right], { x: 850, y: 610 }, 150, none)?.id).toBe('pillow');
    expect(hitTestTouch([pillow, right], { x: 862, y: 610 }, 150, none)?.id).toBe('right');
    expect(hitTestTouch([{ ...pillow, hiddenIf: 'HOME_LEFT' }, right], { x: 850, y: 610 }, 150, f => f === 'HOME_LEFT')?.id).toBe('right');
  });
});
