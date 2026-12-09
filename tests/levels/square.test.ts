import { test, expect } from 'vitest';
import { harness, checkLevelData, readJson } from './harness';
import { SQUARE } from '../../src/game/levels/SQUARE';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';
import { screenMap } from '../../src/game/script/screenMap';
import { isFrozen } from '../../src/game/systems/frozen';
import { isSpriteShown } from '../../src/game/systems/spriteRules';
import { gameState } from '../../src/state/gameState';
import '../../src/game/cutscenes/square';
import { getCutscene } from '../../src/game/scenes/registry';
import type { LevelScene } from '../../src/game/scenes/LevelScene';

test('первый вход: SQUARE_REACHED и записка М1 один раз', async () => {
  const h = harness(SQUARE);
  await h.enter(); await h.enter();
  expect(h.log.filter(l => l === 'note:NOTE_M1')).toHaveLength(1);
  expect(h.state.hasFlag('SQUARE_REACHED')).toBe(true);
});

test('Света есть только у ёлки и остаётся замёрзшей до SVETA_THAWED', () => {
  const square = screenMap(SQUARE.screens.square, readJson);
  const tree = parseTiledMap(readJson(SQUARE.screens.tree.map));
  expect(square.hotspots.some(hotspot => hotspot.id === 'sveta')).toBe(false);
  for (const name of ['sveta', 'sveta_thawed']) {
    expect(square.sprites.some(sprite => sprite.name === name)).toBe(false);
    expect(tree.sprites.some(sprite => sprite.name === name)).toBe(true);
  }
  const sveta = tree.sprites.find(s => s.name === 'sveta')!;
  expect(isFrozen(sveta, () => false)).toBe(true);
  expect(isFrozen(sveta, f => f === 'SVETA_THAWED')).toBe(false);
});

test('прохожие видны и доступны для осмотра только у ёлки', async () => {
  const square = screenMap(SQUARE.screens.square, readJson);
  const tree = parseTiledMap(readJson(SQUARE.screens.tree.map));
  const h = harness(SQUARE);
  await h.enter();
  await h.click('tree');
  expect(h.screen).toBe('tree');

  for (const guest of ['woman', 'boy', 'man']) {
    const name = `square_guest_${guest}`;
    expect(square.sprites.some(sprite => sprite.name === name)).toBe(false);
    expect(tree.sprites.some(sprite => sprite.name === name)).toBe(true);
    expect(tree.hotspots.some(hotspot => hotspot.id === name)).toBe(true);
    await h.inspect(name);
    expect(h.log.at(-1)).toBe(`say:ksyusha:square.guests.${guest}`);
  }
});

test('Ксюша вешает возвращённую звезду и узнаёт рассказ Светы', async () => {
  const map = screenMap(SQUARE.screens.square, readJson);
  const star = map.sprites.find(s => s.name === 'tree_star')!;
  const h = harness(SQUARE);
  await h.enter();
  const visible = () => isSpriteShown(star, f => h.state.hasFlag(f));
  expect(visible()).toBe(false);

  h.state.addItem('ITEM_STAR');
  await h.click('tree');
  expect(h.screen).toBe('tree');
  await h.use('sveta', 'ITEM_STAR');
  expect(h.state.hasItem('ITEM_STAR')).toBe(false);
  expect(h.state.hasFlag('SVETA_THAWED')).toBe(true);
  expect(visible()).toBe(true);
  expect(h.state.clues).toContain('CLUE_SVETA');
  expect(h.log.slice(-10)).toEqual([
    'say:ksyusha:square.star.returned', 'say:sveta:square.sveta.let_ksyusha',
    'walkTo:star_ladder_start', 'cutscene:ksyusha_hang_star',
    'checkpoint',
    'walkTo:star_ladder_clear',
    'say:sveta:square.sveta.story', 'say:sveta:square.sveta.ribbon', 'say:ksyusha:square.sveta.tower', 'checkpoint',
  ]);
  await h.click('sveta');
  expect(h.log.filter(line => line === 'cutscene:ksyusha_hang_star')).toHaveLength(1);
});

