import { describe, expect, test } from 'vitest';
import { harness, readJson, ru } from './harness';
import { STATION } from '../../src/game/levels/STATION';
import { doorHint } from '../../src/game/levels/doorHints';
import { GOSSIPS } from '../../src/scenes/station/gossip';
import { NavGrid } from '../../src/game/nav/NavGrid';
import { screenMap } from '../../src/game/script/screenMap';
import { availableTopics, finishTopic } from '../../src/game/talk/topics';
import { SUSPECT_IDS } from '../../src/puzzles/logic/case';
import { CONNECTIONS, visitsOpen } from '../../src/puzzles/logic/expressBoard';
import { GameStateModel } from '../../src/state/GameStateModel';
import type { TalkResult, TalksFile } from '../../src/game/data/schemas';
import type { FlagId } from '../../src/game/data/types';

const talks: TalksFile = readJson('data/talks.json');

/** Ресторан без разговоров между соседями: они мешают считать шаги. */
function start(talk?: TalkResult) {
  const h = harness(STATION, { talk });
  for (const flag of ['EXPRESS_ENTERED', 'EXPRESS_LEKHA_BRIEFED', ...GOSSIPS.map(g => g.seen)] as FlagId[]) h.state.setFlag(flag);
  return h;
}

function startAfterCooling() {
  const h = start();
  h.state.setFlag('EXP_PLOMBIR_COOLED');
  h.state.addItem('ITEM_PEACOCK_KEY');
  return h;
}
type H = ReturnType<typeof start>;
const at = async (h: H, screen: string, act: () => Promise<unknown>) => { h.setScreen(screen); await act(); };

function choose(h: H, who: string, id: string) {
  const topic = availableTopics(talks[who], who, h.state).find(t => t.id === id);
  expect(topic, id).toBeDefined();
  finishTopic(h.state, who, topic!);
}

const STEPS: [FlagId, string, (h: H) => Promise<unknown>][] = [
  ['EXP_GROMOV_HEARD', 'key', h => at(h, 'corridor_rear', () => h.click('door_peacock'))],
  ['EXP_GROMOV_LIST', 'list', h => at(h, 'samovarova', () => h.click('passenger_list'))],
  ['EXP_GROMOV_NAME', 'steam', h => at(h, 'dining', () => h.use('samovarova', 'ITEM_PASSENGER_LIST'))],
  ['EXP_GROMOV_TOLD', 'tell', async h => choose(h, 'peacock', 'told')],
  ['EXP_GROMOV_TRADE', 'lipstick', async h => choose(h, 'fifa', 'trade')],
  ['EXP_GROMOV_FOIL', 'foil', h => at(h, 'ledenchik', () => h.click('candy_table'))],
  ['EXP_GROMOV_LIPSTICK', 'trade', h => at(h, 'dining', () => h.use('fifa', 'ITEM_FOIL'))],
  ['EXP_GROMOV_READY', 'saucer', h => at(h, 'dining', () => h.use('peacock', 'ITEM_LIPSTICK'))],
  ['EXP_GROMOV_OPEN', 'enter', h => h.enter('corridor_rear')],
  ['EXP_GROMOV_BOOK', 'enter', async h => {
    expect(h.screen).toBe('peacock');
    await h.enter('peacock');
  }],
];

