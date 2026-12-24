/** Фазы листа — толчок, перенос веса, прокат, остановка лицом к берегу. */
export function skatingPose(angle: number, stopped: boolean) {
    const speed = Math.sin(angle);
    const turn = Math.abs(speed);
    const stride = (angle * 4 / Math.PI) % 1;
    const front = stopped || turn < 0.095;
    const frame = front ? 3 : turn < 0.21 || stride < 0.18 ? 0
        : stride < 0.34 || stride > 0.87 ? 1 : 2;
    return {
        frame, flip: !front && speed < 0,
        scale: 1 + speed * 0.065,
        // На передней дуге обходим верхний конец дорожки следов.
        dy: 38 * speed - (38 * speed + 55) * Math.exp(-(((Math.cos(angle) + 0.33) / 0.62) ** 2)),
        blade: frame < 2 ? 484 : 497,
    };
}
