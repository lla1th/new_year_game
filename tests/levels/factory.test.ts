import { test, expect } from 'vitest';
import { harness, checkLevelData, readJson, ru } from './harness';
import { GOALS } from '../../src/game/levels/goals';
import { FACTORY } from '../../src/game/levels/FACTORY';
import { factoryHoldsPlayer } from '../../src/game/map/cityAccess';
import { SQUARE } from '../../src/game/levels/SQUARE';
import { screenMap } from '../../src/game/script/screenMap';
import { isSpriteShown } from '../../src/game/systems/spriteRules';
import { isHotspotActive } from '../../src/game/systems/hotspots';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';

/** Район открывается со двора, а эти проверки — про цех. */
function hallHarness(opts?: Parameters<typeof harness>[1]) {
  const h = harness(FACTORY, opts);
  h.setScreen('hall');
  return h;
}

test('сани: ключ открывает переулок и остаётся в санях', async () => {
  const h = harness(SQUARE); await h.enter();
  h.state.addItem('ITEM_SLEIGH_KEY');
  await h.click('to_factory');                       // площадь → отдельный экран переулка с санями
  expect(h.log).toContain('goto:SQUARE:sleigh');
  await h.click('to_factory');                       // арка фабрики закрыта санями
  expect(h.log.some(l => l.startsWith('goto:FACTORY'))).toBe(false);
  await h.use('sleigh', 'ITEM_SLEIGH_KEY');
  expect(h.state.hasFlag('SLEIGH_MOVED')).toBe(true);
  expect(h.state.hasItem('ITEM_SLEIGH_KEY')).toBe(false);
  await h.click('to_factory');
  expect(h.log).toContain('goto:FACTORY:');
});

test.each([
  [FACTORY, 'yard', 'gift_star', 'ITEM_GIFT_STAR', 'FAIR_GIFT_STAR_GONE'],
  [SQUARE, 'sleigh', 'gift_bell', 'ITEM_GIFT_BELL', 'SQUARE_GIFT_BELL_GONE'],
  [FACTORY, 'storage', 'gift_wheel', 'ITEM_GIFT_WHEEL', 'FACTORY_GIFT_WHEEL_GONE'],
  [FACTORY, 'hall', 'gift_hat', 'ITEM_GIFT_HAT', 'FAIR_GIFT_HAT_GONE'],
] as const)('находка %s / %s / %s видна и доступна только после разговора с Пряней', async (level, screen, id, item, flag) => {
  const h = harness(level);
  h.setScreen(screen);
  const map = screenMap(level.screens[screen], readJson);
  const sprite = map.sprites.find(s => s.name === id)!;
  const hotspot = map.hotspots.find(s => s.id === id)!;
  const has = h.state.hasFlag.bind(h.state);
  function expectAvailable(available: boolean) {
    expect(isSpriteShown(sprite, has)).toBe(available);
    expect(isHotspotActive(hotspot, has)).toBe(available);
  }
  h.state.setFlag('FAIR_LIT');
  h.state.setFlag('FACTORY_ORDERS_DONE');
  expectAvailable(false);
  await h.click(id);
  expect(h.state.hasItem(item)).toBe(false);
  h.state.setFlag('FACTORY_PRYANYA_HEARD');
  expectAvailable(true);
  for (const filler of ['ITEM_TANGERINE', 'ITEM_SAUSAGE', 'ITEM_CORK', 'ITEM_BULB', 'ITEM_HOOK', 'ITEM_SLEIGH_KEY'] as const) h.state.addItem(filler);
  await h.click(id);
  expectAvailable(true);
  expect(h.state.hasItem(item)).toBe(false);
  h.state.removeItem('ITEM_CORK');
  await h.click(id);
  expectAvailable(false);
  expect(h.count(item)).toBe(1);
  expect(h.state.hasFlag(flag)).toBe(true);
  expect(h.log).toContain('checkpoint');
  h.state.removeItem(item);
  await h.click(id);
  expect(h.count(item)).toBe(0);
});

