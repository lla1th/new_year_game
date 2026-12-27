/** «Кто когда заходил»: события у купе Брюзгина в настоящем порядке. */
export const VISITS = ['ledenchik', 'plombir', 'peacock', 'samovarova', 'fifa'] as const;
export type Visit = typeof VISITS[number];
/** В таком порядке карточки лежат перед игроком. */
export const VISIT_CARDS: readonly Visit[] = ['fifa', 'peacock', 'ledenchik', 'samovarova', 'plombir'];

/** Каждая улика доказывает, что первое событие было раньше второго. */
const PROOFS = [
    { before: 'ledenchik', after: 'plombir', proof: 'photo' },
    { before: 'plombir', after: 'peacock', proof: 'tracks' },
    { before: 'peacock', after: 'samovarova', proof: 'grumble' },
    { before: 'samovarova', after: 'fifa', proof: 'teapot' },
] as const satisfies readonly { before: Visit; after: Visit; proof: string }[];

export type VisitResult = 'ok' | 'incomplete' | typeof PROOFS[number]['proof'];

/** Неверный порядок возвращает улику, которой он противоречит. */
export function checkVisits(order: readonly (Visit | undefined)[]): VisitResult {
    if (VISITS.some(visit => !order.includes(visit))) return 'incomplete';
    return PROOFS.find(({ before, after }) => order.indexOf(before) > order.indexOf(after))?.proof ?? 'ok';
}

/** Нажатие на карточку ставит её в первое свободное место, повторное — убирает. */
export function toggleVisit(order: readonly (Visit | undefined)[], visit: Visit): (Visit | undefined)[] {
    const slots = Array.from({ length: VISITS.length }, (_, i) => order[i]);
    const at = slots.indexOf(visit);
    const free = slots.indexOf(undefined);
    if (at >= 0) slots[at] = undefined;
    else if (free >= 0) slots[free] = visit;
    return slots;
}
