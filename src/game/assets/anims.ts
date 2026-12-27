import type { Animations, GameObjects } from 'phaser';
import type { AnimDef, AnimFrames, AssetEntry } from './manifest';

/**
 * Frame animations of the game.
 *
 * Naming: an animation is called `<entry key>_<name>` — for a spritesheet entry `ksyusha_w1` with the
 * animation `dr_walk` the game key is `ksyusha_w1_dr_walk`. For Aseprite files `<name>` is the tag name.
 * Wherever the game shows a picture by key (Ksyusha's poses, the spitz, sprites of the Tiled map),
 * it first looks for an animation with this key and plays it; if there is none, it shows the still picture
 * (or its placeholder) — see showVisual().
 */

export const DEFAULT_FRAME_RATE = 8;

/** The part of Phaser's animation config this module produces (same field names as Phaser). */
export interface AnimConfig {
    key: string;
    frames: { key: string; frame: string | number; duration?: number }[];
    frameRate?: number;
    repeat: number;
    yoyo: boolean;
}

/** Game key of the animation `name` of the entry `entryKey`. */
export function animKey(entryKey: string, name: string): string {
    return `${entryKey}_${name}`;
}

function expandFrames(f: AnimFrames, kind: AssetEntry['kind']): (string | number)[] {
    if (Array.isArray(f)) return kind === 'spritesheet' ? f : f.map(String);
    const out: (string | number)[] = [];
    const step = f.end >= f.start ? 1 : -1;
    for (let i = f.start; ; i += step) {
        out.push(kind === 'spritesheet' ? i : `${f.prefix ?? ''}${String(i).padStart(f.zeroPad ?? 0, '0')}${f.suffix ?? ''}`);
        if (i === f.end) break;
    }
    return out;
}

// Длительность спокойной позы в начале жеста. Разный ритм у соседей по сцене.
const restPoseMs = new Map<string, number>([
    ['beloper_tea_idle', 2700],
    ['plombir_fan_idle', 2200],
    ['fifa_sit_idle', 3100],
    ['samovarova_pour_idle', 2450],
    ['bryuzgin_gifts_sit_idle', 2900],
    ['snowman_sweep_idle', 2150],
    ['snowman_cork_admire_idle', 2800],
    ['crow_shout_idle', 3200],
    ['nika_pour_idle', 2600],
    ['fair_barker_polish_idle', 2250],
    ['blesk_sulk_idle', 2900],
    ['blesk_hung_idle', 2550],
    ['konditer_papers_idle', 2400],
    ['pryanya_strike_idle', 2750],
    ['sveta_sit_idle', 3000],
]);

function config(entryKey: string, kind: AssetEntry['kind'], name: string, a: AnimDef): AnimConfig {
    const frames: AnimConfig['frames'] = expandFrames(a.frames, kind).map(frame => ({ key: entryKey, frame }));
    const rest = restPoseMs.get(entryKey);
    if (rest && name === 'loop' && (a.repeat ?? -1) === -1 && frames[0]?.frame === 0) {
        frames[0].duration = rest;
    }
    return {
        key: animKey(entryKey, name),
        frames,
        frameRate: a.frameRate ?? DEFAULT_FRAME_RATE,
        repeat: a.repeat ?? -1,
        yoyo: a.yoyo ?? false,
    };
}

/** Animations described in the manifest (spritesheet / atlas). */
export function animConfigs(e: AssetEntry): AnimConfig[] {
    if (!e.anims || (e.kind !== 'spritesheet' && e.kind !== 'atlas')) return [];
    return Object.entries(e.anims).map(([name, a]) => config(e.key, e.kind, name, a));
}

interface AsepriteTag { name?: string; from?: number; to?: number; direction?: string; repeat?: string | number }

/**
 * Animations from the tags of an Aseprite JSON export (File → Export Sprite Sheet, «Item Filename» = `{frame}`,
 * Meta: Tags). Frame durations come from the file. A tag loops forever unless its «Repeat» is set in Aseprite.
 * Directions: forward, reverse, pingpong (pingpong_reverse is played as pingpong).
 */
export function asepriteAnimConfigs(e: AssetEntry, json: unknown): AnimConfig[] {
    const data = json as { frames?: unknown; meta?: { frameTags?: AsepriteTag[] } } | null;
    if (!data || typeof data !== 'object' || !data.frames || !data.meta) return [];
    const frames = data.frames as Record<string, { duration?: number }> | { duration?: number }[];
    const at = (i: number) => (Array.isArray(frames) ? frames[i] : frames[String(i)]);
    const out: AnimConfig[] = [];
    for (const tag of data.meta.frameTags ?? []) {
        if (!tag.name || !/^[A-Za-z0-9_]+$/.test(tag.name)) {
            console.warn(`[anims] ${e.key}: Aseprite tag "${String(tag.name)}" skipped — use latin letters, digits and _`);
            continue;
        }
        const list: AnimConfig['frames'] = [];
        for (let i = tag.from ?? 0; i <= (tag.to ?? 0); i++) {
            const f = at(i);
            if (f) list.push({ key: e.key, frame: String(i), duration: f.duration });
        }
        if (tag.direction === 'reverse') list.reverse();
        const times = Number(tag.repeat);
        out.push({
            key: animKey(e.key, tag.name),
            frames: list,
            repeat: Number.isInteger(times) && times > 0 ? times - 1 : -1,
            yoyo: tag.direction === 'pingpong' || tag.direction === 'pingpong_reverse',
        });
    }
    return out;
}