test('при первом входе Кондитер объясняет три беды цеха — один раз', async () => {
  const h = inHall();
  await h.enter();
  expect(h.log).toContain('dialog:factory_arrival');
  expect(h.state.hasFlag('FACTORY_INTRO')).toBe(true);
  await h.enter();
  expect(h.log.filter(l => l === 'dialog:factory_arrival')).toHaveLength(1);
});

test('Пряню находят в прятках на конвейере; он знакомится, но о подарке пока молчит', async () => {
  const puzzles = { 'P-HIDE': false };
  const h = hallHarness({ puzzles });
  await h.enter();
  await h.click('conveyor');
  expect(h.log).toContain('puzzle:P-HIDE');
  expect(h.state.hasFlag('FACTORY_PRYANYA_FOUND')).toBe(false);
  puzzles['P-HIDE'] = true;
  await h.click('conveyor');
  expect(h.state.hasFlag('FACTORY_PRYANYA_FOUND')).toBe(true);
  expect(h.log).toContain('dialog:factory_pryanya_meet');
  expect(h.log).not.toContain('dialog:factory_pryanya_strike');
  await h.click('pryanya');
  expect(h.log).toContain('say:pryanya:factory.pryanya.wait');
  expect(h.state.hasFlag('FACTORY_PRYANYA_HEARD')).toBe(false);
  await h.click('conveyor');
  expect(h.log.filter(l => l === 'puzzle:P-HIDE')).toHaveLength(2);
});

test('старое сохранение с разговором Пряни не прячет его снова и не повторяет вступление', async () => {
  const h = hallHarness();
  h.state.setFlag('FACTORY_PRYANYA_HEARD');
  await h.enter();
  expect(h.state.hasFlag('FACTORY_PRYANYA_FOUND')).toBe(true);
  expect(h.log).not.toContain('dialog:factory_arrival');
});

test('после заказов Пряня рассказывает про обиду и сохраняет прогресс', async () => {
  const h = inHall();
  h.state.setFlag('FACTORY_PRYANYA_FOUND'); h.state.setFlag('FACTORY_ORDERS_DONE');
  await h.click('pryanya');
  expect(h.log).toContain('dialog:factory_pryanya_strike');
  expect(h.state.hasFlag('FACTORY_PRYANYA_HEARD')).toBe(true);
  expect(h.log.slice(-3)).toEqual(['say:ksyusha:factory.pryanya.gift_search', 'say:ksyusha:factory.pryanya.gift_places', 'checkpoint']);
  await h.click('pryanya');
  expect(h.log.filter(line => line === 'say:ksyusha:factory.pryanya.gift_search')).toHaveLength(1);
});

function inHall() {
  const h = hallHarness();
  h.state.addItem('ITEM_COCOA'); h.state.addItem('ITEM_SLEIGH_KEY'); h.state.setFlag('SLEIGH_MOVED');
  return h;
}

const MEMORIES = [
  ['ITEM_GIFT_BELL', 'FACTORY_MEM_BELL', 'bell'], ['ITEM_GIFT_STAR', 'FACTORY_MEM_STAR', 'star'],
  ['ITEM_GIFT_WHEEL', 'FACTORY_MEM_WHEEL', 'wheel'], ['ITEM_GIFT_HAT', 'FACTORY_MEM_HAT', 'hat'],
] as const;

test.each(MEMORIES)('%s: Кондитер советует, Пряня вспоминает и оставляет находку себе', async (item, flag, name) => {
  const h = inHall();
  for (const f of ['FACTORY_PRYANYA_FOUND', 'FACTORY_ORDERS_DONE', 'FACTORY_PRYANYA_HEARD'] as const) h.state.setFlag(f);
  h.state.addItem(item);
  await h.use('konditer', item);
  expect(h.log.at(-1)).toBe(`say:konditer:factory.gift.${name}`);
  expect(h.state.hasItem(item)).toBe(true);
  await h.use('pryanya', item);
  expect(h.log.slice(-2)).toEqual(['checkpoint', `say:pryanya:factory.pryanya.${name}`]);
  expect(h.state.hasItem(item)).toBe(false);
  expect(h.state.hasFlag(flag)).toBe(true);
  expect(h.state.hasFlag('FACTORY_RECONCILED')).toBe(false);
});

