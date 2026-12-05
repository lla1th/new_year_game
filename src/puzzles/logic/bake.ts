export type BiscuitShape = 'star' | 'tree' | 'bell';

export const ORDER: readonly BiscuitShape[] = ['star', 'tree', 'bell'];

export function addShape(filled: number, shape: BiscuitShape): number {
    return ORDER[filled] === shape ? filled + 1 : filled;
}

export function glazeBatch(filled: number): boolean {
    return filled === ORDER.length;
}