test.each(['до конца', 'пропуск на подъёме', 'пропуск после контакта'])('установка звезды: %s', async mode => {
  const tree = parseTiledMap(readJson(SQUARE.screens.tree.map));
  class Image {
    name = '';
    scale = 1;
    depth = 858;
    active = true;
    visible = true;
    constructor(public x: number, public y: number, public texture: string) {}
    setName(name: string) { this.name = name; return this; }
    setScale(scale: number) { this.scale = scale; return this; }
    setVisible(visible: boolean) { this.visible = visible; return this; }
    setTexture(texture: string) { this.texture = texture; return this; }
    setPosition(x: number, y: number) { this.x = x; this.y = y; return this; }
    setOrigin() { return this; }
    setDisplayOrigin() { return this; }
    setDisplaySize() { return this; }
    setDepth() { return this; }
    setTint() { return this; }
    destroy() { this.active = false; }
  }
  const hero = new Image(1008, 901, 'ksyusha');
  const props = new Image(0, 0, '');
  const images: Image[] = [];
  const saves: ReturnType<typeof gameState.toSaveData>[] = [];
  let skip!: () => void;
  const skipped = new Promise<void>(resolve => { skip = resolve; });
  let tweens = 0;
  const scene = {
    map: tree, ksyusha: hero, spitzFollows: true,
    textures: { exists: () => true },
    getSprite: () => props,
    add: { image: (x: number, y: number, texture: string) => {
      const image = new Image(x, y, texture);
      images.push(image);
      return image;
    } },
    tweens: {
      add: ({ targets, x, y, onUpdate }: { targets: Image; x?: number; y?: number; onUpdate?: () => void }) => {
        tweens++;
        expect(scene.spitzFollows).toBe(false);
        if (mode === 'пропуск на подъёме' && tweens === 2) skip();
        return {
          once(event: string, resolve: () => void) {
            if (event !== 'complete') return;
            if (mode === 'пропуск на подъёме' && tweens === 2) return;
            queueMicrotask(() => {
              targets.setPosition(x ?? targets.x, y ?? targets.y);
              onUpdate?.();
              resolve();
            });
          },
          stop() {},
        };
      },
      killTweensOf() {},
    },
    stopSpitzWalk() {},
    setFacing() {},
    playSfx() {},
    refreshVisuals() {},
    checkpoint() {
      saves.push(gameState.toSaveData());
      const [actor, held] = images;
      if (mode !== 'пропуск на подъёме') {
        expect(actor).toMatchObject({ ...tree.points.star_ladder_step, texture: 'ksyusha_ladder_hang' });
        expect(held).toMatchObject({ ...tree.points.star_mount, visible: false });
      }
      if (mode === 'пропуск после контакта') skip();
    },
  };
  const previous = gameState.toSaveData();
  try {
    gameState.reset();
    gameState.levelId = 'SQUARE';
    gameState.screenId = 'tree';
    gameState.setFlag('SVETA_THAWED');
    gameState.addItem('ITEM_STAR');
    await getCutscene('ksyusha_hang_star')!(scene as unknown as LevelScene, skipped);
    expect(saves).toHaveLength(1);
    expect(images.every(image => !image.active)).toBe(true);
    expect(hero.visible).toBe(true);
    expect(scene.spitzFollows).toBe(true);
  } finally {
    gameState.loadFrom(previous);
  }

  const restored = harness(SQUARE);
  restored.state.loadFrom(saves[0]);
  await restored.enter(restored.state.screenId!);
  const shown = (name: string) => isSpriteShown(tree.sprites.find(s => s.name === name)!, f => restored.state.hasFlag(f));
  expect(shown('tree_star')).toBe(true);
  expect(shown('sveta_thawed')).toBe(true);
  expect(shown('sveta')).toBe(false);
  expect(restored.state.itemCount('ITEM_STAR')).toBe(0);
  await restored.click('sveta');
  expect(restored.state.clues).toContain('CLUE_SVETA');
  expect(restored.log).not.toContain('cutscene:ksyusha_hang_star');
  await restored.click('to_square');
  expect(restored.screen).toBe('square');
});

