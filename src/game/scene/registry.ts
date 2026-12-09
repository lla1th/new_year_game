import type { LevelId } from '../data/types';
import type { ScreenDef } from './types';

/** Реестр экранов нового формата — для редактора (только dev). */
const defs = new Map<string, ScreenDef>();

export const registerScreenDef = (def: ScreenDef): void => { defs.set(`${def.district}/${def.id}`, def); };
export const getScreenDef = (district: LevelId, id: string): ScreenDef | undefined => defs.get(`${district}/${id}`);
/** Файл экрана по правилу: `src/scenes/<район в нижнем регистре>/<id>.ts`. */
export const screenFile = (def: Pick<ScreenDef, 'district' | 'id'>): string => `src/scenes/${def.district.toLowerCase()}/${def.id}.ts`;
