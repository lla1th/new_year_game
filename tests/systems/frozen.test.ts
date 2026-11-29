import { test, expect } from 'vitest';
import { isFrozen } from '../../src/game/systems/frozen';
import type { SpriteDef } from '../../src/game/map/parseTiledMap';

const def: SpriteDef = { name: 'sveta', texture: 'sveta_idle', pos: { x: 0, y: 0 }, depthY: 0 };

test('замёрзший, пока флага нет', () => expect(isFrozen({ ...def, frozenUntil: 'SVETA_THAWED' }, () => false)).toBe(true));
test('оттаял после флага (в т.ч. из сохранения)', () => expect(isFrozen({ ...def, frozenUntil: 'SVETA_THAWED' }, f => f === 'SVETA_THAWED')).toBe(false));
test('без frozenUntil никогда не замёрзший', () => expect(isFrozen(def, () => false)).toBe(false));
