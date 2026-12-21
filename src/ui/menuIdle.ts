/** Timed, purely decorative surprises while the player leaves the main menu alone. */
export const MENU_IDLE_EVENTS = [
    { id: 'star', startMs: 15_000, durationMs: 4_000 },
    { id: 'crow', startMs: 35_000, durationMs: 8_000 },
    { id: 'shadow', startMs: 60_000, durationMs: 7_000 },
    { id: 'snowman', startMs: 90_000, durationMs: 13_000 },
    { id: 'fireworks', startMs: 125_000, durationMs: 12_000 },
] as const;

export type MenuIdleEvent = typeof MENU_IDLE_EVENTS[number]['id'];
export const MENU_IDLE_CYCLE_MS = 180_000;

/** An injected timestamp keeps the sequence independent of browser timers and easy to test. */
export class MenuIdleClock {
    private since: number | null = null;

    setActive (active: boolean, now: number): void {
        this.since = active ? now : null;
    }

    activity (now: number): void {
        if (this.since !== null) this.since = now;
    }

    eventAt (now: number): MenuIdleEvent | null {
        if (this.since === null || now < this.since) return null;
        const elapsed = (now - this.since) % MENU_IDLE_CYCLE_MS;
        return MENU_IDLE_EVENTS.find(event =>
            elapsed >= event.startMs && elapsed < event.startMs + event.durationMs)?.id ?? null;
    }
}