test('третье воспоминание подталкивает Ксюшу к выводу, ответ она не называет', async () => {
  const h = inHall();
  for (const f of ['FACTORY_PRYANYA_FOUND', 'FACTORY_ORDERS_DONE', 'FACTORY_PRYANYA_HEARD'] as const) h.state.setFlag(f);
  const nudges = () => h.log.filter(l => l === 'say:ksyusha:factory.pryanya.almost').length;
  for (const [i, [item]] of MEMORIES.entries()) {
    h.state.addItem(item);
    await h.use('pryanya', item);
    expect(nudges()).toBe(i >= 2 ? 1 : 0);
  }
});

test('старое сохранение: уже подаренные руль и колпак считаются воспоминаниями, находка в кармане — нет', async () => {
  const h = inHall();
  h.state.setFlag('FACTORY_PRYANYA_HEARD');
  h.state.setFlag('FACTORY_GIFT_WHEEL_GONE'); h.state.setFlag('FAIR_GIFT_HAT_GONE'); h.state.setFlag('FAIR_GIFT_STAR_GONE');
  h.state.addItem('ITEM_GIFT_STAR');
  await h.enter();
  expect(MEMORIES.map(([, flag]) => h.state.hasFlag(flag))).toEqual([false, false, true, true]);
});

test('подсказка шпица ведёт по загадке: где искать, что показать, куда идти', () => {
  const goal = GOALS.find(g => g.flag === 'FACTORY_DONE')!;
  const flags = new Set<string>();
  const hint = () => goal.contextualHint!(f => flags.has(f));
  expect(hint()).toBeUndefined();
  flags.add('FACTORY_PRYANYA_HEARD');
  expect(hint()).toBe('hint.FACTORY_DONE.find_hat');
  flags.add('FAIR_GIFT_HAT_GONE');
  expect(hint()).toBe('hint.FACTORY_DONE.show');
  flags.add('FACTORY_MEM_HAT');
  expect(hint()).toBe('hint.FACTORY_DONE.find_wheel');
  for (const f of ['FACTORY_GIFT_WHEEL_GONE', 'FACTORY_MEM_WHEEL']) flags.add(f);
  expect(hint()).toBe('hint.FACTORY_DONE.find_star');
  for (const f of ['FAIR_GIFT_STAR_GONE', 'FACTORY_MEM_STAR']) flags.add(f);
  expect(hint()).toBe('hint.FACTORY_DONE.sleigh');
  flags.add('FACTORY_RECONCILED');
  expect(hint()).toBe('hint.FACTORY_DONE.valve');
  for (const k of ['find_hat', 'find_wheel', 'find_star', 'show', 'sleigh', 'valve']) expect(ru[`hint.FACTORY_DONE.${k}`]).toBeDefined();
});

