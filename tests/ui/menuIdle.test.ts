import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MENU_IDLE_EVENTS, MENU_IDLE_CYCLE_MS, MenuIdleClock } from '../../src/ui/menuIdle';

describe('menu idle easter eggs', () => {
    it('shows each event only in its own time window, then repeats the sequence', () => {
        const clock = new MenuIdleClock();
        clock.setActive(true, 1000);
        for (const event of MENU_IDLE_EVENTS) {
            expect(clock.eventAt(1000 + event.startMs - 1)).toBeNull();
            expect(clock.eventAt(1000 + event.startMs)).toBe(event.id);
            expect(clock.eventAt(1000 + event.startMs + event.durationMs - 1)).toBe(event.id);
            expect(clock.eventAt(1000 + event.startMs + event.durationMs)).toBeNull();
        }
        expect(clock.eventAt(1000 + MENU_IDLE_CYCLE_MS + MENU_IDLE_EVENTS[0].startMs)).toBe('star');
    });

    it('starts waiting again after user interaction', () => {
        const clock = new MenuIdleClock();
        clock.setActive(true, 0);
        const first = MENU_IDLE_EVENTS[0];
        expect(clock.eventAt(first.startMs)).toBe('star');
        clock.activity(first.startMs + 100);
        expect(clock.eventAt(first.startMs + 100)).toBeNull();
        expect(clock.eventAt(first.startMs * 2 + 100)).toBe('star');
    });

    it('does not count time spent in a submenu or hidden tab', () => {
        const clock = new MenuIdleClock();
        expect(clock.eventAt(180_000)).toBeNull();
        clock.setActive(true, 180_000);
        clock.setActive(false, 181_000);
        clock.activity(240_000);
        expect(clock.eventAt(300_000)).toBeNull();
        clock.setActive(true, 300_000);
        expect(clock.eventAt(300_000 + MENU_IDLE_EVENTS[0].startMs - 1)).toBeNull();
        expect(clock.eventAt(300_000 + MENU_IDLE_EVENTS[0].startMs)).toBe('star');
    });

    it('has all local artwork required by the animated scene', () => {
        for (const file of [
            'ui/menu-winter-square.webp',
            'characters/street_crow.webp',
            'characters/m_shadow_peek.png',
            'characters/snowman_sweep_sheet.webp',
        ]) expect(existsSync('public/assets/img/' + file), file).toBe(true);
    });
});
