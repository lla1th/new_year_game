import { describe, test, expect } from 'vitest';
import { bus } from '../../src/events';
import { ScriptRunner, type ScriptContext } from '../../src/game/script/ScriptRunner';
import { FACTORY } from '../../src/game/levels/FACTORY';
import type { HotspotScript } from '../../src/game/script/types';
import { GameStateModel } from '../../src/state/GameStateModel';

function fakeCtx() {
  const log: string[] = [];
  let release: (() => void) | null = null;
  const ctx: ScriptContext & { log: string[] } = {
    log,
    state: new GameStateModel(),
    say: async (s, k) => { log.push(`say:${s}:${k}`); },
    dialog: async id => { log.push(`dialog:${id}`); },
    anim: name => new Promise<void>(res => { log.push(`anim:${name}:start`); release = () => { log.push(`anim:${name}:end`); res(); }; }),
    sfx: name => { log.push(`sfx:${name}`); },
    walkTo: async p => { log.push(`walkTo:${p}`); },
    openPuzzle: async id => { log.push(`puzzle:${id}`); return true; },
    goto: async (l, s) => { log.push(`goto:${l}:${s ?? ''}`); },
    cutscene: async n => { log.push(`cutscene:${n}`); },
    wait: async ms => { log.push(`wait:${ms}`); },
    checkpoint: () => { log.push('checkpoint'); },
    progress: () => { log.push('progress'); },
    chooseName: async () => { log.push('chooseName'); },
    openTalk: async id => { log.push(`openTalk:${id}`); },
    note: async id => { log.push(`note:${id}`); },
    notebookArrive: async () => { log.push('notebook:arrive'); },
  };
  return { ctx, log, releaseAnim: () => release?.() };
}

