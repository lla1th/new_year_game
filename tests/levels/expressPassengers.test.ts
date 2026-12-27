import { describe, expect, test } from 'vitest';
import { dialogs, harness, readJson, ru } from './harness';
import { STATION } from '../../src/game/levels/STATION';
import { whereHint } from '../../src/game/levels/doorHints';
import { getAnim } from '../../src/game/scenes/registry';
import type { LevelScene } from '../../src/game/scenes/LevelScene';
import '../../src/game/cutscenes/express';
import { screenMap } from '../../src/game/script/screenMap';
import { isSpriteShown } from '../../src/game/systems/spriteRules';
import { isHotspotActive } from '../../src/game/systems/hotspots';
import { GOSSIPS } from '../../src/scenes/station/gossip';
import { movePassengers } from '../../src/scenes/station/passengers';
import { STAGES } from '../../src/puzzles/logic/expressBoard';
import { SUSPECT_IDS } from '../../src/puzzles/logic/case';
import { GameStateModel } from '../../src/state/GameStateModel';
import type { DialogLine } from '../../src/game/data/schemas';
import type { FlagId } from '../../src/game/data/types';

const SCREENS = ['dining', 'corridor', 'corridor_rear'];
const maps = Object.fromEntries(SCREENS.map(s => [s, screenMap(STATION.screens[s], readJson)]));
const place = (state: GameStateModel) => movePassengers({ has: f => state.hasFlag(f), set: f => state.setFlag(f), clear: f => state.clearFlag(f) });

test('к доске и обратно идёт сама Самоварова без создания дубля', async () => {
  const guide = {
    x: 710, y: 936, flipX: true, active: true, visible: true,
    setFlipX(value: boolean) { this.flipX = value; return this; },
    setDepth() {}, play() {},
  };
  const routeDetours = new WeakMap();
  const scene = {
    map: maps.dining, routeDetours,
    getSprite: (name: string) => name === 'samovarova' ? guide : undefined,
    panCamera() {}, releaseCamera() {}, walkTo() {}, setFacing() {},
    tweens: {
      add(t: { targets: typeof guide; x: number; y: number; onUpdate(): void; onComplete(): void }) {
        expect(t.targets).toBe(guide);
        Object.assign(t.targets, { x: t.x, y: t.y });
        t.onUpdate();
        t.onComplete();
      },
    },
  } as unknown as LevelScene;
  await getAnim('express_dining_walk')!(scene);
  expect(guide).toMatchObject({ x: 2170, y: 915, flipX: false, visible: true });
  expect(routeDetours.has(guide)).toBe(true);
  await getAnim('express_dining_marquis')!(scene);
  await getAnim('express_dining_end')!(scene);
  expect(guide).toMatchObject({ x: 710, y: 936, flipX: true, visible: true });
  expect(routeDetours.has(guide)).toBe(false);
});

/** Где пассажира видно: `экран:спрайт`. */
function whereIs(state: GameStateModel, who: string): string[] {
  const has = (f: FlagId) => state.hasFlag(f);
  return SCREENS.flatMap(s => maps[s].sprites.filter(d => (d.speaker ?? d.name) === who && isSpriteShown(d, has)).map(d => `${s}:${d.name}`));
}
function checkCast(state: GameStateModel, label: string) {
  const has = (f: FlagId) => state.hasFlag(f);
  for (const who of SUSPECT_IDS) {
    const seen = whereIs(state, who);
    expect(seen, `${label}: ${who}`).toHaveLength(1);
    const [screen, sprite] = seen[0].split(':');
    if (sprite === 'fifa_standing') continue;
    expect(maps[screen].hotspots.some(h => h.id === sprite && isHotspotActive(h, has)), `${label}: клик по ${seen[0]}`).toBe(true);
  }
}

