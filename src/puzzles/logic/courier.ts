/** Окно «Вызвать Курьера» (`docs/GAMEPLAY.md` §14). Варианты «куда» и «к скольки» пишет автор — пока черновые. */
export const WHERE = ['home', 'moon'] as const;
export const WHEN = ['midnight', 'later'] as const;
export type Where = typeof WHERE[number];
export type When = typeof WHEN[number];

export interface CourierChoice { where: Where; when: When }
/** Последний выбор игрока; нужен позже для кнопки «Отправить курьеру» (Telegram). */
export let lastCourierChoice: CourierChoice | null = null;
export const rememberCourierChoice = (c: CourierChoice): void => { lastCourierChoice = c; };

/** «На Луну» не возим: записка «Не возим. — М.» и выбор заново. */
export const isDeliverable = (c: CourierChoice): boolean => c.where !== 'moon';