test('акт 3 целиком: Пряня, Кондитер, вентиль, склад, мешки, билет и дорога на вокзал', async () => {
  const h = inHall(); await h.enter();
  const door = screenMap(FACTORY.screens.hall, readJson)!.sprites.find(s => s.name === 'storage_door')!;
  const doorIsClosed = () => isSpriteShown(door, flag => h.state.hasFlag(flag));
  expect(doorIsClosed()).toBe(true);
  await h.click('to_yard');
  expect(h.log.at(-1)).toBe('say:ksyusha:factory.to_square.blocked');
  await h.click('to_storage');                                   // склад заперт
  expect(h.log.some(l => l === 'goto:FACTORY:storage')).toBe(false);

  await h.click('conveyor');                                     // прятки: Пряня найден, но молчит о подарке
  expect(h.state.hasFlag('FACTORY_PRYANYA_FOUND')).toBe(true);
  await h.click('pryanya');
  expect(h.state.hasFlag('FACTORY_PRYANYA_HEARD')).toBe(false);
  await h.use('pryanya', 'ITEM_SLEIGH_KEY');
  expect(h.log.at(-1)).toBe('say:pryanya:factory.pryanya.key_orders');
  await h.use('konditer', 'ITEM_SLEIGH_KEY');
  await h.click('konditer');
  expect(h.log).not.toContain('puzzle:P-BAKE');
  expect(h.log).not.toContain('dialog:factory_konditer_notice');
  expect(h.state.hasItem('ITEM_SLEIGH_KEY')).toBe(true);
  expect(h.state.hasItem('ITEM_STORAGE_KEY')).toBe(false);
  await h.use('marmeladych', 'ITEM_COCOA');
  expect(h.state.hasItem('ITEM_STORAGE_KEY')).toBe(true);
  expect(doorIsClosed()).toBe(true);
  expect(h.log).not.toContain('say:marmeladych:factory.marm_cocoa.pryanya');
  await h.click('to_storage');
  expect(h.log).toContain('sfx:sfx_door_creak');
  expect(h.log).toContain('goto:FACTORY:storage');
  expect(doorIsClosed()).toBe(false);
  expect(h.state.hasItem('ITEM_STORAGE_KEY')).toBe(false);
  await h.click('paws');
  expect(h.state.hasClue('CLUE_PAWS')).toBe(true);
  await h.click('sacks');
  expect(h.log).toContain('puzzle:P-SACKS');
  expect(h.state.hasFlag('FACTORY_SACKS_DONE')).toBe(true);
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(false);
  expect(h.state.hasItem('ITEM_TRAIN_TICKET')).toBe(false);
  await h.click('to_hall');
  const beforeOrders = h.log.length;
  await h.click('konditer');
  expect(h.log.slice(beforeOrders)).toContain('say:konditer:factory.konditer.orders_ready');
  expect(h.log.slice(beforeOrders)).not.toContain('say:konditer:factory.konditer.busy');
  expect(h.state.hasFlag('FACTORY_ORDERS_DONE')).toBe(true);
  expect(h.log).toContain('say:konditer:factory.orders.find_pryanya');
  await h.use('pryanya', 'ITEM_SLEIGH_KEY');
  expect(h.log.at(-1)).toBe('say:pryanya:factory.pryanya.key_talk');
  await h.click('pryanya');                                      // после заказов Пряня открывается
  expect(h.state.hasFlag('FACTORY_PRYANYA_HEARD')).toBe(true);
  await h.click('konditer');
  expect(h.log).toContain('dialog:factory_konditer_notice');
  for (const gift of ['ITEM_GIFT_BELL', 'ITEM_GIFT_STAR'] as const) {
    expect(h.state.hasItem(gift)).toBe(false);
    h.state.addItem(gift);
    await h.use('konditer', gift);
    expect(h.state.hasItem(gift)).toBe(true);
    await h.use('pryanya', gift);
    expect(h.state.hasFlag('FACTORY_RECONCILED')).toBe(false);
  }
  await h.use('pryanya', 'ITEM_SLEIGH_KEY');
  expect(h.log.at(-1)).toBe('say:pryanya:factory.pryanya.key');
  expect(h.state.hasItem('ITEM_SLEIGH_KEY')).toBe(true);
  await h.use('konditer', 'ITEM_SLEIGH_KEY');
  expect(h.log).toContain('dialog:factory_reconcile');
  expect(h.state.hasFlag('FACTORY_RECONCILED')).toBe(true);
  for (const item of ['ITEM_SLEIGH_KEY', 'ITEM_GIFT_STAR', 'ITEM_GIFT_BELL', 'ITEM_STORAGE_KEY'] as const)
    expect(h.state.hasItem(item)).toBe(false);
  expect(h.state.hasItem('ITEM_VALVE')).toBe(true);
  await h.click('pryanya_ready');
  expect(h.log.at(-1)).toBe('say:ksyusha:factory.to_square.blocked');
  await h.click('konditer_calm');
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(false);
  await h.use('vat', 'ITEM_VALVE');
  await h.click('to_yard');
  expect(h.log.at(-1)).toBe('say:ksyusha:factory.to_square.blocked');
  expect(h.log.some(l => l.startsWith('goto:SQUARE'))).toBe(false);
  await h.click('konditer_calm');
  expect(h.log.filter(l => l === 'puzzle:P-BAKE')).toHaveLength(1);
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(true);
  expect(h.log).toContain('say:konditer:factory.konditer.ticket');
  expect(h.state.hasItem('ITEM_TRAIN_TICKET')).toBe(true);
  await h.use('konditer_calm', 'ITEM_COCOA');
  expect(h.log.at(-1)).toBe('say:konditer:factory.konditer_calm.cocoa_done');

  await h.click('to_yard');
  expect(h.log.at(-1)).toBe('goto:FACTORY:yard');
  await h.enter();                                               // Пряня ждёт во дворе и торопит
  expect(h.log.at(-1)).toBe('say:pryanya:factory.pryanya_waits.hurry');
  await h.click('pryanya_waits');
  expect(h.log.at(-1)).toBe('goto:SQUARE:sleigh');
  await h.click('to_alley');
  expect(h.log.at(-1)).toBe('goto:SQUARE:sleigh');
  expect(h.log.some(l => l.startsWith('goto:STATION'))).toBe(false);
});

