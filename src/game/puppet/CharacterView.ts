/** Вид персонажа на сцене: кукла из деталей (PuppetView) или прежний спрайт (логика LevelScene). */
export interface CharacterView {
    setPosition(x: number, y: number): void;
    setDepth(d: number): void;
    /** Направление последнего шага (для выбора куклы и зеркала). */
    setFacing(dx: number, dy: number): void;
    /** Скорость в px/с; 0 — стоит. */
    setMoving(speedPx: number): void;
    setTalking(on: boolean): void;
    setPose(p: 'idle' | 'use' | 'hihik'): void;
    setVisible(v: boolean): void;
    update(dtMs: number): void;
    destroy(): void;
}
