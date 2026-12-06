# v2: ярмарка и фабрика — план реализации (план 2 из 5)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Сделать проходимыми акты 2–3 (`docs/QUESTS.md` §2): лампочки и генератор, разморозка Ники; сани, Кондитер и Пряня, мешки, разморозка Лёхи и ворота к вокзалу — на фонах и персонажах от ChatGPT.

**Architecture:** На движке плана 1. Новое в движке: видимость спрайтов по флагам (`showIf` / `hideIf`) и второй фон экрана по флагу (ярмарка со светом). Две головоломки — чистая логика + экран `OverlayScreen`: P-GEN («соедини провода без пересечений», сетка как в Flow) и P-SACKS («все таблички врут»). Районы FAIR и FACTORY — сценарии `LevelScript`, карты из `tools/maps/*.ts`, разметка по фонам `public/assets/img/backgrounds/bg_fair_*`, `bg_factory_*`.

**Tech Stack:** Vue 3.5, TypeScript 5.9, Phaser 4.2.1, Vitest 5, Playwright (прямой, разрешён автором 29.11).

**Spec:** `docs/QUESTS.md` (§1–§4: акты 2–3, P-GEN, P-SACKS, предметы), `docs/CASE_FILE.md` §4 (улики У1–У3), `docs/CHARACTERS.md` (Ника, Лёха, Кондитер, Пряня, Мармеладыч, Блеск, продавец тира), `docs/WORLD_MAP.md` §3 (4a–5b), `docs/GAMEPLAY.md` §13.

## Global Constraints
- Всё из плана 1 (`docs/superpowers/plans/2026-11-29-v2-foundation-prologue.md`, Global Constraints) в силе.
- Лампочки — одна ячейка со счётчиком (`STACKABLE_ITEMS`), три штуки.
- Какао не кончается; ключ от саней, руль, вентиль, ключ склада, лопата, крюк, лампочки, пробка — расходуются (`QUESTS.md` §4).
- Анимация персонажей — кадры (ART_BIBLE §3); пока кадров нет — куклы плана 1. Код не должен зависеть от того, что есть.
- Тексты, которых нет в документах, — с пометкой `[ЧЕРНОВИК]`.

## Review Focus
1. **Повторный вход на ярмарку после запуска генератора** (в т.ч. после перезагрузки) → фон со светом, Ника оттаявшая, лампочек в генераторе не просят. Тест — Task 4.
2. **Закрыть экран P-GEN недорешённым** → прогресс проводов сохраняется до конца района, лампочки не теряются. Тест — Task 2.
3. **Отдать руль Пряне напрямую (а не Кондитеру)** → вежливый отказ, руль остаётся у Ксюши (цепочка только через Кондитера). Тест — Task 5.
4. **Ошибиться в P-SACKS много раз** → без штрафа, после двух ошибок записка М3 ровно один раз. Тест — Task 3.
5. **Прийти на склад фабрики без ключа или на вокзал до FACTORY_DONE** → реплика, перехода нет. Тест — Task 5.

---

### Task 1: Движок — спрайты по флагам и второй фон
**Files:** `src/game/map/parseTiledMap.ts`, `tools/mapSpec.ts`, `src/game/scenes/LevelScene.ts`, `src/game/systems/spriteRules.ts` (новый); тесты `tests/systems/spriteRules.test.ts`, `tests/tools/mapSpec.test.ts`.
**Interfaces (Produces):** `SpriteDef.showIf?: FlagId`, `SpriteDef.hideIf?: FlagId`; `LevelMap.backgroundIf?: { flag: FlagId; key: string }` (свойства карты `backgroundAlt`, `backgroundAltIf`); `isSpriteShown(def, hasFlag): boolean`; `backgroundFor(map, hasFlag): string`. Сцена пересчитывает видимость спрайтов в `refreshVisuals`; фон меняется при выставлении флага (плавно, 400 мс) и сразу при загрузке.
- [ ] Тесты: `showIf` скрыт до флага; `hideIf` скрыт после флага; оба — по правилам обоих; `backgroundFor` выбирает alt после флага; build→parse сохраняет поля. Запуск → FAIL.
- [ ] Реализация; `npx vitest run` → PASS. Commit `feat: спрайты по флагам и второй фон экрана`.

### Task 2: P-GEN — провода генератора
**Files:** `src/puzzles/logic/wires.ts`, `src/puzzles/screens/WiresScreen.ts`, `src/puzzles/screens/index.ts` (регистрация), `src/game/data/types.ts` (`PuzzleId` += `'P-GEN'`); тест `tests/puzzles/wires.test.ts`.
**Interfaces:** сетка 5×5, три пары концов (лампочки слева → клеммы справа), `WIRES_LEVEL` — фиксированная раскладка с единственным решением; `createWires(level)`, `drawPath(state, color, cells: Cell[]): WiresState` (путь — соседние клетки, начинается в конце своего цвета, не заходит в чужой конец и чужой провод; новый путь цвета заменяет старый), `isSolved(state)` (все пары соединены; заполнять все клетки не обязательно).
- [ ] Тесты: верный путь принимается; диагональ/разрыв отвергается; пересечение с чужим проводом отвергается; решение из трёх путей → `isSolved`; состояние экрана переживает закрытие (экран хранит state). → FAIL → реализация → PASS.
- [ ] Экран: клетки 120×120, перетаскивание пальцем/мышью от конца, красная подсветка запрета, кнопка «Сброс». Commit `feat: головоломка P-GEN — провода генератора`.

