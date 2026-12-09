import type { GameObjects, Input } from 'phaser';
import type { Edit } from '../../tools/editor/applyEdits';
import { bus } from '../events';
import type { FlagId } from '../game/data/types';
import { LEVELS } from '../game/levels';
import { pointInPolygon } from '../game/nav/geometry';
import { compileScreen } from '../game/scene/compile';
import { screenFile } from '../game/scene/registry';
import type { ScreenDef } from '../game/scene/types';
import type { LevelScene } from '../game/scenes/LevelScene';
import { gameState } from '../state/gameState';
import { cloneDef, dragHandle, fieldPath, listHandles, scaleEdit, setPath, type Handle } from './model';

const HIT_RADIUS = 16;
const GFX_DEPTH = 2_000_000;
const COLORS = { walk: 0x4cd964, block: 0xff5252, point: 0x4aa3ff, click: 0xffd54a, approach: 0x40e0d0, at: 0xffffff };

/** Редактор экрана: рисует хэндлы поверх сцены, перетаскивание превращает в правки и сохраняет их в TS-файл. */
export class Editor {
    readonly def: ScreenDef;
    private base: ScreenDef;
    private pending = new Map<string, Edit>();
    private gfx: GameObjects.Graphics | null = null;
    private labels: GameObjects.Text[] = [];
    private drag: { handle: Handle } | { panFrom: number; scroll: number } | null = null;
    private reloading = false;
    selected: string | null = null;
    showZones = true;
    status = '';
    statusError = false;
    onChange: () => void = () => {};

    constructor (private readonly scene: LevelScene, original: ScreenDef) {
        this.base = cloneDef(original);
        this.def = cloneDef(original);
        scene.input.on('pointerdown', (p: Input.Pointer) => this.onDown(p));
        scene.input.on('pointermove', (p: Input.Pointer) => this.onMove(p));
        scene.input.on('pointerup', () => this.onUp());
        scene.input.on('wheel', (_p: Input.Pointer, _o: unknown, _dx: number, dy: number) => this.onWheel(dy));
        bus.on('scene:ready', () => this.attach());
        this.attach();
    }

    get file (): string { return screenFile(this.def); }
    get dirty (): boolean { return this.pending.size > 0; }
    has = (flag: string): boolean => gameState.hasFlag(flag as FlagId);

    /** Флаги, от которых зависит вид экрана — для переключателей предпросмотра. */
    previewFlags (): string[] {
        const out = new Set<string>();
        const add = (c: unknown) => {
            if (typeof c === 'string') out.add(c);
            else if (c && typeof c === 'object' && 'not' in c) out.add((c as { not: string }).not);
        };
        if (this.def.backgroundIf) out.add(this.def.backgroundIf.flag);
        for (const o of Object.values(this.def.objects)) {
            o.states?.forEach(s => add(s.when));
            if (o.enabledIf) out.add(o.enabledIf);
            if (o.hiddenIf) out.add(o.hiddenIf);
        }
        return [...out].sort();
    }

    setFlag (flag: string, on: boolean): void {
        if (on) gameState.setFlag(flag as FlagId); else gameState.clearFlag(flag as FlagId);
        this.scene.refreshVisuals();
        this.redraw();
        this.onChange();
    }

    /** Применяет правки к рабочей копии и запоминает их для сохранения. */
    apply (edits: Edit[]): void {
        for (const e of edits) {
            setPath(this.def, e.path, e.value);
            this.pending.set(JSON.stringify(e.path), e);
        }
        this.status = '';
        this.redraw();
        this.onChange();
    }

    /** Куда запишется поле: в состояние или в базу (для подписи в инспекторе). */
    target (name: string, field: 'at' | 'scale' | 'flip'): string {
        const path = fieldPath(this.def, name, field, this.has);
        return path.includes('states') ? `состояние #${path[3]}` : 'база';
    }

    setField (name: string, field: 'at' | 'scale' | 'flip', value: number[] | number | boolean): void {
        this.apply([{ path: fieldPath(this.def, name, field, this.has), value }]);
        void this.reload();
    }

    async reload (): Promise<void> {
        if (this.reloading) return;
        this.reloading = true;
        try {
            const { script } = compileScreen(this.def);
            LEVELS[this.def.district].screens[this.def.id] = script;
            const scroll = this.scene.cameras.main.scrollX;
            await this.scene.editorReload(LEVELS[this.def.district], this.def.id);
            this.scene.cameras.main.scrollX = scroll;
            this.scene.refreshVisuals();
        } finally {
            this.reloading = false;
        }
    }   // слой пересоздаётся по событию scene:ready

