import { expect, test } from 'vitest';
import { groundProp } from '../../src/game/scenes/characterGrounding';

function render(background: string, key: string, displayWidth = 160) {
  const size: number[] = [];
  let tint: number[] = [];
  const shadow = {
    setDisplaySize(w: number, h: number) { size.push(w, h); return this; },
    setOrigin() { return this; }, setAngle() { return this; },
    setTint() { return this; }, setVisible() { return this; },
  };
  const scene = { textures: { exists: () => true }, add: { image: () => shadow } };
  const sprite = { displayWidth, setTint(...colors: number[]) { tint = colors; } };
  type Args = Parameters<typeof groundProp>;
  const image = groundProp(scene as unknown as Args[0], background, key, sprite as unknown as Args[3], 0);
  return { size, tint, image };
}

test('обе половины саней освещены одинаково и дают одну тень', () => {
  const back = render('bg_square_sleigh', 'prop_nika_sleigh_back');
  const front = render('bg_square_sleigh', 'prop_nika_sleigh_front');
  expect(front.tint).toHaveLength(4);
  expect(front.tint).toEqual(back.tint);
  expect(back.image).toBeDefined();
  expect(front.image).toBeUndefined();
});

test('тень зависит от экранной ширины предмета и не затрагивает площадь и настенные детали', () => {
  const small = render('bg_fair_backyard', 'prop_shed_snowdrift', 40);
  const large = render('bg_fair_backyard', 'prop_shed_snowdrift', 400);
  expect(large.size[0]).toBeCloseTo(small.size[0] * 10);
  expect(small.size[1]).toBeLessThan(large.size[1]);
  for (const [bg, key] of [['bg_square', 'prop_shed_snowdrift'], ['bg_cave', 'prop_plan_board']]) {
    expect(render(bg, key)).toEqual({ size: [], tint: [], image: undefined });
  }
});
