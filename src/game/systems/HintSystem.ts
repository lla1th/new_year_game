import type { FlagId } from '../data/types';
import type { Goal } from '../script/types';

/**
 * Hint system: the hint button (nextHint) goes step 1 → 2 → 3 → 3 … per goal.
 * Hints come only on request: there is no automatic hint on idle.
 */
export class HintSystem {
    private step = 0;
    private obstacle?: string;
    private detail = 0;
    private goalFlag: FlagId | null;

    constructor(
        private readonly goals: Goal[],
        private readonly hasFlag: (f: FlagId) => boolean,
    ) {
        this.goalFlag = this.currentGoal()?.flag ?? null;
    }

    /** First goal whose flag is not set yet. */
    currentGoal(): Goal | null {
        return this.goals.find(g => !this.hasFlag(g.flag)) ?? null;
    }

    nextHint(): string | null {
        this.syncGoal();
        const g = this.currentGoal();
        if (!g) return null;
        const contextualHint = g.contextualHint?.(this.hasFlag);
        if (this.obstacle !== contextualHint) {
            this.obstacle = contextualHint;
            this.detail = 0;
        }
        if (contextualHint) {
            if (contextualHint.startsWith('hint.CAVE_FOUND.')) return contextualHint;
            if (this.detail < 2) return contextualHint + '.' + ++this.detail;
            return contextualHint;
        }
        const key = g.hintKeys[Math.min(this.step, 2)];
        this.step = Math.min(this.step + 1, 3);
        return key;
    }

    /** When the goal has changed the step counter goes back to 0. */
    notifyProgress(): void {
        this.syncGoal();
    }

    private syncGoal(): void {
        const flag = this.currentGoal()?.flag ?? null;
        if (flag !== this.goalFlag) {
            this.goalFlag = flag;
            this.obstacle = undefined;
            this.step = 0;
        }
    }
}
