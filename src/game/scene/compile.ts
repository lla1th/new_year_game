import type { FlagId, ItemId } from '../data/types';
import type { GameStateModel } from '../../state/GameStateModel';
import { evalCondition, readOnlyGame } from './game';
import type { ResolvedObject } from './highlight';
import type { HotspotDef, LevelMap, SpriteDef } from '../map/parseTiledMap';
import type { Polygon, Vec2 } from '../nav/geometry';
import type { HotspotScript, ScreenScript, Step } from '../script/types';
import type { BoxOrShape, Condition, ObjectState, Pt, ScreenDef, SceneObjectDef, SpriteSpec } from './types';

const v = ([x, y]: Pt): Vec2 => ({ x, y });

/** Зона/основание объекта → абсолютный многоугольник. Размер: коробка по центру над `at + offset`. */
function shapeOf(at: Pt, b: BoxOrShape, where: string): Polygon {
    if (b.shape) return b.shape.map(([x, y]): Vec2 => (b.absolute ? { x, y } : { x: at[0] + x, y: at[1] + y }));
    if (!b.size) throw new Error(`${where}: нужен size или shape`);
    const [w, h] = b.size;
    const [dx, dy] = b.offset ?? [0, 0];
    const left = at[0] + dx - w / 2;
    const top = at[1] + dy - h;
    return [{ x: left, y: top }, { x: left + w, y: top }, { x: left + w, y: top + h }, { x: left, y: top + h }];
}

type FlagCond = { kind: 'flag'; flag: FlagId } | { kind: 'not'; flag: FlagId } | { kind: 'item'; item: ItemId };

function simple(c: Condition, where: string): FlagCond {
    if (typeof c === 'function') throw new Error(`${where}: функция в when состояния спрайта не поддерживается (нужен флаг, { not } или { hasItem })`);
    if (typeof c === 'string') return { kind: 'flag', flag: c };
    if ('not' in c) return { kind: 'not', flag: c.not };
    return { kind: 'item', item: c.hasItem };
}

function setOnce<T extends object, K extends keyof T>(o: T, key: K, value: T[K], where: string): void {
    if (o[key] !== undefined) throw new Error(`${where}: у спрайта уже задано ${String(key)} (допустимо по одному showIf, hideIf, hideIfItem)`);
    o[key] = value;
}

const VARIANT_KEYS = ['at', 'scale', 'flip', 'sprite', 'name'] as const;

function spriteDefs(name: string, o: SceneObjectDef): SpriteDef[] {
    if (!o.sprite) return [];
    const where = `объект «${name}»`;
    const make = (sp: SpriteSpec, spriteName: string, at: Pt, scale: number | undefined, flip: boolean | undefined): SpriteDef => {
        const d: SpriteDef = { name: spriteName, texture: sp.texture, pos: v(at), depthY: o.depthY ?? at[1] };
        if (sp.rotation) d.rotation = sp.rotation;
        if (o.frozen) {
            d.frozenUntil = o.frozen.until;
            if (o.frozen.thawed) d.thawedTexture = o.frozen.thawed;
        }
        if (flip) d.flip = true;
        if (scale !== undefined) {
            if (!Number.isFinite(scale) || scale <= 0) throw new Error(`${where}: масштаб спрайта должен быть положительным`);
            d.scale = scale;
        }
        if (sp.anim) d.anim = sp.anim;
        if (sp.speaker) d.speaker = sp.speaker;
        if (sp.canTurn) d.canTurn = true;
        if (sp.route?.length) d.route = [...sp.route];
        if (sp.ambient) d.ambient = sp.ambient;
        return d;
    };
    const base = make(o.sprite, o.sprite.name ?? name, o.at, o.scale, o.flip);
    const out: SpriteDef[] = [base];
    for (const st of o.states ?? []) {
        const c = simple(st.when, where);
        if (st.visible === false) {
            if (c.kind === 'flag') setOnce(base, 'hideIf', c.flag, where);
            else if (c.kind === 'item') setOnce(base, 'hideIfItem', c.item, where);
            else setOnce(base, 'showIf', c.flag, where);
            continue;
        }
        if (!VARIANT_KEYS.some(k => st[k as keyof ObjectState] !== undefined)) continue;
        if (c.kind !== 'flag') throw new Error(`${where}: состояние со своим видом должно зависеть от флага`);
        const sp: SpriteSpec = { ...o.sprite, ...st.sprite, name: undefined };
        const variant = make(sp, st.name ?? st.sprite?.name ?? base.name, st.at ?? o.at, st.scale ?? o.scale, st.flip ?? o.flip);
        variant.showIf = c.flag;
        setOnce(base, 'hideIf', c.flag, where);
        out.push(variant);
    }
    return out;
}

