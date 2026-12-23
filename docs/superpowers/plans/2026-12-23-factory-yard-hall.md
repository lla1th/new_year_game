# Factory Yard and New Hall Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Двор фабрики, цех 3840 px и запуск цеха, после которого он работает до конца игры.

**Architecture:** Новый экран `yard` становится первым в `FACTORY`. Лента, огонь, глазурь, пряники и дым — слой `factoryMotion`, который
зависит только от флага `FACTORY_VALVE_ON`; катсцена запуска лишь по очереди открывает его части. Картинки идут через импортёр.

**Tech Stack:** Vue 3, TypeScript, Phaser 4, Vitest, Playwright, Python + Pillow.

**Spec:** `docs/superpowers/specs/2026-12-23-factory-yard-hall-design.md`

## Global Constraints
- Ветка `v0.0.3`; в `master` не вливать. Коммиты на русском, Conventional Commits.
- Сюжет, загадки, предметы, порядок квестов не меняются. Новых флагов нет: «работает» = `FACTORY_VALVE_ON`.
- Из цеха во двор — только при `FACTORY_DONE`.
- Перед вызовом API Phaser сверяться с context7. Для браузера — Playwright MCP, без него спросить автора.
- После правки экранов — `npm run maps:build`, после картинок — `python3 tools/assets/make_mobile.py`.
- Во время e2e не править `public/`.

## Review Focus
1. Старое сохранение в `hall` со старыми координатами → Ксюша стоит на проходимом полу (Task 3).
2. Сохранение с `FACTORY_VALVE_ON` → цех уже работает, запуск не повторяется (Task 2).
3. Пропуск запуска в любой момент → работающий цех, камера снова следит за Ксюшей (Task 4).
4. Карта города из двора до первого входа в цех → уйти можно; после `FACTORY_INTRO` без `FACTORY_DONE` — нельзя (Task 1).
5. «Уменьшить движение» → лента и дым стоят, свет горит (Task 2).

---

### Task 1: Двор как экран
**Files:** Create `src/scenes/factory/yard.ts`; Modify `src/game/levels/FACTORY.ts`, `src/scenes/factory/hall.ts`, `src/scenes/square/sleigh.ts`, `src/game/scenes/LevelScene.ts` (`onMapTravel`), `src/game/debugStages.ts`, `tools/build-maps.ts`, `public/data/texts/ru.json`; Test `tests/levels/factory.test.ts`, `tests/scene/screens.test.ts`

**Interfaces:**
- Produces: экран `{ district: 'FACTORY', screen: 'yard' }` с объектами `to_hall`, `to_alley`, `sign`, `chimneys`, `boxes`; `factoryHoldsPlayer(has: (f: FlagId) => boolean): boolean` в `src/game/levels/FACTORY.ts`.

- [ ] Падающие тесты в `factory.test.ts`:
```ts
test('район открывается со двора', () => expect(FACTORY.firstScreen).toBe('yard'));
test.each([
  [[], false], [['FACTORY_INTRO'], true], [['FACTORY_INTRO', 'FACTORY_DONE'], false],
] as const)('фабрика держит игрока: %s → %s', (flags, held) =>
  expect(factoryHoldsPlayer(f => (flags as readonly string[]).includes(f))).toBe(held));
test('двор: арка ведёт в цех, дорога — к саням', async () => {
  const h = harness(FACTORY); await h.enter('yard');
  await h.click('to_hall'); expect(h.log).toContain('goto:FACTORY:hall');
  await h.enter('yard'); await h.click('to_alley'); expect(h.log).toContain('goto:SQUARE:sleigh');
});
```
- [ ] `npx vitest run tests/levels/factory.test.ts` → FAIL: `yard` нет.
- [ ] Написать `yard.ts` по раскладке `docs/prompts/layouts/factory/yard.png`: `background: 'bg_factory_yard'`, `footsteps: 'snow'`, `music: 'mus_factory'`, пол y 760–1060, `arrivals` для `sleigh` и `hall`. `to_alley` ведёт в `SQUARE/sleigh` всегда.
- [ ] В `hall.ts` заменить `to_square` на `to_yard` (замок и реплика `factory.to_square.blocked` прежние), удалить `squareExitTarget`; добавить `arrivals.yard`. В `sleigh.ts` ключ `arrivals.hall` → `yard`. `onMapTravel` использует `factoryHoldsPlayer`. Стадия `factory` в `debugStages` → `yard`.
- [ ] Тексты: `factory.sign.inspect` «Пряничная фабрика. Буквы из глазури. Одну кто-то откусил.»; `factory.chimneys.cold` «Трубы холодные. Пряничная фабрика без дыма — как чайник без свистка.»; `factory.chimneys.smoke` «Дым колечками! Вот теперь пахнет Новым годом.»; `factory.boxes.inspect` «Коробки перевязаны, а внутри пусто. Ждут пряников.»; `factory.boxes.done` «Полные! И ни одного солёного.»
- [ ] Обновить ожидания `to_square` цеха в тестах; `npm run maps:build`; `npx vitest run tests/levels tests/scene tests/tools` → PASS. Commit `feat: добавить двор пряничной фабрики`.

### Task 2: Живой слой цеха
**Files:** Create `src/game/scenes/factoryMotion.ts`, `tests/scenes/factoryMotion.test.ts`; Modify `src/game/scenes/LevelScene.ts` (рядом с вызовом `buildAmbientMotion`), `src/game/scenes/ambientMotion.ts`

