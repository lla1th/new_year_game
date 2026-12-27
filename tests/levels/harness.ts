import { readFileSync } from 'node:fs';
import { ScriptRunner, type ScriptContext } from '../../src/game/script/ScriptRunner';
import { inspectSteps, itemSteps, useSteps } from '../../src/game/script/selectSteps';
import type { LevelScript, Step } from '../../src/game/script/types';
import { GameStateModel } from '../../src/state/GameStateModel';
import type { TalkResult } from '../../src/game/data/schemas';
import type { ItemId, PuzzleId } from '../../src/game/data/types';
import { hitTestHotspots } from '../../src/game/systems/hotspots';
import { screenMap } from '../../src/game/script/screenMap';
import { NavGrid } from '../../src/game/nav/NavGrid';

export const readJson = (p: string) => JSON.parse(readFileSync(new URL(`../../public/${p}`, import.meta.url), 'utf8'));
export const ru: Record<string, string> = readJson('data/texts/ru.json');
export const dialogs: Record<string, unknown[]> = readJson('data/dialogs.json');

/**
 * Runs a level script with a fake ScriptContext (no Phaser), the same step selection as LevelScene.
 * `talk` — чем игрок закончил меню разговора (по умолчанию выбрал «Спросить о находке»).
 * `puzzles` decides what openPuzzle returns (default: solved). goto to the same level switches the screen.
 */
export function harness(level: LevelScript, opts: { state?: GameStateModel; puzzles?: Partial<Record<PuzzleId, boolean>>; talk?: TalkResult; onPuzzle?: (id: PuzzleId, state: GameStateModel) => void } = {}) {
  const state = opts.state ?? new GameStateModel();
  // Остальные районы открываются только после получения лупы в башне.
  if (!opts.state && level.levelId !== 'HOME' && level.levelId !== 'CHAPEL') state.setFlag('TOWER_LOUPE_GOT');
  const log: string[] = [];
  let screen = level.firstScreen;
  let destination: { level: LevelScript['levelId']; screen?: string } | undefined;
  const ctx: ScriptContext = {
    state,
    say: async (s, k) => { log.push(`say:${s}:${k}`); },
    dialog: async id => { log.push(`dialog:${id}`); },
    anim: async n => { log.push(`anim:${n}`); },
    sfx: n => { log.push(`sfx:${n}`); },
    walkTo: async p => { log.push(`walkTo:${p}`); },
    walkToXY: async p => { log.push(`walkTo:${p.x},${p.y}`); },
    openPuzzle: async id => { log.push(`puzzle:${id}`); opts.onPuzzle?.(id, state); return opts.puzzles?.[id] ?? true; },
    goto: async (l, s) => {
      destination = { level: l, screen: s };
      log.push(`goto:${l}:${s ?? ''}`);
      if (l === level.levelId) screen = s ?? level.firstScreen;
    },
    cutscene: async n => { log.push(`cutscene:${n}`); },
    wait: async () => {},
    checkpoint: () => { log.push('checkpoint'); },
    progress: () => {},
    chooseName: async () => { log.push('chooseName'); },
    openTalk: async id => { log.push(`openTalk:${id}`); return opts.talk ?? 'evidence'; },
    note: async id => { log.push(`note:${id}`); },
    notebookArrive: async () => { log.push('notebook:arrive'); },
  };
  const runner = new ScriptRunner(ctx);
  const scr = () => level.screens[screen];
  const script = (id: string) => runner.pickScript(scr().hotspots, id);
  return {
    state, log, runner,
    get destination() { return destination; },
    get screen() { return screen; },
    setScreen: (s: string) => { screen = s; },
    enter: async (s?: string) => { if (s) screen = s; await runner.run(scr().onEnter ?? []); },
    click: (id: string) => runner.run(useSteps(level.levelId, id, script(id), state, screen)),
    inspect: (id: string) => runner.run(inspectSteps(level.levelId, id, script(id), state, screen)),
    use: (id: string, item: ItemId) => runner.run(itemSteps(script(id), item, () => 'common.wrongItem.1')),
    count: (item: ItemId) => state.inventory.filter(i => i === item).length,
  };
}

/** All steps of a level (recursively), for text/dialog consistency checks. */
export function allSteps(level: LevelScript): Step[] {
  const out: Step[] = [];
  const walk = (steps: Step[]) => {
    for (const st of steps) {
      out.push(st);
      if ('onSolved' in st && st.onSolved) walk(st.onSolved);
      if ('then' in st) { walk(st.then); walk(st.else ?? []); }
    }
  };
  for (const sc of Object.values(level.screens)) {
    walk(sc.onEnter ?? []);
    for (const h of sc.hotspots) { walk(h.onUse ?? []); walk(h.onInspect ?? []); for (const v of Object.values(h.onItem ?? {})) walk(v ?? []); }
  }
  return out;
}

/** Map checks: scripted hotspots exist, inspect texts exist (or onInspect given), approach/points walkable. */
export function checkLevelData(level: LevelScript, expect: (v: unknown, msg?: string) => { toBe: (x: unknown) => void; toBeDefined: () => void; toContain: (x: unknown) => void }) {
  const lvl = level.levelId.toLowerCase();
  for (const [name, sc] of Object.entries(level.screens)) {
    const map = screenMap(sc, readJson);
    const nav = new NavGrid(map.walkable, map.blockers, 16, map.widthPx, 1080);
    const ids = map.hotspots.map(h => h.id);
    for (const h of sc.hotspots) expect(ids, `${name}:${h.hotspot}`).toContain(h.hotspot);
    for (const id of ids) {
      const scripted = sc.hotspots.filter(h => h.hotspot === id);
      const covered = scripted.length > 0 && scripted.every(h => h.onInspect);
      if (!covered) expect(ru[`${lvl}.${id}.inspect`], `${lvl}.${id}.inspect`).toBeDefined();
      expect(nav.isWalkable(map.hotspots.find(h => h.id === id)!.approach), `${name}:${id} approach`).toBe(true);
      // The centre of a hotspot must hit it: a later hotspot in the list (hit-test runs last to first) must not cover it.
      const hs = map.hotspots.find(h => h.id === id)!;
      const xs = hs.shape.map(v => v.x), ys = hs.shape.map(v => v.y);
      const c = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
      // Пассажир на своём месте: сценок в других местах и финала сейчас нет.
      const seated = hs.hiddenIf?.startsWith('EXP_AWAY_') || hs.enabledIf?.startsWith('EXP_AT_');
      const hasFlag = (flag: string) => flag !== hs.hiddenIf && !(seated && flag !== hs.enabledIf && (flag.startsWith('EXP_AT_') || flag === 'EXPRESS_BODY_MOVED'));
      expect(hitTestHotspots(map.hotspots, c, hasFlag)?.id, `${name}:${id} covered`).toBe(id);
    }
    for (const [p, v] of Object.entries(map.points)) {
      if (p.startsWith('spawn') || p.startsWith('spitz')) expect(nav.isWalkable(v), `${name}:${p}`).toBe(true);
    }
  }
  for (const st of allSteps(level)) {
    if ('say' in st) expect(ru[st.key], st.key).toBeDefined();
    if ('dialog' in st) expect(dialogs[st.dialog], st.dialog).toBeDefined();
  }
}
