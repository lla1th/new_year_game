import type { HotspotDef, SpriteDef } from '../src/game/map/parseTiledMap';
import type { Polygon, Vec2 } from '../src/game/nav/geometry';
import { NavGrid } from '../src/game/nav/NavGrid';

/**
 * Житель или предмет на экране.
 *  - `pos` — подошвы (куда он ногами касается земли), в пикселях всей картинки; сдвигать — менять x и y здесь.
 *  - `depthY` — порядок слоёв (кто кого закрывает). Не пиши, если он равен `pos.y`: подставится сам.
 *    Пиши, только когда нужно отличие (например, стоять «за» бортиком или на подвесе).
 *  - `scale` — размер (1 = 100%), `flip` — отразить по горизонтали.
 */
export type SpriteSpec = Omit<SpriteDef, 'depthY'> & { depthY?: number };

export type { Polygon, Vec2, HotspotDef, SpriteDef };

export interface MapSpec {
  levelId: string; background: string; pixelArt: boolean;
  /** Ширина сцены в px; по умолчанию 1920. */ width?: import('../src/game/scene/types').ScreenDef['width'];
  footsteps: 'snow' | 'floor' | 'metal'; music: string;
  walkable: Polygon[]; blockers?: Polygon[]; closedBlockers?: Polygon[]; blockersUntil?: import('../src/game/data/types').FlagId;
  hotspots: HotspotDef[];
  points: Record<string, Vec2>;
  sprites?: SpriteSpec[];
  backgroundIf?: { flag: string; key: string };
  backgroundOffsetX?: number;
  /** Масштаб Ксюши и шпица по линии подошв: `stops` — [Y, масштаб]; `zone` — только внутри многоугольника. */
  depthScale?: { stops: [number, number][]; zone?: Polygon };
}

/**
 * Растягивает разметку по X до панорамы (2880 или 3840): жители и точки раздвигаются, пока автор не нарисует новый фон.
 * Размеры спрайтов не меняются — только позиции.
 */
export function stretchX(spec: MapSpec, width: 2880 | 3840): MapSpec {
  const k = width / 1920;
  const sx = (p: Vec2): Vec2 => ({ x: Math.round(p.x * k), y: p.y });
  return {
    ...spec, width,
    walkable: spec.walkable.map(poly => poly.map(sx)),
    blockers: spec.blockers?.map(poly => poly.map(sx)),
    closedBlockers: spec.closedBlockers?.map(poly => poly.map(sx)),
    hotspots: spec.hotspots.map(h => ({ ...h, shape: h.shape.map(sx), approach: sx(h.approach) })),
    points: Object.fromEntries(Object.entries(spec.points).map(([n, p]) => [n, sx(p)])),
    sprites: spec.sprites?.map(s => ({ ...s, pos: sx(s.pos) })),
  };
}

export const rect = (x: number, y: number, w: number, h: number): Polygon => [
  { x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h },
];

type Prop = { name: string; type: string; value: unknown };
const prop = (name: string, value: unknown): Prop => ({
  name, value,
  type: typeof value === 'number' ? 'int' : typeof value === 'boolean' ? 'bool' : 'string',
});

let nextId = 1;
function polyObject(name: string, poly: Polygon, properties?: Prop[]) {
  const o = poly[0];
  return {
    id: nextId++, name, type: '', rotation: 0, visible: true,
    x: o.x, y: o.y, width: 0, height: 0,
    polygon: poly.map(p => ({ x: p.x - o.x, y: p.y - o.y })),
    ...(properties ? { properties } : {}),
  };
}
function pointObject(name: string, p: Vec2, properties?: Prop[], rotation = 0) {
  return {
    id: nextId++, name, type: '', rotation, visible: true, point: true,
    x: p.x, y: p.y, width: 0, height: 0,
    ...(properties ? { properties } : {}),
  };
}
const layer = (id: number, name: string, objects: unknown[]) => ({
  id, name, type: 'objectgroup', draworder: 'topdown', opacity: 1, visible: true, x: 0, y: 0, objects,
});