test('отмена заказов и пропущенный разговор с Пряней не открывают примирение', async () => {
  const puzzles = { 'P-BAKE': false };
  const h = hallHarness({ puzzles });
  h.state.addItem('ITEM_SLEIGH_KEY');
  h.state.setFlag('FACTORY_SACKS_DONE'); h.state.setFlag('FACTORY_PRYANYA_FOUND');
  await h.click('konditer');
  expect(h.state.hasFlag('FACTORY_ORDERS_DONE')).toBe(false);
  expect(h.state.hasItem('ITEM_GIFT_STAR')).toBe(false);
  puzzles['P-BAKE'] = true;
  await h.click('konditer');
  await h.use('konditer', 'ITEM_SLEIGH_KEY');
  expect(h.state.hasItem('ITEM_SLEIGH_KEY')).toBe(true);
  expect(h.state.hasFlag('FACTORY_RECONCILED')).toBe(false);
  await h.click('pryanya');
  await h.click('konditer');
  expect(h.log.filter(l => l === 'puzzle:P-BAKE')).toHaveLength(2);
  await h.use('konditer', 'ITEM_SLEIGH_KEY');
  expect(h.state.hasFlag('FACTORY_RECONCILED')).toBe(true);
  expect(h.state.hasFlag('FAIR_GIFT_STAR_GONE')).toBe(true);
  expect(h.state.hasFlag('SQUARE_GIFT_BELL_GONE')).toBe(true);
});

test('старое сохранение после какао: кладовщик восстанавливает ключ только до открытия склада', async () => {
  const h = inHall();
  h.state.setFlag('FACTORY_MARM_COCOA');
  await h.click('marmeladych_chew');
  await h.click('marmeladych_chew');
  expect(h.count('ITEM_STORAGE_KEY')).toBe(1);
  await h.click('to_storage');
  await h.click('to_hall');
  await h.click('marmeladych_chew');
  expect(h.count('ITEM_STORAGE_KEY')).toBe(0);
});

test('мешки до вентиля: Кондитер ждёт глазурь и пробную партию', async () => {
  const h = inHall(); h.state.setFlag('FACTORY_STORAGE_OPEN'); h.state.setFlag('FACTORY_RECONCILED'); h.state.addItem('ITEM_VALVE');
  await h.enter('storage');
  await h.click('sacks');
  expect(h.state.hasFlag('FACTORY_SACKS_DONE')).toBe(true);
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(false);
  h.setScreen('hall');
  await h.click('konditer_calm');
  expect(h.log).not.toContain('puzzle:P-BAKE');
  await h.use('vat', 'ITEM_VALVE');
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(false);
  await h.click('konditer_calm');
  expect(h.log).toContain('puzzle:P-BAKE');
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(true);
});

test('до обоих ремонтов Кондитер называет и сахар, и глазурь', async () => {
  const h = inHall();
  h.state.setFlag('FACTORY_RECONCILED');
  await h.enter();
  await h.click('konditer_calm');
  expect(h.log).toContain('say:konditer:factory.need.both');
  expect(h.log).not.toContain('puzzle:P-BAKE');
});