    async save (): Promise<void> {
        const edits = [...this.pending.values()];
        if (edits.length === 0) { this.setStatus('Нечего сохранять', false); return; }
        try {
            const res = await fetch(`${import.meta.env.BASE_URL}__editor/save`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ file: this.file, edits }),
            });
            const json = await res.json() as { ok: boolean; message?: string };
            if (json.ok) {
                this.pending.clear();
                this.base = cloneDef(this.def);
                this.setStatus('Сохранено — страница перезагрузится', false);
            } else {
                this.setStatus(json.message ?? 'Не удалось сохранить', true);
            }
        } catch (e) {
            this.setStatus(`Не удалось сохранить: ${e instanceof Error ? e.message : String(e)}`, true);
        }
    }

    async cancel (): Promise<void> {
        const fresh = cloneDef(this.base);
        for (const k of Object.keys(this.def)) delete (this.def as unknown as Record<string, unknown>)[k];
        Object.assign(this.def, fresh);
        this.pending.clear();
        this.setStatus('Откат к последнему сохранённому', false);
        await this.reload();
    }

    private setStatus (text: string, error: boolean): void {
        this.status = text;
        this.statusError = error;
        this.onChange();
    }

    // --- ввод ---------------------------------------------------------------

    private handles (): Handle[] {
        const all = listHandles(this.def, this.has);
        return all.filter(h => {
            if (h.object) return h.kind === 'at' || h.object === this.selected;
            return this.showZones;
        });
    }

    private hit (x: number, y: number): Handle | null {
        let best: Handle | null = null, bestD = HIT_RADIUS;
        for (const h of this.handles()) {
            const d = Math.hypot(h.x - x, h.y - y);
            if (d <= bestD) { best = h; bestD = d; }
        }
        return best;
    }

    private onDown (p: Input.Pointer): void {
        if (p.rightButtonDown()) return;
        const h = this.hit(p.worldX, p.worldY);
        if (h) {
            this.drag = { handle: h };
            if (h.object) this.select(h.object);
            return;
        }
        const map = compileScreen(this.def).map;
        const zone = [...map.hotspots].reverse().find(z => pointInPolygon({ x: p.worldX, y: p.worldY }, z.shape));
        this.select(zone?.id ?? null);
        this.drag = { panFrom: p.x, scroll: this.scene.cameras.main.scrollX };
    }

    private onMove (p: Input.Pointer): void {
        if (!this.drag || !p.isDown) return;
        const drag = this.drag;
        if ('handle' in drag) {
            this.apply(dragHandle(this.def, drag.handle, p.worldX, p.worldY, this.has));
            drag.handle = listHandles(this.def, this.has).find(h => h.id === drag.handle.id) ?? drag.handle;
        } else {
            const max = Math.max(0, this.def.width ?? 1920) - 1920;
            this.scene.cameras.main.scrollX = Math.min(max, Math.max(0, drag.scroll - (p.x - drag.panFrom)));
        }
    }

    private onUp (): void {
        const wasHandle = this.drag && 'handle' in this.drag;
        this.drag = null;
        if (wasHandle) void this.reload();
    }

    private onWheel (dy: number): void {
        const name = this.selected;
        if (!name || !this.def.objects[name]?.sprite) return;
        this.apply([scaleEdit(this.def, name, dy < 0 ? 1.02 : 1 / 1.02, this.has)]);
        void this.reload();
    }

    select (name: string | null): void {
        this.selected = name;
        this.redraw();
        this.onChange();
    }

    // --- рисование ----------------------------------------------------------

    attach (): void {
        this.gfx = this.scene.add.graphics().setDepth(GFX_DEPTH);
        this.labels = [];
        this.redraw();
    }

    private label (x: number, y: number, text: string): void {
        this.labels.push(this.scene.add.text(x + 10, y - 22, text, { fontSize: '20px', color: '#ffffff', backgroundColor: '#000000aa' }).setDepth(GFX_DEPTH + 1));
    }

    redraw (): void {
        const g = this.gfx;
        if (!g || !g.active) return;
        g.clear();
        this.labels.forEach(l => l.destroy());
        this.labels = [];
        const poly = (pts: number[][], color: number, fill = 0) => {
            g.lineStyle(3, color, 0.95);
            if (fill) g.fillStyle(color, fill);
            g.beginPath();
            pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
            g.closePath();
            if (fill) g.fillPath();
            g.strokePath();
        };
        const map = compileScreen(this.def).map;
        if (this.showZones) {
            this.def.walkable.forEach(w => poly(w, COLORS.walk, 0.12));
            map.blockers.forEach(b => poly(b.map(v => [v.x, v.y]), COLORS.block, 0.2));
        }
        for (const z of map.hotspots) {
            const sel = z.id === this.selected;
            poly(z.shape.map(v => [v.x, v.y]), COLORS.click, sel ? 0.18 : 0);
        }
        for (const [name, o] of Object.entries(this.def.objects)) {
            if (name !== this.selected) continue;
            if (o.approach) {
                g.lineStyle(2, COLORS.approach, 0.9);
                g.lineBetween(o.at[0], o.at[1], o.at[0] + o.approach.at[0], o.at[1] + o.approach.at[1]);
            }
            this.label(o.at[0], o.at[1], name);
        }
        for (const h of this.handles()) {
            const color = h.kind === 'at' ? COLORS.at : h.kind === 'approach' ? COLORS.approach
                : h.kind === 'point' || h.kind === 'arrival' ? COLORS.point : h.kind === 'walkable' ? COLORS.walk
                    : h.kind === 'blockers' || h.kind === 'blocker' ? COLORS.block : COLORS.click;
            g.fillStyle(color, 1);
            g.lineStyle(2, 0x000000, 1);
            if (h.kind === 'at') { g.fillCircle(h.x, h.y, 9); g.strokeCircle(h.x, h.y, 9); }
            else { g.fillRect(h.x - 7, h.y - 7, 14, 14); g.strokeRect(h.x - 7, h.y - 7, 14, 14); }
            if (h.kind === 'point' || h.kind === 'arrival') this.label(h.x, h.y, h.id.replace(/^(pt|arr):/, ''));
        }
    }
}
