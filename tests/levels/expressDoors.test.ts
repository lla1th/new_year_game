import { describe, expect, test } from 'vitest';
import { harness, readJson, ru } from './harness';
import { NavGrid } from '../../src/game/nav/NavGrid';
import { screenMap } from '../../src/game/script/screenMap';
import { hitTestHotspots } from '../../src/game/systems/hotspots';
import { STATION } from '../../src/game/levels/STATION';
import { availableTopics, finishTopic } from '../../src/game/talk/topics';
import type { TalksFile } from '../../src/game/data/schemas';
import { GOALS } from '../../src/game/levels/goals';
import { doorHint } from '../../src/game/levels/doorHints';
import { GameStateModel } from '../../src/state/GameStateModel';
import { loadGame, SAVE_KEY } from '../../src/state/SaveService';
import type { ClueId, FlagId, ItemId } from '../../src/game/data/types';

type H = ReturnType<typeof harness>;
function start(): H {
  const h = harness(STATION);
  h.state.setFlag('STATION_TURNSTILE_OPEN');
  h.state.setFlag('EXPRESS_ENTERED');
  h.state.addItem('ITEM_COCOA');
  return h;
}
const at = async (h: H, screen: string, act: () => Promise<unknown>) => { h.setScreen(screen); await act(); };

/** Общее начало: ведёрко, снег, Пломбир. */
async function cool(h: H): Promise<void> {
  await at(h, 'samovarova', () => h.click('bucket'));
  await at(h, 'platform', () => h.click('snow_edge'));
  await at(h, 'dining', () => h.use('plombir', 'ITEM_BUCKET_SNOW'));
}
async function unlockPeacock(h: H): Promise<void> {
  await at(h, 'corridor_rear', () => h.use('door_peacock', 'ITEM_PEACOCK_KEY'));
  expect(h.screen).toBe('corridor_rear');
  expect(h.state.hasFlag('EXP_GROMOV_HEARD')).toBe(true);
}
async function openPlombir(h: H): Promise<void> {
  await at(h, 'dining', () => h.use('samovarova', 'ITEM_BUCKET_WATER'));
  await at(h, 'corridor_rear', () => h.use('door_plombir', 'ITEM_HEATER'));
}
async function shape(h: H): Promise<void> {
  await at(h, 'corridor_rear', () => h.click('feather'));
  await at(h, 'dining', () => h.use('fifa', 'ITEM_FEATHER'));
}
async function cane(h: H): Promise<void> {
  await at(h, 'corridor_rear', () => h.click('icicle'));
  await at(h, 'dining', () => h.use('ledenchik', 'ITEM_ICICLE'));
}

