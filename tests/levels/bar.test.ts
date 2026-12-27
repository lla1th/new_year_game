import { test, expect } from 'vitest';
import { harness, checkLevelData, dialogs, ru } from './harness';
import { SQUARE } from '../../src/game/levels/SQUARE';
import { DialogQueue, type DialogQueueLine } from '../../src/ui/dialogQueue';

const toasts = dialogs.bar_toasts as DialogQueueLine[];

test('скамейка даёт подсказку про бар, а не пробку; дверь открыта и без неё', async () => {
  const h = harness(SQUARE); await h.enter();
  await h.click('to_bar');
  expect(h.screen).toBe('bar');
  h.setScreen('square');
  await h.click('bench');
  expect(h.log.at(-1)).toBe('say:ksyusha:square.bench.take');
  await h.click('bench');
  expect(h.log.at(-1)).toBe('say:ksyusha:square.bench.empty');
  expect(h.state.hasItem('ITEM_CORK')).toBe(false);
});

test('спор посетителей звучит один раз, тосты дают одну пробку и чекпойнт', async () => {
  const h = harness(SQUARE); await h.enter('bar'); await h.enter('bar');
  expect(h.log.filter(l => l === 'dialog:bar_quarrel')).toHaveLength(1);
  await h.click('hmurych');
  expect(h.log).toContain('dialog:bar_toasts');
  expect(h.log.indexOf('puzzle:P-DUEL')).toBeGreaterThan(h.log.indexOf('dialog:bar_toasts'));
  expect(h.log).toContain('dialog:bar_confession');
  expect(h.state.itemCount('ITEM_CORK')).toBe(1);
  expect(h.log).toContain('checkpoint');
  await h.click('hmurych');
  expect(h.state.itemCount('ITEM_CORK')).toBe(1);
  expect(h.log.filter(l => l === 'dialog:bar_toasts')).toHaveLength(1);
});

test('вышла из дуэли: пробки нет, тосты заново не нужны', async () => {
  const puzzles = { 'P-DUEL': false };
  const h = harness(SQUARE, { puzzles }); await h.enter('bar'); await h.click('hmurych');
  expect(h.log.at(-1)).toBe('say:hmurych:square.hmurych.wait');
  expect(h.state.hasItem('ITEM_CORK')).toBe(false);
  puzzles['P-DUEL'] = true;
  await h.click('hmurych');
  expect(h.state.hasItem('ITEM_CORK')).toBe(true);
  expect(h.log.filter(l => l === 'dialog:bar_toasts')).toHaveLength(1);
});

test('старое сохранение: пробка уже есть или нос подарен — вторую бар не даёт', async () => {
  for (const nose of [true, false]) {
    const h = harness(SQUARE);
    if (nose) h.state.setFlag('FAIR_SNOWMAN_NOSE'); else h.state.addItem('ITEM_CORK');
    await h.enter('bar'); await h.click('hmurych');
    expect(h.state.itemCount('ITEM_CORK')).toBe(nose ? 0 : 1);
    expect(h.log).not.toContain('dialog:bar_toasts');
  }
});

test('инвентарь полон: пробка ждёт у Хмурыча, тосты не повторяются', async () => {
  const h = harness(SQUARE);
  const filler = ['ITEM_TANGERINE', 'ITEM_SAUSAGE', 'ITEM_SHOVEL', 'ITEM_HOOK', 'ITEM_COCOA', 'ITEM_VALVE'] as const;
  for (const i of filler) h.state.addItem(i);
  await h.enter('bar'); await h.click('hmurych');
  expect(h.state.hasItem('ITEM_CORK')).toBe(false);
  expect(h.log.at(-1)).toBe('say:ksyusha:common.pickup_inventory_full');
  h.state.removeItem('ITEM_HOOK');
  await h.click('hmurych');
  expect(h.state.hasItem('ITEM_CORK')).toBe(true);
  expect(h.log.filter(l => l === 'dialog:bar_toasts')).toHaveLength(1);
});

