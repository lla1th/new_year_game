import { GAME_HEIGHT, GAME_WIDTH } from '../game/data/types';
import type { Vec2 } from '../game/nav/geometry';

export interface RectLike { left: number; top: number; width: number; height: number }

/** Keep the dragged icon above the finger even when the game is heavily scaled down. */
export function touchDragLift (canvasHeight: number): number {
    return Math.max(60, 24 * GAME_HEIGHT / Math.max(1, canvasHeight));
}

/** Screen (client) coordinates → game coordinates 1920×1080, given the canvas bounding rect. */
export function clientToGame(clientX: number, clientY: number, rect: RectLike): Vec2 {
    return {
        x: ((clientX - rect.left) * GAME_WIDTH) / rect.width,
        y: ((clientY - rect.top) * GAME_HEIGHT) / rect.height,
    };
}