test('Ксюша может применить звезду к ёлке после оттаивания Светы', async () => {
  const h = harness(SQUARE);
  await h.enter('tree');
  h.state.setFlag('SVETA_THAWED');
  h.state.addItem('ITEM_STAR');
  await h.use('tree', 'ITEM_STAR');
  expect(h.log).toContain('cutscene:ksyusha_hang_star');
  expect(h.log).not.toContain('say:ksyusha:square.star.returned');
  expect(h.state.hasFlag('SQUARE_STAR_LIT')).toBe(true);
});

test('звезда с общего плана сразу вешается на ёлку после перехода', async () => {
  const h = harness(SQUARE);
  await h.enter();
  h.state.addItem('ITEM_STAR');
  await h.use('tree', 'ITEM_STAR');
  expect(h.screen).toBe('tree');
  expect(h.state.hasFlag('SQUARE_STAR_LIT')).toBe(true);
  expect(h.state.hasItem('ITEM_STAR')).toBe(false);
});

test('пробка берётся один раз', async () => {
  const h = harness(SQUARE); await h.enter();
  await h.click('bench'); await h.click('bench');
  expect(h.state.itemCount('ITEM_CORK')).toBe(1);
});

test('рыжий волос можно записать до экспресса, а после признания осмотр меняется', async () => {
  const h = harness(SQUARE);
  await h.enter('tree');
  await h.inspect('star_hair');
  expect(h.state.hasClue('CLUE_STAR_HAIR')).toBe(true);
  expect(h.state.hasClue('CLUE_SVETA')).toBe(false);
  expect(h.log).toContain('say:ksyusha:square.star_hair.inspect');

  h.state.setFlag('EXPRESS_SOLVED');
  await h.click('star_hair');
  expect(h.state.clues).toEqual(['CLUE_STAR_HAIR']);
  expect(h.log.at(-1)).toBe('say:ksyusha:square.star_hair.solved');
  expect(h.log.filter(line => line === 'checkpoint')).toHaveLength(1);
});

test('снеговик берёт пробку-нос: отдаёт лампочку и лопату один раз', async () => {
  const h = harness(SQUARE); await h.enter(); await h.click('bench');
  await h.use('snowman', 'ITEM_CORK');
  expect(h.state.hasItem('ITEM_CORK')).toBe(false);
  expect(h.state.hasFlag('FAIR_SNOWMAN_NOSE')).toBe(true);
  expect(h.state.itemCount('ITEM_BULB')).toBe(1);
  expect(h.state.hasItem('ITEM_SHOVEL')).toBe(true);
  await h.click('snowman');
  expect(h.state.itemCount('ITEM_BULB')).toBe(1);
});

test('переулок к фабрике закрыт до SLEIGH_MOVED', async () => {
  const h = harness(SQUARE); await h.enter();
  await h.click('to_factory');
  expect(h.log.some(l => l.startsWith('goto:FACTORY'))).toBe(false);
  h.state.setFlag('SLEIGH_MOVED');
  await h.click('to_factory');
  expect(h.log).toContain('goto:FACTORY:');
});

