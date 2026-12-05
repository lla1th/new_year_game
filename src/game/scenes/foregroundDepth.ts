interface ForegroundPart {
    depth: number;
    range?: readonly [start: number, end: number];
}

const layouts: Record<string, readonly ForegroundPart[] | undefined> = {
    // The transparent centre of the panorama separates the lamp from the bench.
    fg_square: [{ depth: 1017, range: [0, 0.5] }, { depth: 1064, range: [0.5, 1] }],
    fg_station: [{ depth: 924 }],
};

/** Depth follows the ground contact of each object in the foreground art. */
export function foregroundLayout (key: string): readonly ForegroundPart[] | undefined
{
    return layouts[key];
}