describe('запертые купе экспресса', () => {
  test('перо можно отдать Фифе ещё до получения ключа маркиза', async () => {
    const h = start();
    await shape(h);
    expect(h.state.hasFlag('EXP_KEY_SHAPE')).toBe(true);
    expect(h.state.hasFlag('EXP_PEACOCK_UNLOCKED')).toBe(false);
    await at(h, 'corridor_rear', () => h.click('feather'));
    expect(h.state.hasItem('ITEM_FEATHER')).toBe(false);
  });

  test('запертая дверь не пускает и говорит, что ей нужно; остальные открыты', async () => {
    const h = start();
    for (const [screen, door, cabin] of [['corridor_rear', 'door_peacock', 'peacock'], ['corridor_rear', 'door_plombir', 'plombir'], ['corridor', 'door_third', 'fifa']] as const) {
      h.setScreen(screen);
      for (const act of [h.click, h.inspect]) {
        await act(door);
        expect(h.screen).toBe(screen);
        expect(h.log.filter(line => line !== 'checkpoint').at(-1)).toBe(`say:ksyusha:station.doors.${cabin}.locked`);
      }
    }
    await at(h, 'corridor', () => h.click('door_left'));
    expect(h.screen).toBe('samovarova');
    await at(h, 'corridor', () => h.click('door_bryuzgin'));
    expect(h.screen).toBe('compartment');
    await at(h, 'corridor_rear', () => h.click('door_ledenchik'));
    expect(h.screen).toBe('ledenchik');
  });

  for (const shapeFirst of [true, false]) {
    test(`купе Фифы и Пломбира открываются при закрытой двери Белопера, ${shapeFirst ? 'сначала форма ключа' : 'сначала трость'}`, async () => {
      const h = start();
      await cool(h);
      expect(h.state.inventory).toEqual(['ITEM_COCOA', 'ITEM_PEACOCK_KEY', 'ITEM_BUCKET_WATER']);
      const steps = [async () => { await unlockPeacock(h); await shape(h); }, async () => { await openPlombir(h); await cane(h); }];
      if (!shapeFirst) steps.reverse();
      await steps[0]();
      expect(h.state.hasItem('ITEM_CANDY_KEY')).toBe(false);
      await steps[1]();
      expect(h.state.inventory).toEqual(['ITEM_COCOA', 'ITEM_CANDY_KEY']);
      await at(h, 'corridor', () => h.use('door_third', 'ITEM_CANDY_KEY'));
      expect(h.state.inventory).toEqual(['ITEM_COCOA']);
      expect(h.state.hasFlag('EXP_DOOR_PEACOCK')).toBe(false);
      for (const [screen, door, cabin] of [['corridor_rear', 'door_plombir', 'plombir'], ['corridor', 'door_third', 'fifa']] as const) {
        await at(h, screen, () => h.click(door));
        expect(h.screen).toBe(cabin);
      }
    });
  }

  test('Громов держит отпертое купе до извинения маркиза, а повторно находку не взять', async () => {
    const h = start();
    await cool(h);
    await at(h, 'corridor_rear', () => h.click('door_peacock'));
    expect(h.screen).toBe('corridor_rear');
    expect(h.state.hasItem('ITEM_PEACOCK_KEY')).toBe(false);
    expect(h.state.hasFlag('EXP_DOOR_PEACOCK')).toBe(false);
    expect(h.log).toContain('dialog:express_gromov_door');
    expect(doorHint('cry', f => h.state.hasFlag(f))).toBe('hint.EXPRESS_DOORS.list');
    await h.inspect('door_peacock');
    expect(h.log.at(-1)).toBe('say:ksyusha:station.doors.peacock.held');
    await h.click('door_peacock');
    expect(h.screen).toBe('corridor_rear');
    expect(h.state.hasFlag('EXP_DOOR_PEACOCK')).toBe(false);
    await at(h, 'samovarova', () => h.click('bucket'));
    expect(h.state.hasItem('ITEM_BUCKET')).toBe(false);
  });

  test('до каждого нового места можно дойти от любого входа, и нажатие попадает в него', () => {
    for (const [screen, id, flags] of [['samovarova', 'bucket', []], ['platform', 'snow_edge', ['STATION_TURNSTILE_OPEN']], ['corridor_rear', 'feather', []],
      ['corridor_rear', 'icicle', ['EXP_DOOR_PLOMBIR']], ['dining', 'cane', []]] as const) {
      const map = screenMap(STATION.screens[screen], readJson);
      const spot = map.hotspots.find(h => h.id === id)!;
      const grid = new NavGrid(map.walkable, map.blockers, 16, map.widthPx);
      for (const [name, from] of Object.entries(map.points)) {
        if (!name.startsWith('spawn')) continue;
        expect(grid.findPath(from, spot.approach).at(-1), `${screen}:${id} от ${name}`).toEqual(spot.approach);
      }
      const mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2;
      const center = { x: mid(spot.shape.map(p => p.x)), y: mid(spot.shape.map(p => p.y)) };
      expect(hitTestHotspots(map.hotspots, center, f => (flags as readonly string[]).includes(f))?.id).toBe(id);
    }
  });

  test('ошибки не тратят предметы', async () => {
    const h = start();
    await at(h, 'corridor_rear', () => h.use('door_plombir', 'ITEM_COCOA'));
    expect(h.log.at(-1)).toBe('say:ksyusha:station.doors.plombir.cocoa');
    await at(h, 'platform', () => h.click('snow_edge'));
    expect(h.log.at(-1)).toBe('say:ksyusha:station.doors.snow.look');
    await at(h, 'dining', () => h.click('cane'));
    expect(h.state.inventory).toEqual(['ITEM_COCOA']);
  });

  test('после осмотра двери Пломбира можно спросить про ключ по желанию', async () => {
    const h = start();
    const talks: TalksFile = readJson('data/talks.json');
    const question = () => availableTopics(talks.plombir, 'plombir', h.state).find(t => t.id === 'key');
    expect(question()).toBeUndefined();
    await at(h, 'corridor_rear', () => h.click('door_peacock'));
    await at(h, 'dining', () => h.click('plombir'));
    expect(h.state.hasFlag('EXP_ASKED_KEY')).toBe(false);
    expect(question()?.dialog).toBe('express_door_key');
    finishTopic(h.state, 'plombir', question()!);
    expect(question()).toBeUndefined();
    expect(h.state.hasFlag('EXP_ASKED_KEY')).toBe(true);
  });

  test('все реплики этих задач есть в текстах', async () => {
    const h = start();
    for (const [screen, door] of [['corridor_rear', 'door_peacock'], ['corridor_rear', 'door_plombir'], ['corridor', 'door_third']] as const) await at(h, screen, () => h.click(door));
    for (const who of ['plombir', 'samovarova', 'fifa']) await at(h, 'dining', () => h.click(who));
    await at(h, 'dining', () => h.click('cane'));
    await h.inspect('cane');
    await cool(h); await unlockPeacock(h); await shape(h); await openPlombir(h); await cane(h);
    await at(h, 'corridor', () => h.click('door_third'));
    expect(h.state.hasFlag('EXP_DOOR_FIFA')).toBe(true);
    const keys = h.log.filter(line => line.startsWith('say:')).map(line => line.split(':')[2]);
    expect(keys.filter(key => !ru[key])).toEqual([]);
  });
});