test.each(['до конца', 'пропуск на посадке', 'пропуск в движении'])('первая парковка: %s', async mode => {
  const map = parseTiledMap(readJson(SQUARE.screens.sleigh.map));
  const actor = (x: number, y: number, texture: string, scale = 1) => ({
    x, y, scale, texture: { key: texture }, name: '', visible: true, active: true,
    setName(name: string) { this.name = name; return this; },
    setOrigin() { return this; },
    setPosition(x: number, y: number) { this.x = x; this.y = y; return this; },
    setScale(value: number) { this.scale = value; return this; },
    setAngle() { return this; },
    setTint() { return this; },
    setDepth() { return this; },
    setFlipX() { return this; },
    setVisible(value: boolean) { this.visible = value; return this; },
    destroy() { this.active = false; },
  });
  const sprites = new Map(map.sprites.map(({ name, pos, texture, scale }) =>
    [name, actor(pos.x, pos.y, texture, scale).setName(name)] as const));
  const approach = map.hotspots.find(h => h.id === 'sleigh')!.approach;
  const ksyusha = actor(approach.x, approach.y, 'ksyusha', 0.6);
  const spitz = actor(940, 730, 'spitz');
  const rigs: ReturnType<typeof actor>[] = [];
  const effects: string[] = [];
  let skip!: () => void;
  const skipped = new Promise<void>(resolve => { skip = resolve; });
  const scene = {
    map, ksyusha, spitz, spitzFollows: true,
    getSprite: (name: string) => sprites.get(name),
    textures: { exists: () => true },
    add: {
      image: actor,
      container: (x: number, y: number, layers: ReturnType<typeof actor>[]) => {
        expect(layers.slice(0, 3).map(layer => layer.texture.key)).toEqual([
          'prop_nika_sleigh_back', 'ksyusha_sleigh_drive', 'prop_nika_sleigh_front',
        ]);
        const rig = actor(x, y, '');
        rigs.push(rig);
        return rig;
      },
    },
    tweens: {
      add: ({ targets, x, y, scale, onUpdate }: {
        targets: ReturnType<typeof actor>; x?: number; y?: number; scale?: number; onUpdate?: () => void;
      }) => ({
        once(event: string, callback: () => void) {
          if (event !== 'complete') return;
          const riding = targets.name === 'nika_sleigh_driving';
          if (mode === (riding ? 'пропуск в движении' : 'пропуск на посадке')) {
            targets.x = (targets.x + (x ?? targets.x)) / 2;
            targets.y = (targets.y + (y ?? targets.y)) / 2;
            onUpdate?.();
            skip();
            return;
          }
          targets.x = x ?? targets.x;
          targets.y = y ?? targets.y;
          targets.scale = scale ?? targets.scale;
          onUpdate?.();
          callback();
        },
        stop() { effects.push('tween stopped'); },
      }),
    },
    placeKsyusha: ({ x, y }: { x: number; y: number }) => Object.assign(ksyusha, { x, y }),
    setFacing() {},
    walkSpitzTo: async () => {},
    stopSpitzWalk() {},
    showSpitz: ({ x, y }: { x: number; y: number }) => Object.assign(spitz, { x, y }),
    playSfx: (key: string) => effects.push(key),
  };
  await getCutscene('nika_sleigh_park')!(scene as unknown as LevelScene, skipped);
  expect(rigs.map(rig => rig.active)).toEqual([false]);
  if (mode === 'до конца') {
    const { x, y, scale } = sprites.get('sleigh_parked_back')!;
    expect(rigs[0]).toMatchObject({ x, y, scale });
  }
  expect(ksyusha).toMatchObject({ ...map.points.sleigh_disembark, visible: true });
  expect(spitz).toMatchObject(map.points.spitz_sleigh_wait);
  expect(scene.spitzFollows).toBe(true);
  expect(effects).toEqual(mode === 'до конца' ? ['sfx_ice_slide']
    : mode === 'пропуск в движении' ? ['sfx_ice_slide', 'tween stopped'] : ['tween stopped']);
});

test('после сохранения первой парковки ключ, сани и проход восстанавливаются', async () => {
  const before = harness(SQUARE);
  await before.enter('sleigh');
  before.state.levelId = 'SQUARE';
  before.state.screenId = before.screen;
  before.state.addItem('ITEM_SLEIGH_KEY');
  await before.use('sleigh', 'ITEM_SLEIGH_KEY');
  expect(before.log.slice(-3)).toEqual(['cutscene:nika_sleigh_park', 'say:ksyusha:square.sleigh.moved', 'checkpoint']);

  const after = harness(SQUARE);
  after.state.loadFrom(before.state.toSaveData());
  await after.enter(after.state.screenId!);
  expect(after.screen).toBe('sleigh');
  expect(after.state.itemCount('ITEM_SLEIGH_KEY')).toBe(1);
  const map = parseTiledMap(readJson(SQUARE.screens.sleigh.map));
  expect(map.sprites.filter(s => isSpriteShown(s, f => after.state.hasFlag(f))).map(s => s.name))
    .toEqual(['sleigh_parked_back', 'sleigh_parked_front']);
  await after.click('to_factory');
  expect(after.log).toContain('goto:FACTORY:');
  expect(after.log).not.toContain('cutscene:nika_sleigh_park');
});

