import type { JointAngles } from './pose';

/** Деталь куклы (`public/data/rigs.json`). x, y — смещение точки крепления от точки крепления родителя (у корня — от ног). */
export interface RigPart {
    id: string;
    texture: string;
    x: number;
    y: number;
    /** Точка вращения внутри картинки, 0..1 (у конечностей — верх по центру). */
    pivotX: number;
    pivotY: number;
    z: number;
    parent?: string;
    /** Какой угол позы вращает деталь. */
    joint?: keyof JointAngles;
    /** Дальняя конечность: та же картинка, темнее. */
    back?: boolean;
    /** Размер заглушки, пока картинки нет. */
    w?: number;
    h?: number;
}

export interface RigDef {
    parts: RigPart[];
    /** Головы-эмоции: текстуры на замену детали `head`. */
    heads?: Partial<Record<'blink' | 'talk' | 'hihik' | 'surprised', string>>;
    /** Масштаб куклы на сцене (детали нарисованы крупнее, чем Ксюша в игре). По умолчанию 1. */
    scale?: number;
    /** Множитель углов (анфас и спина двигаются слабее). По умолчанию 1. */
    jointScale?: number;
}

export interface PartPlacement { id: string; texture: string; x: number; y: number; angle: number; z: number; back: boolean; pivotX: number; pivotY: number }

const RAD = Math.PI / 180;

/** Прямая кинематика: положение и угол каждой детали (относительно ног куклы), отсортировано по z. */
export function solveRig(rig: RigDef, a: JointAngles): PartPlacement[] {
    const scale = rig.jointScale ?? 1;
    const byId = new Map(rig.parts.map(p => [p.id, p]));
    const solved = new Map<string, PartPlacement>();
    const solve = (p: RigPart): PartPlacement => {
        const done = solved.get(p.id);
        if (done) return done;
        const own = p.joint ? a[p.joint] * scale : 0;
        let out: PartPlacement;
        if (p.parent) {
            const parentDef = byId.get(p.parent);
            if (!parentDef) throw new Error(`rig part "${p.id}": unknown parent "${p.parent}"`);
            const parent = solve(parentDef);
            const r = parent.angle * RAD;
            out = {
                id: p.id, texture: p.texture, z: p.z, back: !!p.back, pivotX: p.pivotX, pivotY: p.pivotY,
                x: parent.x + p.x * Math.cos(r) - p.y * Math.sin(r),
                y: parent.y + p.x * Math.sin(r) + p.y * Math.cos(r),
                angle: parent.angle + own,
            };
        } else {
            out = { id: p.id, texture: p.texture, z: p.z, back: !!p.back, pivotX: p.pivotX, pivotY: p.pivotY, x: p.x, y: p.y + a.bodyY, angle: own };
        }
        solved.set(p.id, out);
        return out;
    };
    return rig.parts.map(solve).sort((l, r) => l.z - r.z);
}