// --- runtime -------------------------------------------------------------------------------

/** The part of a Phaser scene needed to create animations (small, so it can be tested without Phaser). */
export interface AnimSceneLike {
    anims: { exists(key: string): boolean; create(config: AnimConfig): unknown };
    textures: { get(key: string): { has(frame: string | number): boolean } };
}

/** Animation key → the manifest entry it was made from (to know e.g. whether it is pixel art). */
const owners = new Map<string, AssetEntry>();

/** Manifest entry an animation key belongs to. */
export function animOwner(key: string): AssetEntry | undefined {
    return owners.get(key);
}

/**
 * Creates the entry's animations (global, once per game). Frames missing in the texture are dropped with
 * a warning; an animation without any frame is not created. Returns the keys of the created animations.
 */
export function createAnims(scene: AnimSceneLike, e: AssetEntry, asepriteJson?: unknown): string[] {
    const configs = e.kind === 'aseprite' ? asepriteAnimConfigs(e, asepriteJson) : animConfigs(e);
    const tex = scene.textures.get(e.key);
    const made: string[] = [];
    for (const c of configs) {
        if (scene.anims.exists(c.key)) { owners.set(c.key, e); continue; }
        const frames = c.frames.filter(f => tex.has(f.frame));
        if (frames.length < c.frames.length) {
            const lost = c.frames.filter(f => !tex.has(f.frame)).map(f => f.frame);
            console.warn(`[anims] ${c.key}: no frames ${lost.join(', ')} in "${e.key}"`);
        }
        if (frames.length === 0) continue;
        scene.anims.create({ ...c, frames });
        owners.set(c.key, e);
        made.push(c.key);
    }
    return made;
}

/** Removes the animations made from this entry (call before its texture is removed). */
export function removeAnims(anims: { remove(key: string): unknown }, entryKey: string): void {
    for (const [key, owner] of [...owners]) {
        if (owner.key !== entryKey) continue;
        anims.remove(key);
        owners.delete(key);
    }
}

/** Test helper. */
export function resetAnimOwners(): void {
    owners.clear();
}

/** The part of a Phaser Sprite showVisual() needs. */
export interface VisualLike {
    scene: { anims: { exists(key: string): boolean } };
    anims: { isPlaying: boolean; stop(): unknown };
    play(key: string, ignoreIfPlaying?: boolean): unknown;
    setTexture(key: string): unknown;
}

/**
 * Shows `key` on the sprite: plays the animation with this key if there is one (keeps it running if it
 * already plays), otherwise stops any animation and shows the still picture `key`. Returns true if animated.
 */
export function showVisual(sprite: VisualLike, key: string): boolean {
    if (sprite.scene.anims.exists(key)) {
        sprite.play(key, true);
        return true;
    }
    if (sprite.anims.isPlaying) sprite.anims.stop();
    sprite.setTexture(key);
    return false;
}

/** Restores idle after a complete action and releases the script if the action is interrupted. */
export function playVisualOnce(sprite: GameObjects.Sprite, key: string, idle?: string): Promise<void> {
    if (!sprite.active || !sprite.scene.anims.exists(key)) return Promise.resolve();
    return new Promise(resolve => {
        const event = `animationcomplete-${key}`;
        const finish = () => {
            sprite.off(event, complete);
            sprite.off('animationstop', stopped);
            sprite.off('destroy', finish);
            resolve();
        };
        const stopped = (animation: Animations.Animation) => {
            if (animation.key === key) finish();
        };
        const complete = () => {
            finish();
            if (idle) showVisual(sprite, idle);
        };
        sprite.once(event, complete);
        sprite.on('animationstop', stopped);
        sprite.once('destroy', finish);
        sprite.play({ key, repeat: 0 });
    });
}

/** The first of `keys` that has an animation, or undefined. */
export function firstAnimated(scene: { anims: { exists(key: string): boolean } }, keys: string[]): string | undefined {
    return keys.find(k => scene.anims.exists(k));
}

/** A walk animation to play and whether to mirror it. */
export interface WalkChoice { key: string; flipX: boolean }

/**
 * Candidate walk animations of Ksyusha, best first (the first existing one is played):
 * 1. 4 screen directions `<prefix>_d_walk` / `u_walk` / `l_walk` / `r_walk` (left ↔ right mirrored if one is missing);
 * 2. diagonals `<prefix>_ur_walk` (walking up) and `<prefix>_dr_walk` — left mirrors right;
 * 3. for up/down without own frames — the side view.
 */
export function walkAnimChoices(prefix: string, facing: 'dr' | 'dl' | 'ur' | 'ul', dir: 'd' | 'u' | 'l' | 'r'): WalkChoice[] {
    const left = facing === 'dl' || facing === 'ul';
    const up = facing === 'ur' || facing === 'ul';
    const k = (n: string) => `${prefix}_${n}_walk`;
    const out: WalkChoice[] = [{ key: k(dir), flipX: false }];
    if (dir === 'l') out.push({ key: k('r'), flipX: true });
    if (dir === 'r') out.push({ key: k('l'), flipX: true });
    if (up) out.push({ key: k('ur'), flipX: left });
    out.push({ key: k('dr'), flipX: left });
    if (dir === 'd' || dir === 'u') {
        out.push({ key: k(left ? 'l' : 'r'), flipX: false }, { key: k(left ? 'r' : 'l'), flipX: true });
    }
    return out;
}
