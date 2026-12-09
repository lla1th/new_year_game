import { registerScreenDef } from './registry';
import type { PolyDef, SceneObjectDef, ScreenDef } from './types';

export const defineScreen = (def: ScreenDef): ScreenDef => {
  if (import.meta.env.DEV) registerScreenDef(def);   // для редактора ?edit=1
  return def;
};
export const sceneObject = (def: SceneObjectDef): SceneObjectDef => def;
export const rect = (x: number, y: number, w: number, h: number): PolyDef => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
