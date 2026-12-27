import { expect, test } from 'vitest';
import { harness, readJson } from './harness';
import { availableTopics, finishTopic } from '../../src/game/talk/topics';
import type { TalksFile } from '../../src/game/data/schemas';
import { GameStateModel } from '../../src/state/GameStateModel';
import { screenMap } from '../../src/game/script/screenMap';
import { isHotspotActive } from '../../src/game/systems/hotspots';
import { TOPICS, questionsFor } from '../../src/puzzles/logic/case';
import { CONNECTIONS, findConnection, isCaseProven, visitsOpen } from '../../src/puzzles/logic/expressBoard';
import type { ItemId } from '../../src/game/data/types';
import { HOME } from '../../src/game/levels/HOME';
import { CHAPEL } from '../../src/game/levels/CHAPEL';
import { SQUARE } from '../../src/game/levels/SQUARE';
import { FAIR } from '../../src/game/levels/FAIR';
import { FACTORY } from '../../src/game/levels/FACTORY';
import { STATION } from '../../src/game/levels/STATION';
import { FOREST } from '../../src/game/levels/FOREST';
import { CAVE } from '../../src/game/levels/CAVE';

// Один инвентарь и набор улик на весь маршрут. Головоломки возвращают успех.
test('новая игра → праздник дома с единым инвентарём и уликами', async () => {
  const levels = { HOME, CHAPEL, SQUARE, FAIR, FACTORY, STATION, FOREST, CAVE };
  let state = new GameStateModel();
  let level = HOME;
  let game = harness(level, { state });
  async function follow() {
    for (let n = 0; n < 12; n++) {
      const target = game.destination;
      if (!target) return;
      level = levels[target.level];
      state.levelId = target.level;
      state.screenId = target.screen ?? level.firstScreen;
      game = harness(level, { state });
      await game.enter(state.screenId);
    }
    throw Error('Цикл переходов');
  }
  async function play(...actions: (string | [string, ItemId])[]) {
    for (const action of actions) {
      const [id, item] = typeof action === 'string' ? [action] : action;
      const where = `${level.levelId}/${game.screen} → ${id}`;
      const map = screenMap(level.screens[game.screen], readJson);
      expect(map.hotspots.some(h => h.id === id && isHotspotActive(h, f => state.hasFlag(f))), where).toBe(true);
      if (item) {
        expect(state.hasItem(item), where + ' ' + item).toBe(true);
        await game.use(id, item);
      } else await game.click(id);
      await follow();
    }
  }
  await game.enter();
  await follow();
  await play('table', 'fridge', ['sofa', 'ITEM_SAUSAGE'], 'door', 'snail', 'stairs', 'cabinet', 'to_chapel', 'door');
  await play('to_bar', 'hmurych', 'to_square', ['snowman', 'ITEM_CORK'], 'to_fair', 'to_backyard',
    ['shed', 'ITEM_SHOVEL'], 'chest', 'hook', 'lever', 'to_entrance', ['blesk', 'ITEM_HOOK'],
    'to_backyard', ['generator', 'ITEM_BULB'], 'to_square');
  await play('to_factory', ['sleigh', 'ITEM_SLEIGH_KEY'], 'to_factory', ['marmeladych', 'ITEM_COCOA'],
    'to_storage', 'paws', 'sacks', 'to_hall', 'konditer', 'conveyor', 'pryanya',
    'gift_hat', ['pryanya', 'ITEM_GIFT_HAT'], 'to_storage', 'gift_wheel', 'to_hall',
    ['pryanya', 'ITEM_GIFT_WHEEL'], 'to_yard', 'gift_star', 'to_hall', ['pryanya', 'ITEM_GIFT_STAR'],
    'to_yard', 'to_alley', 'sleigh_parked', 'to_factory', 'to_hall', ['konditer', 'ITEM_SLEIGH_KEY'],
    ['vat', 'ITEM_VALVE'], 'konditer_calm', 'to_yard', 'to_alley', 'to_square');
  // Продолжить с билетом после перезагрузки.
  const saved = state.toSaveData();
  state = new GameStateModel();
  state.loadFrom(saved);
  game = harness(level, { state });
  await game.enter(state.screenId ?? level.firstScreen);
  await follow();
  await play('to_station', ['walrus', 'ITEM_TRAIN_TICKET'], 'train_door', 'tea', 'pillow',
    'to_corridor', 'wet_tracks', 'door_left', 'bucket', 'order_drawer', 'saucer', 'to_corridor',
    'to_platform', 'bin', 'snow_edge', 'train_door', 'to_dining', 'napkin', 'dinner_ticket', 'fifa',
    ['plombir', 'ITEM_BUCKET_SNOW'], ['samovarova', 'ITEM_BUCKET_WATER'], 'to_corridor_rear',
    ['door_peacock', 'ITEM_PEACOCK_KEY'], ['door_plombir', 'ITEM_HEATER'], 'sandals', 'slippers', 'snapshot',
    'to_corridor', 'station_time', 'feather', 'icicle', 'to_dining', ['fifa', 'ITEM_FEATHER'],
    ['ledenchik', 'ITEM_ICICLE'], 'to_corridor', 'door_third', 'hat', 'watch_case', 'to_corridor',
    'door_left', 'passenger_list', 'to_corridor', 'to_dining', ['samovarova', 'ITEM_PASSENGER_LIST']);
  const talks: TalksFile = readJson('data/talks.json');
  for (const [who, id] of [['peacock', 'told'], ['fifa', 'trade']] as const) {
    const topic = availableTopics(talks[who], who, state).find(t => t.id === id);
    expect(topic, id).toBeDefined();
    finishTopic(state, who, topic!);
  }
  await play('to_corridor_rear', 'door_ledenchik', 'wrapper', 'candy_table', 'to_corridor', 'to_dining',
    ['fifa', 'ITEM_FOIL'], ['peacock_tail', 'ITEM_LIPSTICK'], 'music_stand', 'earplug_packet',
    'to_corridor', 'to_dining');
  // Имитируем выбор доступных показаний и соединение карточек в интерфейсе расследования.
  for (const topic of TOPICS) {
    await play(topic.who === 'peacock' ? 'peacock_tail' : topic.who);
    expect(questionsFor(state, topic.who)).toContainEqual(topic);
    state.setFlag(topic.flag);
  }
  await play('to_corridor', 'door_bryuzgin', 'bryuzgin', 'to_corridor', 'to_dining');
  for (const edge of CONNECTIONS) {
    if (visitsOpen(state)) state.setFlag('EXPRESS_VISITS_DONE');
    expect(findConnection(state, ...edge.pair), edge.flag).toEqual(edge);
    if (edge.after) expect(state.hasFlag(edge.after), edge.after).toBe(true);
    state.setFlag(edge.flag);
  }
  expect(isCaseProven(state)).toBe(true);
  await play('board', 'fifa_finale', 'to_corridor', 'to_platform', 'to_square', 'tree', ['tree', 'ITEM_STAR'], 'to_square');
  await play('to_chapel', 'snail', 'to_chapel', 'door', 'gate', 'owl', 'to_forest', 'call', 'call', 'call',
    'to_cave', 'vasilisa', 'mechanism');
  expect(game.screen).toBe('party');
  expect(state.hasFlag('GAME_COMPLETED')).toBe(true);
});