describe('ScriptRunner', () => {
  test('runs steps; state steps report progress', async () => {
    const { ctx, log } = fakeCtx();
    const runner = new ScriptRunner(ctx);
    await runner.run([{ say: 'ksyusha', key: 'a' }, { giveItem: 'ITEM_SAUSAGE' }, { setFlag: 'HOME_SPITZ_FREED' }, { removeItem: 'ITEM_SAUSAGE' }]);
    expect(log).toEqual(['say:ksyusha:a', 'progress', 'progress', 'progress']);
    expect(ctx.state.hasFlag('HOME_SPITZ_FREED')).toBe(true);
    expect(ctx.state.hasItem('ITEM_SAUSAGE')).toBe(false);
  });

  test('all step kinds are dispatched', async () => {
    const { ctx, log } = fakeCtx();
    const runner = new ScriptRunner(ctx);
    await runner.run([
      { dialog: 'd' }, { givePart: 'PART_GEAR' }, { sfx: 's' }, { walkTo: 'spawn' }, { openPuzzle: 'fridge' },
      { goto: { level: 'FAIR' } }, { goto: { level: 'SQUARE', screen: 'top' } }, { cutscene: 'c' }, { wait: 5 }, { checkpoint: true },
    ]);
    expect(log).toEqual(['dialog:d', 'progress', 'sfx:s', 'walkTo:spawn', 'puzzle:fridge', 'goto:FAIR:', 'goto:SQUARE:top', 'cutscene:c', 'wait:5', 'checkpoint']);
    expect(ctx.state.parts).toEqual(['PART_GEAR']);
  });

  test('pickup events are emitted only for additions, including copies of stackable items', async () => {
    const { ctx } = fakeCtx();
    const received: string[] = [];
    const off = bus.on('item:arrive', ({ itemId }) => {
      expect(ctx.state.hasItem(itemId)).toBe(true);
      received.push(itemId);
    });
    try {
      await new ScriptRunner(ctx).run([
        { giveItem: 'ITEM_SAUSAGE' },
        { giveItem: 'ITEM_SAUSAGE' },
        { run: async g => {
          g.give('ITEM_BULB');
          g.give('ITEM_BULB');
          g.giveOnce('ITEM_CORK');
          g.giveOnce('ITEM_CORK');
        } },
      ]);
      expect(received).toEqual(['ITEM_SAUSAGE', 'ITEM_BULB', 'ITEM_BULB', 'ITEM_CORK']);
    } finally {
      off();
    }
  });

  test('chooseName step calls the context once and runs before the next step', async () => {
    const { ctx, log } = fakeCtx();
    await new ScriptRunner(ctx).run([{ chooseName: true }, { say: 'spitz', key: 'after' }]);
    expect(log).toEqual(['chooseName', 'say:spitz:after']);
  });

  test('openTalk step waits for the menu to close before the next step', async () => {
    const { ctx, log } = fakeCtx();
    let close: () => void = () => {};
    ctx.openTalk = id => new Promise<void>(res => { log.push(`openTalk:${id}:open`); close = () => { log.push(`openTalk:${id}:close`); res(); }; });
    const done = new ScriptRunner(ctx).run([{ openTalk: 'nika' }, { say: 'nika', key: 'after' }]);
    await Promise.resolve(); await Promise.resolve();
    expect(log).toEqual(['openTalk:nika:open']);
    close();
    await done;
    expect(log).toEqual(['openTalk:nika:open', 'openTalk:nika:close', 'say:nika:after']);
  });

  test('openTalk step calls the context once', async () => {
    const { ctx, log } = fakeCtx();
    await new ScriptRunner(ctx).run([{ openTalk: 'spitz' }]);
    expect(log).toEqual(['openTalk:spitz']);
  });

  test('ifSpitzName branches on the chosen name', async () => {
    const run = async (name: 1 | 2 | null) => {
      const { ctx, log } = fakeCtx();
      ctx.state.spitzName = name;
      await new ScriptRunner(ctx).run([{ ifSpitzName: 2, then: [{ say: 'spitz', key: 'a' }], else: [{ say: 'spitz', key: 'b' }] }]);
      return log;
    };
    expect(await run(2)).toEqual(['say:spitz:a']);
    expect(await run(1)).toEqual(['say:spitz:b']);
    expect(await run(null)).toEqual(['say:spitz:b']);
  });

  test('a step does not start before the previous one has finished', async () => {
    const { ctx, log, releaseAnim } = fakeCtx();
    const runner = new ScriptRunner(ctx);
    const done = runner.run([{ anim: 'x' }, { say: 'spitz', key: 'b' }]);
    await Promise.resolve(); await Promise.resolve();
    expect(log).toEqual(['anim:x:start']);
    releaseAnim();
    await done;
    expect(log).toEqual(['anim:x:start', 'anim:x:end', 'say:spitz:b']);
  });

  test('pickScript honours when / unless', () => {
    const { ctx } = fakeCtx();
    const runner = new ScriptRunner(ctx);
    const list: HotspotScript[] = [{ hotspot: 'terrarium', when: 'HOME_LEFT', onUse: [{ goto: { level: 'FAIR' } }] }, { hotspot: 'terrarium' }];
    expect(runner.pickScript(list, 'terrarium')).toBe(list[1]);
    ctx.state.setFlag('HOME_LEFT');
    expect(runner.pickScript(list, 'terrarium')).toBe(list[0]);
    const list2: HotspotScript[] = [{ hotspot: 'sofa', unless: 'HOME_SPITZ_FREED' }, { hotspot: 'sofa' }];
    expect(runner.pickScript(list2, 'sofa')).toBe(list2[0]);
    ctx.state.setFlag('HOME_SPITZ_FREED');
    expect(runner.pickScript(list2, 'sofa')).toBe(list2[1]);
    expect(runner.pickScript(list2, 'nothing')).toBeUndefined();
  });
});

describe('ScriptRunner abort', () => {
  test('stops between steps once alive() turns false (scene stopped / level changed)', async () => {
    const { ctx, log } = fakeCtx();
    const runner = new ScriptRunner(ctx);
    let alive = true;
    ctx.say = async (s, k) => { log.push(`say:${s}:${k}`); alive = false; };
    await runner.run([{ say: 'spitz', key: 'a' }, { setFlag: 'HOME_SPITZ_FREED' }, { dialog: 'l01_intro' }], () => alive);
    expect(log).toEqual(['say:spitz:a']);
    expect(ctx.state.hasFlag('HOME_SPITZ_FREED')).toBe(false);
  });
});