test('в полночь Хмурыч празднует, тостов против праздника нет', async () => {
  const h = harness(SQUARE); h.state.setFlag('MIDNIGHT');
  await h.enter('bar'); await h.click('hmurych');
  expect(h.log).toEqual(['say:hmurych:square.hmurych.midnight']);
});

test('три тоста: по три варианта, один верный; верный ответ стоит на разных местах', () => {
  const rounds = toasts.filter(l => l.choices);
  expect(rounds).toHaveLength(3);
  for (const r of rounds) {
    expect(r.retry).toBe(true);
    expect(r.choices).toHaveLength(3);
    expect(r.choices!.filter(c => c.correct)).toHaveLength(1);
    expect(r.choices!.filter(c => c.correct === false)).toHaveLength(2);
    for (const c of r.choices!) expect(c.reply).toBeDefined();
  }
  expect(new Set(rounds.map(r => r.choices!.findIndex(c => c.correct))).size).toBe(3);
});

test('неверный тост повторяет вопрос, верные доводят разговор до конца', () => {
  let done = false;
  const q = new DialogQueue();
  q.enqueue({ lines: toasts.map(l => ({ ...l })), onDone: () => { done = true; } });
  const asked: string[] = [];
  let failed = false;
  for (let i = 0; i < 100 && q.active; i++) {
    const line = q.line!;
    if (!line.choices) { q.advance(); continue; }
    asked.push(line.key);
    if (!failed) { failed = true; q.choose(line.choices.find(c => c.correct === false)!); }
    else q.choose(line.choices.find(c => c.correct)!);
  }
  expect(done).toBe(true);
  expect(asked).toHaveLength(4);
  expect(asked[0]).toBe(asked[1]);
});

test('зацепки к тостам можно переслушать у посетителей', async () => {
  const h = harness(SQUARE); await h.enter('bar');
  await h.click('shkoda'); await h.click('folga');
  expect(h.log.slice(-2)).toEqual(['dialog:bar_shkoda', 'dialog:bar_folga']);
  const text = [...dialogs.bar_shkoda, ...dialogs.bar_folga].map(l => ru[(l as DialogQueueLine).key]).join(' ');
  expect(text).toMatch(/[Бб]ах/); expect(text).toMatch(/мандарин/); expect(text).toMatch(/обязательно/);
});

test('у бара есть все тексты, подходы и клики', () => checkLevelData(SQUARE, expect));

test('маскарад: гость у камина разговаривает, после полуночи реплики другие', async () => {
  const h = harness(SQUARE); await h.enter('bar');
  await h.click('bar_guest'); await h.click('bar_masks');
  expect(h.log.slice(-2)).toEqual(['dialog:bar_guest', 'say:ksyusha:square.bar_masks.inspect']);
  h.state.setFlag('MIDNIGHT');
  await h.click('bar_guest'); await h.click('bar_masks');
  expect(h.log.slice(-2)).toEqual(['say:bar_guest:square.bar_guest.midnight', 'say:ksyusha:square.bar_masks.midnight']);
});

test('плюшевый ворчун у стойки: сценка, после полуночи — своя реплика', async () => {
  const h = harness(SQUARE); await h.enter('bar');
  await h.click('bar_plush');
  expect(h.log.at(-1)).toBe('dialog:bar_plush');
  h.state.setFlag('MIDNIGHT'); await h.click('bar_plush');
  expect(h.log.at(-1)).toBe('say:ksyusha:square.bar_plush.midnight');
});

test('после дуэли посетители не подсказывают тосты, а в полночь меняется весь бар', async () => {
  const h = harness(SQUARE); await h.enter('bar'); await h.click('hmurych');
  for (const id of ['shkoda', 'folga', 'bar_guest']) {
    await h.click(id);
    expect(h.log.at(-1)).toBe(`say:${id}:square.${id}.after`);
  }
  h.state.setFlag('MIDNIGHT');
  for (const id of ['bar_sign', 'bar_clock', 'bar_crow']) {
    await h.click(id);
    expect(h.log.at(-1)).toBe(`say:ksyusha:square.${id}.midnight`);
  }
});
