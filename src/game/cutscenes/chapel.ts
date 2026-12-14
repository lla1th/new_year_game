import { registerCutscene } from '../scenes/registry';
import { playVideo } from './video';

/*
 * Часовня. «План Тика и Така» (docs/cutscenes/CUTSCENES.md §6): близнецы ловят Ксюшу в клетку на втором этаже башни.
 * Ролик кончается Ксюшей в клетке на полу и шпицем у дверцы — с этого кадра начинается эпизод за шпица.
 */
registerCutscene('cage_trap', async (_scene, skipped) => playVideo('cage_trap', skipped), { video: true });
