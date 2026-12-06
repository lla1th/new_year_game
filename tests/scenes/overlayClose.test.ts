import { describe, test, expect } from 'vitest';
import { closeResult, openShortcut } from '../../src/game/scenes/overlayClose';

describe('closing an overlay screen', () => {
  test('closing (✕ / background) right after the puzzle was solved still counts as solved', () => {
    expect(closeResult(false, { isSolved: () => true })).toBe(true);
    expect(closeResult(false, { isSolved: () => false })).toBe(false);
    expect(closeResult(true, { isSolved: () => false })).toBe(true);
  });

  test('reopening an already solved screen resolves at once (no soft-lock)', () => {
    expect(openShortcut({ isSolved: () => true })).toBe(true);
    expect(openShortcut({ isSolved: () => false })).toBe(false);
  });

});
