import { test, expect } from 'vitest';
import { harness, dialogs, ru } from './harness';
import { SQUARE } from '../../src/game/levels/SQUARE';
import { CAVE } from '../../src/game/levels/CAVE';
import { travelStatus } from '../../src/game/map/cityAccess';
import { DialogQueue, type DialogQueueLine } from '../../src/ui/dialogQueue';
import { checkScreen } from '../scene/screenChecks';
import { expectEquivalent } from '../scene/equivalence';
import sorting from '../../src/scenes/square/sorting';
import press from '../../src/scenes/square/press';
import pond from '../../src/scenes/square/pond';

for (const scene of [sorting, press, pond]) {
  test(scene.id + ' — подходы, карта, возврат на площадь и быстрый переход', async () => {
    expect(checkScreen(scene)).toEqual([]);
    expectEquivalent(scene, 'assets/maps/square_' + scene.id + '.json');
    const h = harness(SQUARE);
    h.state.setFlag('SQUARE_REACHED');
    h.state.setFlag('TOWER_CABINET_OPEN');
    h.state.visitedScreens.push('SQUARE.square');
    expect(travelStatus(h.state, 'SQUARE', scene.id)).toBe('hidden');
    await h.click('lane_' + scene.id);
    expect(h.screen).toBe(scene.id);
    h.state.visitedScreens.push('SQUARE.' + h.screen);
    expect(travelStatus(h.state, 'SQUARE', scene.id)).toBe('open');
    await h.click('to_square');
    expect(h.screen).toBe('square');
  });
}

test.each(['post', 'pond', 'press'])('Третий круг, начало на экране %s', async first => {
  const h = harness(SQUARE);
  const visits = {
    async post() {
      h.setScreen('sorting');
      await h.click('penguin');
      await h.click('post_box');
      expect(h.state.hasFlag('SQUARE_POST_HELD')).toBe(false);
      await h.click('post_shelves');
      await h.click('to_square');
      await h.click('lane_sorting');
      await h.click('post_bell');
      expect(h.state.hasFlag('SQUARE_POST_SORTED')).toBe(false);
      await h.click('post_box');
      await h.click('post_bell');
    },
    async pond() {
      h.setScreen('pond');
      await h.click('skaters');
      await h.click('pond_scarf');
      await h.inspect('pond_tracks');
    },
    async press() {
      h.setScreen('press');
      await h.click('press_wheel');
      expect(h.state.hasFlag('SQUARE_PRESS_PRINTED')).toBe(false);
      await h.click('press_board');
    },
  };
  h.state.setFlag('SQUARE_REACHED');
  await visits[first as keyof typeof visits]();
  for (const [name, visit] of Object.entries(visits)) if (name !== first) await visit();
  h.setScreen('press');
  await h.click('press_wheel');
  await h.click('press_wheel');
  expect(h.log.filter(x => x === 'dialog:press_proof')).toHaveLength(1);
  h.setScreen('pond');
  await h.click('skaters');
  await h.click('skaters');
  expect(h.log.filter(x => x === 'dialog:pond_invitation')).toHaveLength(1);
  expect(h.state.hasFlag('SQUARE_POND_INVITED')).toBe(true);
  expect(h.state.clues).toEqual([]);
  expect(h.state.inventory).toEqual([]);
  expect(h.state.hasFlag('DEDUCED')).toBe(false);
  const cave = harness(CAVE);
  Object.assign(cave.state.flags, h.state.flags);
  await cave.click('vasilisa');
  expect(cave.log).toContain('dialog:cave_invite');
  expect(cave.log.indexOf('dialog:cave_invite')).toBeGreaterThan(cave.log.indexOf('dialog:cave_talk'));
  expect(cave.state.parts).toHaveLength(3);
  expect(cave.log.at(-1)).toBe('goto:CHAPEL:tower');
});

test('редактор проверяет три факта, после ошибки повторяется только текущий вопрос', () => {
  const q = new DialogQueue();
  q.enqueue({ lines: [...dialogs.press_proof] as DialogQueueLine[], onDone: () => {} });
  let rounds = 0;
  for (let i = 0; i < 40 && q.active; i++) {
    const line = q.line!;
    expect(ru[line.key]).toBeTruthy();
    if (!line.choices) q.advance();
    else {
      const correct = ++rounds % 2 === 0;
      q.choose(line.choices.find(c => c.correct === correct)!);
    }
  }
  expect(rounds).toBe(6);
  expect(q.active).toBe(false);
});
