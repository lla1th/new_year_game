import { describe, expect, test } from 'vitest';
import { ScriptRunner, type ScriptContext } from '../../src/game/script/ScriptRunner';
import { leadsAway, useSteps, inspectSteps, itemSteps } from '../../src/game/script/selectSteps';
import { GameStateModel } from '../../src/state/GameStateModel';
import { makeScreenGame } from '../../src/game/scene/game';
import { compileScreen } from '../../src/game/scene/compile';
import { defineScreen, sceneObject, rect } from '../../src/game/scene/define';

function fake() {
  const state = new GameStateModel();
  const log: string[] = [];
  let progress = 0;
  const ctx: ScriptContext = {
    state,
    say: async (s, k) => { log.push(`say:${s}:${k}`); },
    dialog: async id => { log.push(`dialog:${id}`); },
    anim: async n => { log.push(`anim:${n}`); },
    sfx: n => { log.push(`sfx:${n}`); },
    walkTo: async p => { log.push(`walkTo:${p}`); },
    walkToXY: async p => { log.push(`walkToXY:${p.x},${p.y}`); },
    face: d => { log.push(`face:${d}`); },
    highlight: (n, m, u) => { log.push(`highlight:${n}:${JSON.stringify(m)}:${u ?? ''}`); },
    unhighlight: n => { log.push(`unhighlight:${n}`); },
    openPuzzle: async id => { log.push(`puzzle:${id}`); return true; },
    goto: async (l, s) => { log.push(`goto:${l}:${s ?? ''}`); },
    cutscene: async n => { log.push(`cutscene:${n}`); },
    wait: async () => {}, checkpoint: () => { log.push('checkpoint'); }, progress: () => { progress++; },
    chooseName: async () => {}, openTalk: async id => { log.push(`openTalk:${id}`); },
    note: async id => { log.push(`note:${id}`); }, notebookArrive: async () => {},
  };
  const runner = new ScriptRunner(ctx);
  return { ctx, state, log, runner, g: makeScreenGame(ctx, steps => runner.run(steps)), progress: () => progress };
}

describe('ScreenGame', () => {
  test('set ставит флаг и сообщает о прогрессе', () => {
    const { g, state, progress } = fake();
    g.set('SQUARE_REACHED');
    expect(state.hasFlag('SQUARE_REACHED')).toBe(true);
    expect(g.has('SQUARE_REACHED')).toBe(true);
    expect(progress()).toBe(1);
    g.clear('SQUARE_REACHED');
    expect(g.has('SQUARE_REACHED')).toBe(false);
  });

  test('giveOnce не выдаёт предмет повторно', () => {
    const { g } = fake();
    expect(g.giveOnce('ITEM_CORK')).toBe(true);
    expect(g.giveOnce('ITEM_CORK')).toBe(false);
    expect(g.count('ITEM_CORK')).toBe(1);
    g.take('ITEM_CORK');
    expect(g.hasItem('ITEM_CORK')).toBe(false);
  });

  test('действия пишут в журнал', async () => {
    const { g, log } = fake();
    await g.say('snowman', 'k'); await g.goto('CHAPEL'); await g.walkTo('p1'); await g.walkTo([10, 20]);
    g.face('ul'); await g.play('a'); g.highlight('x', 'glow', { until: 'MIDNIGHT' }); g.unhighlight('x');
    expect(log).toEqual(['say:snowman:k', 'goto:CHAPEL:', 'walkTo:p1', 'walkToXY:10,20', 'face:ul', 'anim:a',
      'highlight:x:"glow":MIDNIGHT', 'unhighlight:x']);
  });

  test('g.run исполняет старый массив шагов', async () => {
    const { g, log } = fake();
    await g.run([{ say: 'ksyusha', key: 'a' }, { setFlag: 'SQUARE_REACHED' }]);
    expect(log).toEqual(['say:ksyusha:a']);
    expect(g.has('SQUARE_REACHED')).toBe(true);
  });
});

describe('шаг run', () => {
  test('ScriptRunner исполняет { run } и ждёт промис', async () => {
    const { runner, log } = fake();
    await runner.run([{ run: async g => { await g.wait(0); log.push('inside'); } }, { say: 'ksyusha', key: 'after' }]);
    expect(log).toEqual(['inside', 'say:ksyusha:after']);
  });

  test('leadsAway: только run с leaves', () => {
    const { state } = fake();
    expect(leadsAway([{ run: async () => {}, leaves: true }], state)).toBe(true);
    expect(leadsAway([{ run: async () => {} }], state)).toBe(false);
  });
});

describe('compileScreen: сценарии', () => {
  const def = defineScreen({
    id: 'demo', district: 'SQUARE', background: 'bg', footsteps: 'snow', music: 'm',
    walkable: [rect(0, 0, 1920, 1080)], points: { spawn: [300, 900] },
    onEnter: async g => { g.set('SQUARE_REACHED'); },
    objects: {
      door: sceneObject({ at: [100, 200], click: { size: [10, 10] }, approach: { at: [0, 5], face: 'ul' },
        exit: { to: { district: 'CHAPEL' }, side: 'left' } }),
      snowman: sceneObject({ at: [300, 400], click: { size: [10, 10] }, approach: { at: [0, 5], face: 'ur' },
        onInspect: async g => g.say('ksyusha', 'look'),
        onUse: async g => g.say('snowman', 'hi'),
        onItem: { ITEM_CORK: async g => g.say('snowman', 'cork') } }),
      plain: sceneObject({ at: [500, 600], click: { size: [10, 10] }, approach: { at: [0, 5], face: 'dr' } }),
    },
  });
  const { script } = compileScreen(def);
  const by = (id: string) => script.hotspots.find(h => h.hotspot === id)!;

  test('сценарий есть только у объектов с действиями или выходом', () => {
    expect(script.hotspots.map(h => h.hotspot)).toEqual(['door', 'snowman']);
    expect(script.hotspots.find(h => h.hotspot === 'plain')).toBeUndefined();
  });

  test('выход без onUse — переход и leadsAway', () => {
    const st = new GameStateModel();
    const steps = useSteps('SQUARE', 'door', by('door'), st);
    expect(steps).toEqual([{ goto: { level: 'CHAPEL', screen: undefined } }]);
    expect(leadsAway(steps, st)).toBe(true);
  });

  test('onUse / onInspect / onItem запускаются через runner', async () => {
    const { runner, log, state } = fake();
    await runner.run(useSteps('SQUARE', 'snowman', by('snowman'), state));
    await runner.run(inspectSteps('SQUARE', 'snowman', by('snowman')));
    await runner.run(itemSteps(by('snowman'), 'ITEM_CORK', () => 'wrong'));
    expect(log).toEqual(['say:snowman:hi', 'say:ksyusha:look', 'say:snowman:cork']);
  });

  test('onEnter компилируется в шаг', async () => {
    const { runner, state } = fake();
    await runner.run(script.onEnter!);
    expect(state.hasFlag('SQUARE_REACHED')).toBe(true);
  });
});