function hotspotDef(name: string, o: SceneObjectDef): HotspotDef | undefined {
    if (!o.click) return undefined;
    const where = `объект «${name}»`;
    if (!o.approach) throw new Error(`${where}: у кликабельного объекта нужен approach`);
    const h: HotspotDef = {
        id: name, shape: shapeOf(o.at, o.click, where),
        approach: { x: o.at[0] + o.approach.at[0], y: o.at[1] + o.approach.at[1] },
        facing: o.approach.face, cursor: o.cursor ?? (o.exit ? 'exit' : 'eye'),
    };
    if (o.enabledIf) h.enabledIf = o.enabledIf;
    if (o.hiddenIf) h.hiddenIf = o.hiddenIf;
    return h;
}

function hotspotScript(name: string, o: SceneObjectDef): HotspotScript | undefined {
    if (!o.click) return undefined;
    const h: HotspotScript = { hotspot: name };
    if (o.onInspect) h.onInspect = [{ run: o.onInspect }];
    const when = o.exit?.when;
    const leaves = o.exit === undefined ? false : when === undefined ? true : (st: GameStateModel) => evalCondition(when, st);
    if (o.exit) {
        const { to } = o.exit;
        const target = typeof to === 'function' ? to : () => to;
        h.exitTarget = st => target(readOnlyGame(st));
        if (!o.onUse) h.onUse = [{ run: async g => {
            const { district, screen } = target(g);
            await g.goto(district, screen);
        }, leaves }];
    }
    const { onUse } = o;
    if (onUse) h.onUse = [{ run: async g => { await onUse(g); }, leaves }];
    if (o.onItem) {
        h.onItem = {};
        for (const [item, fn] of Object.entries(o.onItem)) {
            if (fn) h.onItem[item as ItemId] = [{ run: fn } satisfies Step];
        }
    }
    return h.onInspect || h.onUse || h.onItem ? h : undefined;
}

/** Приводит экран нового формата к структурам, которые читает LevelScene. */
export function compileScreen(def: ScreenDef): { map: LevelMap; script: ScreenScript } {
    const points: Record<string, Vec2> = {};
    for (const [n, p] of Object.entries(def.points)) points[n] = v(p);
    for (const [from, a] of Object.entries(def.arrivals ?? {})) {
        points[`spawn_from_${from}`] = v(a.ksyusha);
        points[`spitz_from_${from}`] = v(a.spitz);
    }
    const blockers: Polygon[] = (def.blockers ?? []).map(p => p.map(v));
    const hotspots: HotspotDef[] = [];
    const scripts: HotspotScript[] = [];
    const sprites: SpriteDef[] = [];
    for (const [name, o] of Object.entries(def.objects)) {
        const h = hotspotDef(name, o);
        if (h) hotspots.push(h);
        const hs = hotspotScript(name, o);
        if (hs) scripts.push(hs);
        sprites.push(...spriteDefs(name, o));
        if (o.blocker) blockers.push(shapeOf(o.at, o.blocker, `объект «${name}»`));
    }
    const map: LevelMap = {
        levelId: def.district, background: def.background, pixelArt: def.pixelArt ?? false, widthPx: def.width ?? 1920,
        footsteps: def.footsteps, music: def.music,
        walkable: def.walkable.map(p => p.map(v)), blockers, hotspots, points, sprites,
    };
    if (def.blockersUntil) {
        map.blockersUntil = def.blockersUntil;
        map.closedBlockers = (def.closedBlockers ?? []).map(p => p.map(v));
    }
    if (def.backgroundIf) map.backgroundIf = { ...def.backgroundIf };
    if (def.backgroundOffsetX !== undefined) map.backgroundOffsetX = def.backgroundOffsetX;
    if (def.depthScale) {
        map.depthScale = {
            stops: def.depthScale.stops.map(([y, scale]) => ({ y, scale })).sort((a, b) => a.y - b.y),
            ...(def.depthScale.zone ? { zone: def.depthScale.zone.map(v) } : {}),
        };
    }
    const spriteNames: Record<string, string[]> = {};
    for (const [name, o] of Object.entries(def.objects)) spriteNames[name] = spriteDefs(name, o).map(s => s.name);
    const objects: Record<string, ResolvedObject> = {};
    for (const [name, o] of Object.entries(def.objects)) {
        const r: ResolvedObject = {
            name, at: v(o.at), spriteNames: spriteNames[name], hasExit: o.exit !== undefined,
            withNames: (o.highlight?.with ?? []).flatMap(n => {
                if (!(n in spriteNames)) throw new Error(`объект «${name}»: highlight.with ссылается на неизвестный объект «${n}»`);
                return spriteNames[n];
            }),
        };
        if (o.click) r.clickShape = shapeOf(o.at, o.click, `объект «${name}»`);
        if (o.highlight) r.highlight = o.highlight;
        objects[name] = r;
    }
    const script: ScreenScript = { map: `inline:${def.district}/${def.id}`, mapData: map, objects, hotspots: scripts };
    if (def.onEnter) script.onEnter = [{ run: def.onEnter }];
    if (def.banter) script.banter = def.banter;
    return { map, script };
}