### Task 3: P-SACKS — мешки, где все таблички врут
**Files:** `src/puzzles/logic/sacks.ts`, `src/puzzles/screens/SacksScreen.ts`, регистрация, `PuzzleId` += `'P-SACKS'`; тест `tests/puzzles/sacks.test.ts`.
**Interfaces:** мешки A/B/C с табличками «САХАР», «СОЛЬ», «САХАР+СОЛЬ»; правда фиксирована: под «САХАР+СОЛЬ» — сахар, под «САХАР» — соль, под «СОЛЬ» — смесь. `taste(state, sack)` → содержимое; `assign(state, labels)` → верно/неверно; ошибка увеличивает `mistakes` и сбрасывает пробу; `solved` — верная раскладка. Записка М3 — шаг сценария после экрана, если `mistakes >= 2` и `NOTE_M3` ещё нет (флаг `FACTORY_M3_SHOWN` не нужен — `state.notes`).
- [ ] Тесты: проба «САХАР+СОЛЬ» даёт сахар; верная раскладка решает; неверная — `mistakes+1`; М3 один раз. → FAIL → реализация → PASS. Commit `feat: головоломка P-SACKS — мешки`.

### Task 4: Ярмарка — акт 2
**Files:** `src/game/levels/FAIR.ts`, `src/game/levels/SQUARE.ts` (Морковкин берёт пробку → лампочка + лопата), `tools/maps/fair_entrance.ts`, `tools/maps/fair_backyard.ts`, `public/data/{texts/ru.json,dialogs.json,talks.json,assets.json,rigs.json}`, `src/game/data/types.ts` (флаги `FAIR_SHED_DUG`, `FAIR_HOOK_TAKEN`, `FAIR_SPARE_BULB_TAKEN`, `FAIR_BLESK_HUNG`, `FAIR_SNOWMAN_NOSE`, `FAIR_BULBS_IN`); тест `tests/levels/fair.test.ts`.
**Сценарий:** `QUESTS.md` 2.1–2.7 дословно по предметам и улика У1/У2. Экран `entrance` (какао-бар с Никой — замёрзла до `FAIR_LIT`, тир, карусель, Блеск у палатки; фон `bg_fair_entrance` → `bg_fair_entrance_lit` по `FAIR_LIT`), экран `backyard` (сарай с генератором — закрыт сугробом до `FAIR_SHED_DUG`; сундук → У2, крюк, лампочка; сцена с привидением — осмотр). Генератор: принимает `ITEM_BULB` по одной (счётчик), при трёх — `openPuzzle 'P-GEN'` → `FAIR_LIT`, У1, разморозка Ники, диалог, `ITEM_COCOA` + `ITEM_SLEIGH_KEY`.
- [ ] Тест: полный проход акта 2 через harness, плюс Review Focus №1. → FAIL → реализация → PASS. Commit `feat: ярмарка — акт 2`.

### Task 5: Фабрика — акт 3
**Files:** `src/game/levels/FACTORY.ts`, `SQUARE.ts` (сани в переулке → `SLEIGH_MOVED`, руль), `tools/maps/factory_hall.ts`, `tools/maps/factory_storage.ts`, данные, флаги `FACTORY_PRYANYA_HEARD`, `FACTORY_RECONCILED`, `FACTORY_VALVE_ON`, `FACTORY_SACKS_DONE`; тест `tests/levels/factory.test.ts`.
**Сценарий:** `QUESTS.md` 3.1–3.8 и Review Focus №3, №5. Лёха замёрзла до `FACTORY_DONE`; дверь справа в цехе — задние ворота к вокзалу (после `FACTORY_DONE`).
- [ ] Тест: полный проход акта 3 через harness. → FAIL → реализация → PASS. Commit `feat: фабрика — акт 3`.

### Task 6: Сквозная проверка и задание на недостающий реквизит
**Files:** `tests/e2e/fair-factory-play.spec.ts`, `docs/ART_BIBLE.md` (задача T21: сугроб у сарая, сани в переулке, крупные планы генератора и мешков, иконки предметов T15).
- [ ] e2e: от площади (debug-флаги пролога) кликами через ярмарку и фабрику до открытых ворот к вокзалу; без ошибок консоли. Скриншоты экранов. Commit `test: сквозной проход ярмарки и фабрики`.
