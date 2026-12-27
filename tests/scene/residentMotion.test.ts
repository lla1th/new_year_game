import { expect, test } from 'vitest';
import { buildResidentMotion } from '../../src/game/scenes/residentMotion';
import assets from '../../public/data/assets.json';

test.each([
  ['walrus', 'walrus_tickets', 3],
  ['penguin', 'penguin_sort', 4],
  ['hmurych', 'hmurych', 3],
  ['guest1', 'fair_guest_1_cocoa', 16],
  ['marmeladych_chew', 'marmeladych_chew', 3],
] as const)('%s — один эффект на жест, без следов при разговоре и скрытии', (name, anim, frame) => {
  const key = anim + '_idle';
  const asset = assets.entries.find(entry => entry.key === key);
  expect(asset?.anims?.loop?.frames).toContain(frame);
  let starts = 0, drawn = false;
  const ink = {
    setDepth() { return this; }, setPosition() { starts++; return this; },
    clear() { drawn = false; }, lineStyle() { return this; }, fillStyle() { return this; },
    lineBetween() { drawn = true; return this; }, fillEllipse() { drawn = true; return this; },
    fillCircle() { drawn = true; return this; },
  };
  const actor = { x: 100, y: 200, depth: 200, scaleX: 1, scaleY: 1, visible: true,
    anims: { currentAnim: { key: key + '_loop' }, currentFrame: { textureFrame: frame as number } } };
  type Args = Parameters<typeof buildResidentMotion>;
  const run = buildResidentMotion({ add: { graphics: () => ink } } as unknown as Args[0],
    new Map([[name, actor]]) as unknown as Args[1])!;
  run(16, false);
  run(16, false);
  expect(starts).toBe(1);
  expect(drawn).toBe(true);
  run(16, true);
  expect(drawn).toBe(false);
  actor.anims.currentFrame.textureFrame = 0;
  run(16, false);
  actor.anims.currentFrame.textureFrame = frame;
  run(16, false);
  expect(starts).toBe(2);
  actor.visible = false;
  run(16, false);
  expect(drawn).toBe(false);
});
