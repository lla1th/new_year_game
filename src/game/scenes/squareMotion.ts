import type { FlagId } from '../data/types';

// Все районы теперь нарисованы на одной панораме. При первом возвращении
// оставляем район под инеем до открытия шторки, затем плавно снимаем слой.
const DISTRICTS = [
    ['FAIR_LIT', 'SQUARE_SEEN_FAIR'],
    ['FACTORY_VALVE_ON', 'SQUARE_SEEN_FACTORY'],
] as const;

export function newlyLitDistricts(has: (flag: FlagId) => boolean) {
    return has('MIDNIGHT') ? [] : DISTRICTS.filter(([lit, seen]) => has(lit) && !has(seen));
}
