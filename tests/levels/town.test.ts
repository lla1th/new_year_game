import { expect, test } from 'vitest';
import { dialogs, harness, ru } from './harness';
import { SQUARE } from '../../src/game/levels/SQUARE';
import { FAIR } from '../../src/game/levels/FAIR';
import { STATION } from '../../src/game/levels/STATION';
import { FACTORY } from '../../src/game/levels/FACTORY';
import { CAVE } from '../../src/game/levels/CAVE';
import { townLeads } from '../../src/scenes/town';
import { passengerPlaces } from '../../src/scenes/station/passengers';
import { DialogQueue, type DialogQueueLine } from '../../src/ui/dialogQueue';
import type { FlagId } from '../../src/game/data/types';

test.each([true, false])('сравнить часы до ярмарки, сначала бар — %s', async barFirst => {
  const bar = harness(SQUARE), station = harness(STATION);
  bar.setScreen('bar');
  const first = barFirst ? bar : station;
  const last = barFirst ? station : bar;
  first.state.setFlag('SQUARE_REACHED');
  expect(townLeads(f => first.state.hasFlag(f), () => false)).toEqual([
    'town.lead.fair', 'town.lead.tree', 'town.lead.bar', 'town.lead.rail', 'town.lead.locals',
  ]);
  await first.click(barFirst ? 'bar_clock' : 'walrus');
  Object.assign(last.state.flags, first.state.flags);
  await last.click(barFirst ? 'walrus' : 'bar_clock');
  await last.click(barFirst ? 'walrus' : 'bar_clock');
  expect(last.log.filter(x => x === 'dialog:town_compare')).toHaveLength(1);
  expect(last.state.hasFlag('SQUARE_TOWN_COMPARE')).toBe(true);
  expect(station.state.hasFlag('STATION_TURNSTILE_OPEN')).toBe(false);
  expect(last.state.hasFlag('FAIR_LIT')).toBe(false);
});

test('вывеска проходит круг, билет по-прежнему проверяют отдельно', async () => {
  const fair = harness(FAIR), bar = harness(SQUARE), factory = harness(FACTORY), rail = harness(STATION);
  fair.state.setFlag('FAIR_LIT');
  await fair.click('guest1');
  bar.setScreen('bar');
  await bar.inspect('bar_sign');
  expect(bar.state.hasFlag('SQUARE_TOWN_STAMP')).toBe(false);
  Object.assign(bar.state.flags, fair.state.flags);
  await bar.inspect('bar_sign');
  Object.assign(factory.state.flags, bar.state.flags);
  factory.state.setFlag('FACTORY_PRYANYA_RODE');
  await factory.click('konditer_out');
  Object.assign(rail.state.flags, factory.state.flags);
  await rail.click('walrus');
  expect(rail.state.hasFlag('STATION_TURNSTILE_OPEN')).toBe(false);
  Object.assign(fair.state.flags, rail.state.flags);
  await fair.click('guest1');
  await fair.click('guest1');
  expect(fair.log.filter(x => x === 'dialog:town_thanks')).toHaveLength(1);
  expect(fair.state.hasFlag('SQUARE_TOWN_THANKS')).toBe(true);
});

test('в блокноте различаются текущая компания и следующая остановка', () => {
  const flags = new Set<FlagId>(['EXP_AT_ICE', 'EXPRESS_LINK_STAIN', 'EXPRESS_LINK_CRY', 'EXP_GOSSIP_ICE']);
  const has = (f: FlagId) => flags.has(f);
  expect(passengerPlaces(has)[1]).toEqual({ room: 'corridor', people: ['samovarova', 'plombir'] });
  expect(passengerPlaces(has, true)[1]).toEqual({ room: 'corridor_rear', people: ['peacock', 'plombir'] });
  flags.add('EXPRESS_VERDICT');
  expect(passengerPlaces(has, true)[0].people).toHaveLength(5);
});

test.each(['town_bar_time', 'town_rail_time', 'town_press'])('%s даёт переспросить и закончить разговор', id => {
  const q = new DialogQueue();
  let rounds = 0;
  q.enqueue({ lines: [...dialogs[id]] as DialogQueueLine[], onDone: () => {} });
  for (let i = 0; i < 30 && q.active; i++) {
    const line = q.line!;
    expect(ru[line.key]).toBeTruthy();
    if (!line.choices) q.advance();
    else {
      const correct = rounds++ > 0;
      q.choose(line.choices.find(c => c.correct === correct)!);
    }
  }
  expect(q.active).toBe(false);
  expect(rounds).toBe(2);
});

test('Громов появляется в списке после визита и присоединяется к общему столу', () => {
  const flags = new Set<FlagId>([
    'EXPRESS_LINK_SAMPLE', 'EXPRESS_LINK_STAIN', 'EXPRESS_LINK_POUR', 'EXPRESS_LINK_CRY',
    'EXPRESS_LINK_SNOW', 'EXPRESS_LINK_PRANK', 'EXPRESS_LINK_THEFT', 'EXP_GOSSIP_KEY',
  ]);
  const has = (f: FlagId) => flags.has(f);
  expect(passengerPlaces(has).flatMap(group => group.people)).not.toContain('gromov');
  flags.add('EXP_GROMOV_LEFT');
  expect(passengerPlaces(has)[1]).toEqual({ room: 'peacock', people: ['gromov'] });
  expect(passengerPlaces(has, true)[0].people).toContain('gromov');
});

test('обещание в пещере после двух осмотров, детали и башня сохраняются', async () => {
  const h = harness(CAVE);
  await h.click('drawing');
  await h.inspect('board');
  await h.click('drawing');
  await h.click('vasilisa');
  expect(h.log.filter(x => x === 'dialog:cave_pictures_read')).toHaveLength(1);
  expect(h.log).toContain('say:ksyusha:cave.promise');
  expect(h.state.parts).toHaveLength(3);
  expect(h.log.at(-1)).toBe('goto:CHAPEL:tower');
});
