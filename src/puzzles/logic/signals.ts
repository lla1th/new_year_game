// Each relay flips its own lamp and its orthogonal neighbours.
export function pressRelay(mask: number, cell: number): number {
    for (let i = 0; i < 9; i++) {
        if (Math.abs(i % 3 - cell % 3) + Math.abs(Math.floor(i / 3) - Math.floor(cell / 3)) <= 1) mask ^= 1 << i;
    }
    return mask;
}
export const ALL_LIT = 511;
export const SIGNAL_START = [0, 2, 3, 4, 7, 8].reduce(pressRelay, ALL_LIT);
export function relayHint(mask: number): number {
    for (let moves = 1; moves <= ALL_LIT; moves++) {
        let result = mask;
        for (let i = 0; i < 9; i++) if (moves & (1 << i)) result = pressRelay(result, i);
        if (result === ALL_LIT) return Math.log2(moves & -moves);
    }
    return -1;
}