describe('пассажиры ходят по вагонам', () => {
  test('на любом шаге дела каждый ровно в одном месте, и с ним можно поговорить', () => {
    for (const listens of [true, false]) {
      const state = new GameStateModel();
      place(state); checkCast(state, 'начало');
      for (const flag of [...STAGES.flatMap(stage => stage.needs), 'EXPRESS_VERDICT', 'EXPRESS_BODY_MOVED', 'EXPRESS_BRYUZGIN_THAWED'] as FlagId[]) {
        state.setFlag(flag); place(state); checkCast(state, flag);
        const scene = GOSSIPS.find(item => state.hasFlag(item.at));
        if (listens && scene) { state.setFlag(scene.seen); place(state); checkCast(state, `${flag}, услышано`); }
      }
    }
  });

  test('вывод на доске ничего не двигает, пока Ксюша в вагоне', async () => {
    const h = harness(STATION);
    for (const flag of ['EXPRESS_ENTERED', 'EXPRESS_LEKHA_BRIEFED'] as FlagId[]) h.state.setFlag(flag);
    await h.enter('dining');
    expect(whereIs(h.state, 'peacock')).toEqual(['dining:peacock_tail']);
    await h.click('peacock_tail');
    h.state.setFlag('EXPRESS_LINK_STAIN');
    await h.click('plombir');
    expect(h.log).not.toContain('dialog:express_gossip_ice');
    expect(whereIs(h.state, 'plombir')).toEqual(['dining:plombir']);
    await h.enter('corridor');
    expect(whereIs(h.state, 'plombir')).toEqual(['corridor:plombir_ice']);
    expect(whereIs(h.state, 'samovarova')).toEqual(['corridor:samovarova_ice']);
    await h.click('samovarova_ice');
    expect(h.log).toContain('dialog:express_gossip_ice');
  });

  test('непрослушанная сценка ждёт Ксюшу, а прослушанная не повторяется', async () => {
    const h = harness(STATION);
    for (const flag of ['EXPRESS_ENTERED', 'EXPRESS_LEKHA_BRIEFED', 'EXP_GOSSIP_TAIL', 'EXPRESS_LINK_STAIN', 'EXPRESS_LINK_POUR'] as FlagId[]) h.state.setFlag(flag);
    await h.enter('corridor');
    expect(h.state.hasFlag('EXP_AT_ICE')).toBe(true);
    await h.click('plombir_ice'); await h.click('samovarova_ice');
    expect(h.log.filter(line => line === 'dialog:express_gossip_ice')).toHaveLength(1);
    await h.enter('corridor_rear');
    expect(whereIs(h.state, 'fifa')).toEqual(['corridor_rear:fifa_hat']);
  });

  test('маркиз и Пломбир обсуждают ключ у купе Пломбира, на столике остаётся чашка', async () => {
    const h = harness(STATION);
    for (const flag of ['EXPRESS_ENTERED', 'EXPRESS_LEKHA_BRIEFED', 'EXPRESS_LINK_CRY', 'EXP_GOSSIP_ICE', 'EXP_GOSSIP_HAT'] as FlagId[]) h.state.setFlag(flag);
    await h.enter('corridor_rear');
    expect(whereIs(h.state, 'peacock')).toEqual(['corridor_rear:peacock_key']);
    expect(whereIs(h.state, 'plombir')).toEqual(['corridor_rear:plombir_key']);
    const cup = maps.dining.sprites.find(d => d.name === 'cup')!;
    expect(isSpriteShown(cup, f => h.state.hasFlag(f))).toBe(true);
    await h.click('peacock_key');
    expect(h.log).toContain('dialog:express_gossip_key');
  });

  test('предметы принимают там, где пассажир стоит; трость остаётся у столика', async () => {
    const h = harness(STATION);
    h.setScreen('corridor');
    h.state.setFlag('EXP_AT_ICE'); h.state.addItem('ITEM_BUCKET_SNOW');
    await h.use('plombir_ice', 'ITEM_BUCKET_SNOW');
    expect(h.state.hasFlag('EXP_PLOMBIR_COOLED')).toBe(true);
    h.state.addItem('ITEM_ICICLE'); h.state.setFlag('EXP_AWAY_LEDENCHIK');
    h.setScreen('corridor_rear');
    await h.use('ledenchik_hat', 'ITEM_ICICLE');
    expect(h.count('ITEM_ICICLE')).toBe(1);
    h.setScreen('dining');
    await h.use('cane', 'ITEM_ICICLE');
    expect(h.state.hasFlag('EXP_CANE_TAKEN')).toBe(true);
    expect(h.log).not.toContain('say:ledenchik:station.doors.cane.mint');
  });

  test('Громов приходит в ресторан, только когда вышел из купе', () => {
    const state = new GameStateModel();
    state.setFlag('EXPRESS_LINK_THEFT');
    place(state);
    expect(state.hasFlag('EXP_AT_ALL')).toBe(false);
    for (const stage of STAGES) {
      if (stage.id === 'visits') break;
      for (const flag of stage.needs) state.setFlag(flag);
    }
    for (const g of GOSSIPS) if (g.at !== 'EXP_AT_ALL') state.setFlag(g.seen);
    place(state); expect(whereIs(state, 'gromov')).toEqual([]);
    state.setFlag('EXP_GROMOV_LEFT');
    place(state); expect(whereIs(state, 'gromov')).toEqual(['dining:gromov_all']);
    state.setFlag('EXPRESS_VISITS_DONE');
    place(state); expect(whereIs(state, 'gromov')).toEqual([]);
  });

  test('Шпиц называет вагон, если нужный пассажир ушёл', () => {
    const state = new GameStateModel();
    const has = (f: FlagId) => state.hasFlag(f);
    expect(whereHint('hint.EXPRESS_SOLVED.tea', has)).toBeUndefined();
    state.setFlag('EXP_AT_ICE');
    const front = whereHint('hint.EXPRESS_SOLVED.tea', has)!;
    expect(ru[front]).toBeDefined();
    expect(whereHint('hint.EXPRESS_SOLVED.theft', has)).toBeUndefined();
    state.clearFlag('EXP_AT_ICE'); state.setFlag('EXP_AT_HAT');
    expect(ru[whereHint('hint.EXPRESS_SOLVED.theft', has)!]).toBeDefined();
    state.clearFlag('EXP_AT_HAT'); state.setFlag('EXP_AT_KEY');
    expect(ru[whereHint('hint.EXPRESS_SOLVED.snow', has)!]).toContain('Белопер');
    expect(whereHint('hint.EXPRESS_SOLVED.theft', has)).toBeUndefined();
  });
});