describe('подсказки к купе', () => {
  const walk = (stage: Parameters<typeof doorHint>[0], order: FlagId[]) => {
    const flags = new Set<FlagId>();
    const hint = () => doorHint(stage, flag => flags.has(flag))?.replace('hint.EXPRESS_DOORS.', '');
    return [hint(), ...order.map(flag => { flags.add(flag); return hint(); })];
  };

  test('каждый шаг ведёт к следующему', () => {
    expect(walk('cry', ['EXP_BUCKET_TAKEN', 'EXP_BUCKET_FILLED', 'EXP_PLOMBIR_COOLED', 'EXP_DOOR_PEACOCK']))
      .toEqual(['bucket', 'snow', 'cool', 'key', undefined]);
    expect(walk('snow', ['EXP_BUCKET_TAKEN', 'EXP_BUCKET_FILLED', 'EXP_PLOMBIR_COOLED', 'EXP_HEATER_GOT', 'EXP_DOOR_PLOMBIR']))
      .toEqual(['bucket', 'snow', 'cool', 'water', 'heater', undefined]);
    expect(walk('theft', ['EXP_PLOMBIR_COOLED', 'EXP_FEATHER_TAKEN', 'EXP_KEY_SHAPE', 'EXP_HEATER_GOT', 'EXP_DOOR_PLOMBIR',
      'EXP_ICICLE_TAKEN', 'EXP_CANE_TAKEN', 'EXP_DOOR_FIFA']))
      .toEqual(['feather', 'feather', 'shape', 'water', 'heater', 'icicle', 'swap', 'candy', undefined]);
    expect(walk('blood', [])).toEqual([undefined]);
  });

  test('Шпиц подсказывает дверь на третьем вопросе', () => {
    const goal = GOALS.find(g => g.flag === 'EXPRESS_SOLVED')!;
    const flags = new Set<FlagId>(['EXPRESS_ENTERED', 'EXPRESS_LINK_SAMPLE', 'EXPRESS_LINK_STAIN']);
    expect(goal.contextualHint!(f => flags.has(f))).toBe('hint.EXPRESS_SOLVED.tea');
    flags.add('EXPRESS_LINK_POUR');
    expect(goal.contextualHint!(f => flags.has(f))).toBe('hint.EXPRESS_DOORS.bucket');
  });

  test('у каждой подсказки есть текст', () => {
    for (const id of ['bucket', 'snow', 'cool', 'key', 'water', 'heater', 'feather', 'shape', 'icicle', 'swap', 'candy']) expect(ru[`hint.EXPRESS_DOORS.${id}`], id).toBeDefined();
  });
});