describe('суфлёр Громов', () => {
  test('цепочка проходится по подсказкам, и ничего лишнего не остаётся', async () => {
    const h = startAfterCooling();
    for (const [flag, hint, act] of STEPS) {
      expect(doorHint('visits', f => h.state.hasFlag(f))).toBe(`hint.EXPRESS_DOORS.${hint}`);
      expect(ru[`hint.EXPRESS_DOORS.${hint}`]).toBeDefined();
      expect(h.state.hasFlag(flag), flag).toBe(false);
      if (!h.state.hasFlag('EXP_GROMOV_OPEN')) expect(h.state.hasFlag('EXP_DOOR_PEACOCK')).toBe(false);
      await act(h);
      if (flag === 'EXP_GROMOV_NAME') {
        await at(h, 'corridor_rear', () => h.click('door_peacock'));
        expect(h.log).toContain('dialog:express_gromov_named');
        expect(h.screen).toBe('corridor_rear');
      }
      if (flag === 'EXP_GROMOV_OPEN') {
        expect(h.log).toContain('anim:express_beloper_knock');
        expect(h.state.hasFlag('EXP_DOOR_PEACOCK')).toBe(true);
        expect(h.screen).toBe('peacock');
      }
      expect(h.state.hasFlag(flag), flag).toBe(true);
    }
    expect(doorHint('visits', f => h.state.hasFlag(f))).toBeUndefined();
    expect(h.state.inventory).toEqual([]);
    expect(h.log).toContain('dialog:express_gromov_meeting');
    await h.click('to_corridor');
    expect(h.state.hasFlag('EXP_GROMOV_LEFT')).toBe(true);
    await h.enter('corridor_rear');
    expect(h.screen).toBe('corridor_rear');
    expect(h.log.filter(line => line === 'anim:express_beloper_knock')).toHaveLength(1);
    expect(STATION.screens).not.toHaveProperty('gromov');
    await h.click('door_peacock');
    expect(h.screen).toBe('peacock');
  });

  test('раньше времени ни список, ни фантик не взять', async () => {
    const h = startAfterCooling();
    const before = [...h.state.inventory];
    await at(h, 'samovarova', () => h.click('passenger_list'));
    expect(h.state.inventory).toEqual(before);
    await at(h, 'ledenchik', () => h.click('candy_table'));
    expect(h.state.inventory).toEqual(before);
    await STEPS[0][2](h);
    expect(h.state.inventory).toEqual([]);
    await h.click('door_peacock');
    expect(h.screen).toBe('corridor_rear');
    expect(h.log.at(-1)).toBe('say:gromov:station.gromov.again');
  });

  test('порядок визитов открывается только с книгой Громова', () => {
    const state = new GameStateModel();
    for (const { flag } of CONNECTIONS) if (!['EXPRESS_LINK_TIME', 'EXPRESS_LINK_FROZEN', 'EXPRESS_LINK_ALONE'].includes(flag)) state.setFlag(flag);
    expect(visitsOpen(state)).toBe(false);
    expect(ru['express.stage.steps']).toBeDefined();
    state.setFlag('EXP_GROMOV_BOOK');
    expect(visitsOpen(state)).toBe(true);
  });

  test('после раскрытого дела без Громова разговор не заводит в тупик', async () => {
    const h = start();
    h.state.setFlag('EXPRESS_VERDICT');
    await at(h, 'peacock', () => h.click('gromov'));
    expect(h.log).toContain('say:gromov:station.gromov.late');
    expect(h.state.hasFlag('EXP_GROMOV_HEARD')).toBe(false);
    await at(h, 'samovarova', () => h.click('passenger_list'));
    expect(h.state.inventory).toEqual([]);
  });

  test('к новым местам можно дойти', () => {
    for (const [screen, ids] of [['samovarova', ['passenger_list']], ['ledenchik', ['candy_table']], ['peacock', ['gromov', 'music_stand', 'earplug_packet', 'to_corridor']]] as const) {
      const map = screenMap(STATION.screens[screen], readJson);
      const grid = new NavGrid(map.walkable, map.blockers, 16, map.widthPx);
      for (const id of ids) {
        const { approach } = map.hotspots.find(h => h.id === id)!;
        for (const [name, from] of Object.entries(map.points)) if (name.startsWith('spawn')) expect(grid.findPath(from, approach).at(-1), `${screen}:${id} от ${name}`).toEqual(approach);
      }
    }
  });
});

describe('разговор с пассажиром', () => {
  test('находки показываются только из меню', async () => {
    const h = start(undefined);
    const quiet = harness(STATION, { talk: 'idle' });
    for (const flag of GOSSIPS.map(g => g.seen)) quiet.state.setFlag(flag);
    await at(h, 'dining', () => h.click('samovarova'));
    expect(h.log).toContain('puzzle:P-ASK-SAMOVAROVA');
    quiet.state.setFlag('EXPRESS_LINK_STAIN');
    await at(quiet, 'dining', () => quiet.click('samovarova'));
    expect(quiet.log).not.toContain('puzzle:P-ASK-SAMOVAROVA');
    expect(quiet.log.some(line => line.includes('express.ask.search'))).toBe(false);
  });

  test('«Спросить о находке» доступно и после первого ответа', () => {
    const state = new GameStateModel();
    const ids = () => availableTopics(talks.samovarova, 'samovarova', state).map(t => t.id);
    expect(ids()).not.toContain('evidence');
    state.addClue('CLUE_SALT');
    expect(ids()).toContain('evidence');
    state.markTalkSeen('CLUE_SALT');
    expect(ids()).toContain('evidence');
  });

  test('темы пассажиров одноразовые, находка открывает новую, а пустому меню есть замена', () => {
    for (const id of [...SUSPECT_IDS, 'gromov'] as const) {
      const def = talks[id];
      expect(ru[def.idle!], id).toBeDefined();
      for (const topic of def.topics) if (!topic.evidence) expect(topic.once, `${id}.${topic.id}`).toBe(true);
    }
    const state = new GameStateModel();
    const ids = () => availableTopics(talks.plombir, 'plombir', state).map(t => t.id);
    expect(ids()).not.toContain('photo');
    state.addClue('CLUE_SNAPSHOT');
    expect(ids()).toContain('photo');
  });
});