test('Пряня уезжает из переулка после примирения и один раз врезается на площади у ёлки', async () => {
  const h = harness(SQUARE);
  await h.enter('sleigh');
  expect(h.log).not.toContain('cutscene:pryanya_sleigh_ride');

  h.state.setFlag('SLEIGH_MOVED');
  h.state.setFlag('FACTORY_RECONCILED');
  await h.enter('tree');
  expect(h.log).not.toContain('cutscene:pryanya_sleigh_crash');
  await h.enter('sleigh');
  expect(h.log).toContain('cutscene:pryanya_sleigh_ride');
  expect(h.state.hasFlag('FACTORY_PRYANYA_RODE')).toBe(false);
  expect(h.screen).toBe('tree');
  await h.enter();
  expect(h.log).toContain('cutscene:pryanya_sleigh_crash');
  expect(h.state.hasFlag('FACTORY_PRYANYA_RODE')).toBe(true);
  h.setScreen('square');
  await h.click('to_factory');
  expect(h.screen).toBe('sleigh');
  await h.enter('sleigh');
  await h.enter('tree');
  expect(h.log.filter(line => line === 'cutscene:pryanya_sleigh_ride')).toHaveLength(1);
  expect(h.log.filter(line => line === 'cutscene:pryanya_sleigh_crash')).toHaveLength(1);
});

test('дорога с площади на вокзал открывается после восстановления фабрики', async () => {
  const h = harness(SQUARE);
  await h.enter();
  await h.click('to_station');
  expect(h.log).toContain('say:ksyusha:square.to_station.locked');
  expect(h.log).not.toContain('goto:STATION:');

  h.state.setFlag('FACTORY_DONE');
  await h.click('to_station');
  expect(h.log).toContain('goto:STATION:');
});

test('выходы: ярмарка, Часовня, дом; ворота закрыты', async () => {
  const h = harness(SQUARE); await h.enter();
  await h.click('to_fair'); await h.click('to_chapel'); await h.click('to_home'); await h.click('gate');
  expect(h.log).toEqual(expect.arrayContaining(['goto:FAIR:', 'goto:CHAPEL:', 'goto:HOME:street']));
  expect(h.log.some(l => l.startsWith('goto:FOREST'))).toBe(false);
});

test('звезда и озарение запускают переход ворот и сохраняют открытый проход', async () => {
  const h = harness(SQUARE);
  h.state.addItem('ITEM_STAR');
  await h.use('tree', 'ITEM_STAR');
  await h.click('to_square');
  await h.click('gate');
  expect(h.screen).toBe('gate');
  await h.click('gate');
  expect(h.log.at(-1)).toBe('say:ksyusha:square.gate.need_deduction');
  expect(h.state.hasFlag('GATES_OPEN')).toBe(false);

  h.state.setFlag('DEDUCED');
  await h.click('gate');
  expect(h.log.slice(-5)).toEqual([
    'dialog:gate_owl_1', 'anim:spitz_bark', 'dialog:gate_owl_2',
    'cutscene:open_town_gate', 'checkpoint',
  ]);
  expect(h.state.hasFlag('GATES_OPEN')).toBe(true);
  expect(h.log).not.toContain('goto:FOREST:');
  await h.click('owl');
  expect(h.log.at(-1)).toBe('say:owl:square.owl.after');
  await h.click('to_forest');
  expect(h.log.at(-1)).toBe('goto:FOREST:');
});

test('из-под ёлки можно пройти прямо на вход ярмарки', async () => {
  const h = harness(SQUARE);
  h.setScreen('tree');
  await h.click('to_fair');
  expect(h.log).toContain('goto:FAIR:');
});

test('тексты, хотспоты и точки площади согласованы', () => checkLevelData(SQUARE, expect));