describe('ScriptRunner M2 steps', () => {
  test('openPuzzle runs onSolved only when the puzzle is solved', async () => {
    const { ctx, log } = fakeCtx();
    const runner = new ScriptRunner(ctx);
    let solved = false;
    ctx.openPuzzle = async id => { log.push(`puzzle:${id}`); return solved; };
    await runner.run([{ openPuzzle: 'fridge', onSolved: [{ setFlag: 'FAIR_LIT' }] }]);
    expect(ctx.state.hasFlag('FAIR_LIT')).toBe(false);
    solved = true;
    await runner.run([{ openPuzzle: 'fridge', onSolved: [{ setFlag: 'FAIR_LIT' }] }]);
    expect(ctx.state.hasFlag('FAIR_LIT')).toBe(true);
  });

  test('ifFlag / ifItem choose then or else', async () => {
    const { ctx, log } = fakeCtx();
    const runner = new ScriptRunner(ctx);
    await runner.run([{ ifItem: 'ITEM_SHOVEL', then: [{ say: 'ksyusha', key: 'yes' }], else: [{ say: 'ksyusha', key: 'no' }] }]);
    ctx.state.addItem('ITEM_SHOVEL');
    await runner.run([{ ifItem: 'ITEM_SHOVEL', then: [{ say: 'ksyusha', key: 'yes' }] }]);
    await runner.run([{ ifFlag: 'SQUARE_REACHED', then: [{ say: 'ksyusha', key: 'f' }] }]);
    ctx.state.setFlag('SQUARE_REACHED');
    await runner.run([{ ifFlag: 'SQUARE_REACHED', then: [{ say: 'ksyusha', key: 'f2' }], else: [{ say: 'ksyusha', key: 'nf' }] }]);
    expect(log).toEqual(['say:ksyusha:no', 'say:ksyusha:yes', 'say:ksyusha:f2']);
  });

  test('alive() also stops nested steps', async () => {
    const { ctx, log } = fakeCtx();
    const runner = new ScriptRunner(ctx);
    let alive = true;
    ctx.say = async (s, k) => { log.push(`say:${s}:${k}`); alive = false; };
    await runner.run([{ ifItem: 'ITEM_SHOVEL', then: [], else: [{ say: 'ksyusha', key: 'a' }, { setFlag: 'SQUARE_REACHED' }] }], () => alive);
    expect(ctx.state.hasFlag('SQUARE_REACHED')).toBe(false);
  });
});

describe('leadsAway', () => {
  test('a use that ends in goto (even nested) shows the exit cursor', async () => {
    const { leadsAway } = await import('../../src/game/script/selectSteps');
    const state = new GameStateModel();
    expect(leadsAway([{ say: 'ksyusha', key: 'a' }], state)).toBe(false);
    expect(leadsAway([{ setFlag: 'HOME_LEFT' }, { goto: { level: 'FAIR' } }], state)).toBe(true);
    state.setFlag('SQUARE_REACHED');
    expect(leadsAway([{ ifFlag: 'SQUARE_REACHED', then: [{ goto: { level: 'CAVE' } }] }], state)).toBe(true);
    expect(leadsAway([{ openPuzzle: 'fridge', onSolved: [{ goto: { level: 'FACTORY' } }] }], state)).toBe(false);
  });

  test('the factory storage shows a transition only when the current action can enter it', async () => {
    const { leadsAway, useSteps } = await import('../../src/game/script/selectSteps');
    const { ctx } = fakeCtx();
    const runner = new ScriptRunner(ctx);
    const storage = () => useSteps('FACTORY', 'to_storage',
      runner.pickScript(FACTORY.screens.hall.hotspots, 'to_storage'), ctx.state);

    expect(leadsAway(storage(), ctx.state)).toBe(false);
    ctx.state.addItem('ITEM_STORAGE_KEY');
    expect(leadsAway(storage(), ctx.state)).toBe(true);
    ctx.state.removeItem('ITEM_STORAGE_KEY');
    ctx.state.setFlag('FACTORY_STORAGE_OPEN');
    expect(leadsAway(storage(), ctx.state)).toBe(true);
  });
});