/** Строит готовый Tiled JSON, который читает `parseTiledMap`. */
export function buildTiledMap(spec: MapSpec): Record<string, unknown> {
  const blockers = spec.blockers ?? [];
  const nav = new NavGrid(spec.walkable, blockers, 16, spec.width ?? 1920, 1080);
  for (const [name, p] of Object.entries(spec.points)) {
    if ((name.startsWith('spawn') || name.startsWith('spitz')) && !nav.isWalkable(p)) {
      throw new Error(`Map ${spec.levelId}: point "${name}" (${p.x}, ${p.y}) is outside the walkable area`);
    }
  }
  nextId = 1;
  const hotspots = spec.hotspots.map(h => polyObject(h.id, h.shape, [
    prop('approachX', h.approach.x), prop('approachY', h.approach.y),
    prop('cursor', h.cursor), prop('facing', h.facing),
    ...(h.enabledIf ? [prop('enabledIf', h.enabledIf)] : []),
    ...(h.hiddenIf ? [prop('hiddenIf', h.hiddenIf)] : []),
  ]));
  return {
    compressionlevel: -1, height: 135, width: (spec.width ?? 1920) / 8, tilewidth: 8, tileheight: 8,
    infinite: false, orientation: 'orthogonal', renderorder: 'right-down', type: 'map',
    version: '1.10', tiledversion: '1.11.2', tilesets: [],
    properties: [
      prop('background', spec.background), prop('footsteps', spec.footsteps),
      prop('levelId', spec.levelId), prop('music', spec.music), prop('pixelArt', spec.pixelArt),
      ...(spec.depthScale ? [prop('depthScale', JSON.stringify({ stops: spec.depthScale.stops, ...(spec.depthScale.zone ? { zone: spec.depthScale.zone.map(p => [p.x, p.y]) } : {}) }))] : []),
      ...(spec.blockersUntil ? [prop('blockersUntil', spec.blockersUntil)] : []),
      ...(spec.backgroundIf ? [prop('backgroundAlt', spec.backgroundIf.key), prop('backgroundAltIf', spec.backgroundIf.flag)] : []),
      ...(spec.backgroundOffsetX !== undefined ? [prop('backgroundOffsetX', spec.backgroundOffsetX)] : []),
    ],
    layers: [
      layer(1, 'walkable', spec.walkable.map(p => polyObject('', p))),
      layer(2, 'blockers', blockers.map(p => polyObject('', p))),
      layer(3, 'hotspots', hotspots),
      layer(4, 'points', Object.entries(spec.points).map(([n, p]) => pointObject(n, p))),
      ...(spec.closedBlockers ? [layer(6, 'closedBlockers', spec.closedBlockers.map(p => polyObject('', p)))] : []),
      layer(5, 'sprites', (spec.sprites ?? []).map(s =>
        pointObject(s.name, s.pos, [prop('depthY', s.depthY ?? s.pos.y), prop('texture', s.texture),
          ...(s.frozenUntil ? [prop('frozenUntil', s.frozenUntil)] : []),
          ...(s.thawedTexture ? [prop('thawedTexture', s.thawedTexture)] : []),
          ...(s.flip ? [prop('flip', true)] : []),
          ...(s.scale ? [{ name: 'scale', type: 'float', value: s.scale }] : []),
          ...(s.showIf ? [prop('showIf', s.showIf)] : []),
          ...(s.hideIf ? [prop('hideIf', s.hideIf)] : []),
          ...(s.hideIfItem ? [prop('hideIfItem', s.hideIfItem)] : []),
          ...(s.anim ? [prop('anim', s.anim)] : []),
          ...(s.speaker ? [prop('speaker', s.speaker)] : []),
          ...(s.canTurn ? [prop('canTurn', true)] : []),
          ...(s.route?.length ? [prop('route', s.route.join(','))] : []),
          ...(s.ambient ? [prop('ambient', s.ambient)] : [])], s.rotation))),
    ],
    nextlayerid: spec.closedBlockers ? 7 : 6, nextobjectid: nextId,
  };
}