describe('разговоры между собой', () => {
  test('у каждой сценки есть короткий разговор: собеседники видны вместе, тексты есть', () => {
    const banters = SCREENS.flatMap(s => (STATION.screens[s].banter ?? []).map(b => ({ s, ...b })));
    expect(banters.map(b => b.when).sort()).toEqual(GOSSIPS.map(g => g.at).sort());
    for (const { s, when, lines } of banters) {
      const names = [...new Set(lines.map(([name]) => name))];
      const defs = names.map(name => maps[s].sprites.find(d => d.name === name)!);
      const scene = GOSSIPS.find(g => g.at === when)!;
      expect(defs.map(d => d.speaker ?? d.name).sort()).toEqual([...scene.who].sort());
      const xs = defs.map(d => d.pos.x);
      expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(900);
      for (const [, key] of lines) expect(ru[key], key).toBeDefined();
      const speakers = new Set((dialogs[scene.id] as DialogLine[]).map(line => line.speaker));
      for (const who of scene.who) expect(speakers).toContain(who);
    }
  });
});

test('первый вход в ресторан: постановка идёт целиком и один раз, Ксюша её ведёт', async () => {
  const h = harness(STATION);
  h.state.setFlag('EXPRESS_ENTERED');
  await h.enter('dining');
  const shown = h.log.filter(line => line.startsWith('dialog:express_dining_')).map(line => line.slice(7));
  expect(shown).toEqual(['noise', 'meet', 'call', 'board', 'rule', 'principle', 'food'].map(id => `express_dining_${id}`));
  for (const line of h.log.filter(item => item.startsWith('anim:'))) expect(getAnim(line.slice(5)), line).toBeDefined();
  const lines = shown.flatMap(id => dialogs[id] as DialogLine[]);
  for (const line of lines) expect(ru[line.key], line.key).toBeDefined();
  expect(lines.filter(line => line.speaker === 'ksyusha').length).toBeGreaterThanOrEqual(6);
  await h.enter('dining');
  expect(h.log.filter(line => line === 'dialog:express_dining_noise')).toHaveLength(1);
});

test('подсказки о подписи ведут к Белоперу в задний коридор', () => {
  for (const key of ['tell', 'saucer']) {
    for (const suffix of ['', '.1', '.2']) {
      expect(whereHint('hint.EXPRESS_DOORS.' + key + suffix, f => f === 'EXP_AT_KEY')).toBe('hint.EXPRESS_WHERE.key');
    }
  }
});