test('старое сохранение с просьбой о помощи: записка М3 — ровно один раз', async () => {
  const h = hallHarness({ puzzles: { 'P-SACKS': false } });
  h.state.setFlag('FACTORY_STORAGE_OPEN');
  await h.enter('storage');
  await h.click('sacks');
  expect(h.log.filter(l => l === 'note:NOTE_M3')).toHaveLength(0);
  h.state.setFlag('FACTORY_SACKS_HELP');                          // новый экран показывает М3 сам, старый оставлял только флаг
  await h.click('sacks');
  await h.click('sacks');
  expect(h.log.filter(l => l === 'note:NOTE_M3')).toHaveLength(1);
  expect(h.state.hasFlag('FACTORY_SACKS_DONE')).toBe(false);
});

test('закрытую пробную партию можно открыть снова без расхода материалов', async () => {
  const puzzles = { 'P-BAKE': false };
  const h = hallHarness({ puzzles });
  for (const flag of ['FACTORY_RECONCILED', 'FACTORY_SACKS_DONE', 'FACTORY_VALVE_ON'] as const) h.state.setFlag(flag);
  await h.enter();
  await h.click('konditer_calm');
  expect(h.state.hasItem('ITEM_TRAIN_TICKET')).toBe(false);
  puzzles['P-BAKE'] = true;
  await h.click('konditer_calm');
  expect(h.state.hasItem('ITEM_TRAIN_TICKET')).toBe(true);
  await h.click('konditer_calm');
  expect(h.log.filter(entry => entry === 'puzzle:P-BAKE')).toHaveLength(2);
});

test('в сохранении с готовым цехом Кондитер выдаёт билет без пробной партии', async () => {
  const h = hallHarness();
  h.state.setFlag('FACTORY_RECONCILED');
  h.state.setFlag('FACTORY_DONE');
  await h.enter();
  await h.click('konditer_calm');
  expect(h.state.hasItem('ITEM_TRAIN_TICKET')).toBe(true);
  expect(h.log).not.toContain('puzzle:P-BAKE');
});

test('Мармеладыч успокаивается от какао, какао не кончается', async () => {
  const h = inHall(); await h.enter();
  await h.use('marmeladych', 'ITEM_COCOA');
  expect(h.state.hasItem('ITEM_COCOA')).toBe(true);
  expect(h.log).toContain('dialog:factory_marmeladych_cocoa');
  expect(h.log).toContain('say:marmeladych:factory.marm_cocoa.pryanya');
  expect(h.state.hasFlag('FACTORY_MARM_COCOA')).toBe(true);
  await h.click('marmeladych_chew');
  expect(h.log).toContain('say:marmeladych:factory.marmeladych_chew.pryanya');   // пока Пряня прячется — подсказка
  h.state.setFlag('FACTORY_PRYANYA_FOUND');
  await h.click('marmeladych_chew');
  expect(h.log).toContain('say:marmeladych:factory.marmeladych_chew.after');
});

test('Лёха находится в ресторане экспресса, а не в цеху', () => {
  const factory = parseTiledMap(readJson('assets/maps/factory_hall.json'));
  const dining = parseTiledMap(readJson('assets/maps/train_dining.json'));
  expect(factory.sprites.map(s => s.name)).not.toContain('lekha');
  expect(dining.sprites.map(s => s.name)).toContain('lekha');
});

test('тексты, хотспоты, точки фабрики согласованы', () => checkLevelData(FACTORY, expect));

test('район открывается со двора', () => expect(FACTORY.firstScreen).toBe('yard'));

test.each([
  [[], false], [['FACTORY_INTRO'], true], [['FACTORY_INTRO', 'FACTORY_DONE'], false],
] as const)('фабрика держит игрока: %s → %s', (flags, held) => {
  expect(factoryHoldsPlayer(f => (flags as readonly string[]).includes(f))).toBe(held);
});

test('двор: арка ведёт в цех, дорога — к саням', async () => {
  const h = harness(FACTORY);
  await h.click('to_hall');
  expect(h.log).toContain('goto:FACTORY:hall');
  h.setScreen('yard');
  await h.click('to_alley');
  expect(h.log).toContain('goto:SQUARE:sleigh');
});

