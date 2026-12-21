import type { GameObjects, Input } from 'phaser';

/**
 * Touch layouts use a wider working area, with the right edge reserved for close/pause.
 * The logical coordinates of each puzzle stay stable across viewport sizes.
 */
export const MOBILE_PUZZLE = { x: 880, y: 540, width: 1376, height: 840, scale: 1.25 } as const;
export const MOBILE_BOARD = { x: -268, y: 0, sideX: 410, sideWidth: 470, maxSize: 790 } as const;

/** Place a board drawn in its original coordinates into the larger mobile playing area. */
export function boardLayout(centerX: number, centerY: number, width: number, height = width) {
    const scale = MOBILE_BOARD.maxSize / Math.max(width, height);
    return { x: MOBILE_BOARD.x - centerX * scale, y: MOBILE_BOARD.y - centerY * scale, scale };
}

export function mobileBoard(root: GameObjects.Container, centerX: number, centerY: number, width: number, height = width) {
    const p = boardLayout(centerX, centerY, width, height);
    const board = root.scene.add.container(p.x, p.y).setScale(p.scale);
    root.add(board);
    return board;
}

/** Pointer mapped all the way through the nested board and its mobile scaling. */
export function localPointer(container: GameObjects.Container, pointer: Input.Pointer) {
    const world = container.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return container.getWorldTransformMatrix().applyInverse(world.x, world.y);
}