describe('сохранения экспресса', () => {
  function load(edit: (s: GameStateModel) => void): H {
    const old = new GameStateModel();
    old.levelId = 'STATION'; old.screenId = 'dining';
    for (const f of ['STATION_TURNSTILE_OPEN', 'EXPRESS_ENTERED', 'TOWER_LOUPE_GOT'] as const) old.setFlag(f);
    edit(old);
    const store = new Map([[SAVE_KEY, JSON.stringify(old.toSaveData())]]);
    const h = harness(STATION);
    h.state.loadFrom(loadGame({ getItem: (k: string) => store.get(k) ?? null } as Storage)!);
    return h;
  }
  const doors = (h: H) => (['EXP_DOOR_PEACOCK', 'EXP_DOOR_PLOMBIR', 'EXP_DOOR_FIFA'] as const).map(f => h.state.hasFlag(f));

  test('после загрузки с отпертым замком можно поговорить через дверь без ключа', async () => {
    const h = load(s => {
      s.screenId = 'corridor_rear';
      s.setFlag('EXP_PLOMBIR_COOLED');
      s.setFlag('EXP_PEACOCK_UNLOCKED');
    });
    expect(h.state.hasFlag('EXP_DOOR_PEACOCK')).toBe(false);
    await at(h, 'corridor_rear', () => h.inspect('door_peacock'));
    expect(h.log.at(-1)).toBe('say:ksyusha:station.doors.peacock.stuck');
    await at(h, 'corridor_rear', () => h.click('door_peacock'));
    expect(h.screen).toBe('corridor_rear');
    await h.inspect('door_peacock');
    expect(h.log.at(-1)).toBe('say:ksyusha:station.doors.peacock.held');
  });

  test('открыто там, где Ксюша уже была', () => {
    expect(doors(load(() => {}))).toEqual([false, false, false]);
    expect(doors(load(s => { s.addClue('CLUE_EARPLUGS'); }))).toEqual([true, false, false]);
    expect(doors(load(s => { s.screenId = 'plombir'; }))).toEqual([false, true, false]);
    expect(doors(load(s => { s.setFlag('EXPRESS_VERDICT'); }))).toEqual([true, true, true]);
  });

  // Любое сочетание уже осмотренных купе: остальные двери открываются, лишних предметов не остаётся.
  const CLUES: ClueId[] = ['CLUE_PEACOCK_PROGRAM', 'CLUE_SANDAL', 'CLUE_WATCH_HAT'];
  for (let mask = 0; mask < 8; mask++) test(`задачи проходимы, осмотрено: ${mask.toString(2).padStart(3, '0')}`, async () => {
    const h = load(s => CLUES.forEach((clue, i) => { if (mask & 1 << i) s.addClue(clue); }));
    const has = (item: ItemId) => h.state.hasItem(item);
    if (!h.state.hasFlag('EXP_BUCKET_TAKEN')) await cool(h);
    if (has('ITEM_PEACOCK_KEY')) await unlockPeacock(h);
    if (has('ITEM_BUCKET_WATER')) await openPlombir(h);
    if (!h.state.hasFlag('EXP_FEATHER_TAKEN')) await shape(h);
    if (!h.state.hasFlag('EXP_ICICLE_TAKEN')) await cane(h);
    if (has('ITEM_CANDY_KEY')) await at(h, 'corridor', () => h.click('door_third'));
    expect(doors(h)).toEqual([Boolean(mask & 1), true, true]);
    if (!(mask & 1)) expect(h.state.hasFlag('EXP_GROMOV_HEARD')).toBe(true);
    expect(h.state.inventory).toEqual([]);
  });
});