**Interfaces:**
- Produces: `type FactoryPart = 'glaze' | 'ovens' | 'belt' | 'boxes'`; `visibleParts(valveOn: boolean, launched: ReadonlySet<FactoryPart> | null): ReadonlySet<FactoryPart>` (`null` = запуска сейчас нет); `cookieX(seconds: number, index: number, count: number, from: number, to: number): number`; `buildFactoryMotion(scene, map, has): { update(delta: number): void; launch(part: FactoryPart): void; beginLaunch(): void; endLaunch(): void } | undefined`.

- [ ] Падающие тесты:
```ts
const all = ['glaze', 'ovens', 'belt', 'boxes'];
test('сохранение с вентилем: всё работает сразу', () => expect([...visibleParts(true, null)]).toEqual(all));
test('без вентиля всё стоит', () => expect(visibleParts(false, null).size).toBe(0));
test('во время запуска видно только открытое', () => expect([...visibleParts(true, new Set(['glaze'] as const))]).toEqual(['glaze']));
test('пряники едут вправо и возвращаются в начало', () => {
  expect(cookieX(0, 0, 10, 1180, 3180)).toBe(1180);
  expect(cookieX(1, 0, 10, 1180, 3180)).toBeGreaterThan(1180);
  for (let s = 0; s < 120; s += 7) expect(cookieX(s, 9, 10, 1180, 3180)).toBeLessThan(3180);
});
```
- [ ] Прогнать → FAIL; реализовать: скорость ленты 90 px/с, время не идёт при `prefers-reduced-motion`, свет печей остаётся. Прогнать → PASS.
- [ ] Двор: в `ambientMotion.ts` свет окон и дым труб для `bg_factory_yard` с флагом `FACTORY_VALVE_ON`. Commit `feat: оживить цех после починки`.

### Task 3: Картинки и раскладка 3840
**Ждёт картинки 48.1–48.8 в `docs/chatgpt_out/`.**
**Files:** Modify `tools/assets/import_chatgpt.py`, `public/data/assets.json`, `src/scenes/factory/hall.ts`, `src/game/scenes/interactionContours.ts`, `src/game/scenes/ambientMotion.ts`, `src/game/scenes/characterGrounding.ts`, `src/game/systems/foreground.ts`, `src/game/systems/shadowSightings.ts`; Test `tests/tools/staging.test.ts`, `tests/scene/screens.test.ts`, `tests/levels/factory.test.ts`

- [ ] Импортёр: 48.1 и 48.2 каждую до 1920×1080 и рядом в `bg_factory_hall_wide.webp` 3840×1080; двор и склад 1920×1080; предметы — через `SINGLES`, огонь — `SHEETS` 3×1; `prop_factory_cookies` — 9 кадров 96×96 из `pz_bake_cookies`. Ключи фонов `bg_factory_hall` и `bg_factory_storage` прежние, меняется путь.
- [ ] Падающий тест: `factory_hall.json` имеет ширину 3840, а каждый `approach` достижим из `spawn` через `NavGrid`.
- [ ] Тест на старое сохранение: точка `(2700, 780)` вне проходимой зоны нового цеха приводится к ближайшей проходимой тем же способом, каким `LevelScene` ставит Ксюшу при загрузке. Если такого шага нет — добавить его.
- [ ] Разложить `hall.ts`: бак (2610, 520), гнездо (2620, 530), лента x 1180–3180, `depthY` 742, колонна x 1920, глубина 1070, ворота (3650, 736), Пряня (3420, 760), Кондитер `konditer_calm` (3560, 845), `spawn` у ворот (3500, 930). Числа поправить по готовым картинкам, порядок зон не менять. Старый `fg_factory_hall` удалить.
- [ ] `npm run maps:build`, `make_mobile.py`, `npm test`, `npm run build` → PASS. Снять все экраны, сверить ноги, глубину и стык у колонны. Commit `feat: подключить новый цех, двор и холодный склад`.

### Task 4: Запуск цеха
**Files:** Create `src/game/cutscenes/factory.ts`; Modify место импорта остальных `cutscenes/*`, `src/scenes/factory/hall.ts` (`vat.onItem.ITEM_VALVE`); Test `tests/levels/factory.test.ts`

**Interfaces:** Consumes: `buildFactoryMotion` из Task 2, `panCamera`, `releaseCamera`. Produces: катсцена `factory_launch`.

- [ ] Падающий тест: после `use('vat', 'ITEM_VALVE')` в журнале по порядку `cutscene:factory_launch`, `say:ksyusha:factory.vat.on`, `checkpoint`, и вентиль взят один раз.
- [ ] Катсцена: 0 с глазурь; 1,5 с печи (камера к ним); 3 с лента (камера едет вправо вместе с ней); 5 с коробки; 6 с возврат. `finally`: `endLaunch()`, камера к масштабу 1 и `releaseCamera()`. Флаг `FACTORY_VALVE_ON` ставится до неё. Звуки — `sfx_glaze_flow` и `sfx_chime`.
- [ ] Тест: `skipped` выполнен сразу → `endLaunch` и `releaseCamera` вызваны по одному разу. Прогнать → PASS. Commit `feat: запуск цеха от вентиля`.

### Task 5: Прохождение и документы
**Files:** Modify `tests/e2e/fair-factory-play.spec.ts`, `docs/WORLD_MAP.md`, `docs/QUESTS.md`, `docs/SCENE_LAYOUT.md`, `docs/CHATGPT_QUEUE.md`, `docs/DECISIONS.md`

- [ ] e2e: вход через двор, выход `to_yard`, новые координаты `hc('factory_hall', …)`; добавить пропуск запуска и загрузку с `FACTORY_VALVE_ON`.
- [ ] До правок записать, какие e2e уже падают; после — новых падений нет. Проверить `?mobile=1` на 844×390.
- [ ] Обновить документы, число экранов в `WORLD_MAP.md`. Commit `docs: описать двор и новый цех`.