test('трубы во дворе: холодные до вентиля, дымят после', async () => {
  const h = harness(FACTORY);
  await h.inspect('chimneys');
  expect(h.log.at(-1)).toBe('say:ksyusha:factory.chimneys.cold');
  h.state.setFlag('FACTORY_VALVE_ON');
  await h.inspect('chimneys');
  expect(h.log.at(-1)).toBe('say:ksyusha:factory.chimneys.smoke');
});

test.each([
  ['ovens', 'factory.ovens.cold', 'factory.ovens.burning'],
  ['conveyor', 'factory.conveyor.inspect', 'factory.conveyor.running'],
] as const)('осмотр «%s» меняется, когда цех заработал', async (id, before, after) => {
  const h = hallHarness();
  await h.inspect(id);
  expect(h.log.at(-1)).toBe(`say:ksyusha:${before}`);
  h.state.setFlag('FACTORY_VALVE_ON');
  await h.inspect(id);
  expect(h.log.at(-1)).toBe(`say:ksyusha:${after}`);
});

test('вентиль запускает цех: катсцена, реплика, сохранение; вентиль уходит один раз', async () => {
  const h = hallHarness();
  h.state.setFlag('FACTORY_RECONCILED'); h.state.addItem('ITEM_VALVE');
  await h.use('vat', 'ITEM_VALVE');
  const steps = ['cutscene:factory_launch', 'say:ksyusha:factory.vat.on', 'checkpoint'].map(line => h.log.indexOf(line));
  expect(steps.every(i => i >= 0)).toBe(true);
  expect(steps).toEqual([...steps].sort((a, b) => a - b));
  expect(h.state.hasItem('ITEM_VALVE')).toBe(false);
  expect(h.state.hasFlag('FACTORY_VALVE_ON')).toBe(true);
});

/** Ключ от саней: пока подарок не нужен, он висит в санях; берётся один раз. */
test('ключ лежит в санях, пока Ксюша не соберёт три воспоминания', async () => {
  const h = harness(SQUARE); h.setScreen('sleigh');
  h.state.setFlag('SLEIGH_MOVED');
  await h.click('sleigh_parked');
  expect(h.log.at(-1)).toBe('say:ksyusha:square.sleigh_parked.key_inside');
  expect(h.state.hasItem('ITEM_SLEIGH_KEY')).toBe(false);
  h.state.setFlag('FACTORY_INTRO'); h.state.setFlag('FACTORY_PRYANYA_HEARD');
  h.state.setFlag('FACTORY_MEM_BELL'); h.state.setFlag('FACTORY_MEM_HAT');
  await h.click('sleigh_parked');
  expect(h.count('ITEM_SLEIGH_KEY')).toBe(0);
  expect(h.log.at(-1)).toBe('say:ksyusha:square.sleigh_parked.why');
  h.state.setFlag('FACTORY_MEM_STAR');
  await h.click('sleigh_parked');
  expect(h.count('ITEM_SLEIGH_KEY')).toBe(1);
  expect(h.log.slice(-2)).toEqual(['checkpoint', 'say:ksyusha:square.sleigh_parked.key_take']);
  await h.click('sleigh_parked');
  expect(h.count('ITEM_SLEIGH_KEY')).toBe(1);
  expect(h.log.at(-1)).toBe('say:ksyusha:square.sleigh_parked.inspect');
});

test('с полными карманами ключ остаётся в санях', async () => {
  const h = harness(SQUARE); h.setScreen('sleigh');
  for (const f of ['SLEIGH_MOVED', 'FACTORY_PRYANYA_HEARD', 'FACTORY_MEM_BELL', 'FACTORY_MEM_STAR', 'FACTORY_MEM_WHEEL'] as const) h.state.setFlag(f);
  for (const filler of ['ITEM_TANGERINE', 'ITEM_SAUSAGE', 'ITEM_CORK', 'ITEM_BULB', 'ITEM_HOOK', 'ITEM_SHOVEL'] as const) h.state.addItem(filler);
  await h.click('sleigh_parked');
  expect(h.log.at(-1)).toBe('say:ksyusha:common.pickup_inventory_full');
  h.state.removeItem('ITEM_CORK');
  await h.click('sleigh_parked');
  expect(h.state.hasItem('ITEM_SLEIGH_KEY')).toBe(true);
});

test('за ключом Ксюшу выпускают в переулок, но не в город; после примирения — снова только цех', async () => {
  const hall = hallHarness();
  hall.state.setFlag('FACTORY_INTRO');
  await hall.click('to_yard');
  expect(hall.log.at(-1)).toBe('say:ksyusha:factory.to_square.blocked');
  hall.state.setFlag('FACTORY_PRYANYA_HEARD');
  await hall.click('to_yard');
  expect(hall.log.at(-1)).toBe('goto:FACTORY:yard');
  hall.setScreen('hall');
  hall.state.setFlag('FACTORY_RECONCILED');
  await hall.click('to_yard');
  expect(hall.log.at(-1)).toBe('say:ksyusha:factory.to_square.blocked');

  const alley = harness(SQUARE); alley.setScreen('sleigh');
  alley.state.setFlag('SLEIGH_MOVED'); alley.state.setFlag('FACTORY_INTRO'); alley.state.setFlag('FACTORY_PRYANYA_HEARD');
  await alley.click('to_square');
  expect(alley.log.at(-1)).toBe('say:ksyusha:square.to_square.gift_first');
  alley.state.setFlag('FACTORY_DONE');
  await alley.click('to_square');
  expect(alley.log.at(-1)).toBe('goto:SQUARE:square');
});

test('двор, первый приход: крик из арки, бумаги и дорога в цех — один раз', async () => {
  const h = harness(FACTORY);
  await h.enter();
  expect(h.log).toEqual(['say:konditer:factory.yard.shout', 'cutscene:factory_papers', 'dialog:factory_yard_shout', 'walkTo:hall_door', 'goto:FACTORY:hall']);
  await h.enter();
  const before = h.log.length;
  await h.enter('yard');
  expect(h.log).toHaveLength(before);
});

test('двор: старое сохранение с начатым цехом крика не слышит', async () => {
  const h = harness(FACTORY);
  h.state.setFlag('FACTORY_SACKS_DONE');
  await h.enter();
  expect(h.log).toEqual([]);
});

test('двор: Пряня ждёт до поездки, потом выходит Кондитер', async () => {
  const h = harness(FACTORY);
  const map = screenMap(FACTORY.screens.yard, readJson);
  const has = h.state.hasFlag.bind(h.state);
  const present = () => ['pryanya_waits', 'konditer_out'].filter(id => {
    const shown = isSpriteShown(map.sprites.find(s => s.name === id)!, has);
    expect(isHotspotActive(map.hotspots.find(s => s.id === id)!, has)).toBe(shown);
    return shown;
  });
  expect(present()).toEqual([]);
  for (const f of ['FACTORY_INTRO', 'FACTORY_RECONCILED', 'FACTORY_DONE'] as const) h.state.setFlag(f);
  expect(present()).toEqual(['pryanya_waits']);
  h.state.setFlag('FACTORY_PRYANYA_RODE');
  expect(present()).toEqual(['konditer_out']);
  h.state.addItem('ITEM_TRAIN_TICKET');
  await h.click('konditer_out');
  expect(h.log.at(-1)).toBe('dialog:factory_konditer_yard');
  h.state.setFlag('MIDNIGHT');
  await h.click('konditer_out');
  expect(h.log.at(-1)).toBe('say:konditer:factory.konditer_out.midnight');
});

test('в цехе после работы никого не двоится: Пряня и Кондитер уходят во двор', () => {
  const h = hallHarness();
  const map = screenMap(FACTORY.screens.hall, readJson);
  const shown = (id: string) => isSpriteShown(map.sprites.find(s => s.name === id)!, f => h.state.hasFlag(f));
  h.state.setFlag('FACTORY_RECONCILED');
  expect([shown('pryanya_ready'), shown('konditer_calm')]).toEqual([true, true]);
  h.state.setFlag('FACTORY_DONE');
  expect([shown('pryanya_ready'), shown('konditer_calm')]).toEqual([false, true]);
  h.state.setFlag('FACTORY_PRYANYA_RODE');
  expect(shown('konditer_calm')).toBe(false);
});
