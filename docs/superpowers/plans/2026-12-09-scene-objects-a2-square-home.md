# Объекты сцены, проект А-2: остальные экраны площади и район HOME — план

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** перевести на формат `defineScreen` экраны `tree`, `gate`, `sleigh` (район SQUARE) и `apartment`, `street`, `party` (район HOME), не меняя поведения игры.

**Architecture:** тот же приём, что в А-1: `compileScreen(def).script` подставляется в `LevelScript.screens`; действия `Step[]` переписываются в функции `g` (допустим `g.run(steps)` для сложных кусков, если перевод в `g` не прозрачен — их убираем в А-N). Эквивалентность старой карте доказывает общий тест из Задачи 1.

**Tech Stack:** Vue 3, TypeScript, Phaser 4, Vite 8, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-09-scene-objects-editor-design.md` (§8.3–8.4, расширения А-1 в конце). Предыдущий план: `2026-12-09-scene-objects-a1-pilot.md`.

## Global Constraints

- Игра не ломается ни после одного коммита; тесты уровней (`tests/levels`) без правок логики сценариев — меняется только способ описания.
- Файл экрана: `src/scenes/<район в нижнем регистре>/<id>.ts`; координаты `at` — подошвы; `click`/`approach`/`blocker` — смещения от `at`; панорамы записываются уже растянутыми (`absolute: true` для форм, привязанных к фону).
- Порядок объектов значим для наложения кликов (последний побеждает; житель `cursor: 'talk'` бьёт большую зону).
- Не менять `tests/tools/staging.test.ts` (его замена — в планах следующих районов).
- Коммиты — на русском, Conventional Commits; push в `v0.0.2`; PR не создавать.
- Ссылки на ключи реплик и флаги копируются из старых файлов дословно.
- Старые `tools/maps/*.ts` и `public/assets/maps/*.json` переведённых экранов НЕ удаляются (удаление — после последнего района); `npm run maps:build` не запускать для них.

## Review Focus

1. Слитые «спрайт + зона» с разными именами (`sveta`/`sveta_tinsel`, `sleigh`/`sleigh_parked`, `owl`) — после компиляции все старые имена спрайтов и `id` зон на месте (проверяет тест эквивалентности).
2. Условные варианты одной зоны (`when`/`unless` на одном `hotspot` в старом скрипте: `sveta`, `tree`, `owl`, `to_forest`/`gate`, `to_square` в `street`) — обе ветви ведут себя как раньше при каждом наборе флагов.
3. `onEnter` с катсценой и `goto` (`street` без `TOWER_CABINET_OPEN` уходит в CHAPEL; `sleigh` при `FACTORY_RECONCILED`) — выход из экрана не оставляет `onEnter` в подвешенном состоянии.
4. Экран-иллюстрация `party` (`illustration: true`, нет объектов) — флаг `illustration` сохраняется в скрипте.
5. Предметы на объекте без `onItem` для данного предмета — «не подходит» как раньше (`g.wrongItem`).

## File Structure

- Create `tests/scene/equivalence.ts` — `expectEquivalent(def, mapJsonPath, flagSets)`.
- Create `src/scenes/square/{tree,gate,sleigh}.ts`, `src/scenes/home/{apartment,street,party}.ts`.
- Modify `src/game/levels/SQUARE.ts`, `HOME.ts` (подставить `compileScreen(...).script`), `tests/scene/squareEquivalence.test.ts` (на общий помощник), `tests/scene/screens.test.ts` (прогон по новым экранам).
- Modify `docs/DECISIONS.md` (статус А-2).

---

### Task 1: Общий помощник эквивалентности

**Files:** Create `tests/scene/equivalence.ts`; Modify `tests/scene/squareEquivalence.test.ts`.

**Interfaces:**
- Produces: `expectEquivalent(def: ScreenDef, mapJson: string, flagSets?: Set<string>[]): void` — внутри `expect`: полное совпадение `compileScreen(def).map` и `parseTiledMap(readJson(mapJson))` (зоны отсортированы по `id`); имена спрайтов в прежнем порядке; сетка hit-test 10 px по всей ширине `widthPx` для каждого набора флагов (по умолчанию `[∅]`); при расхождении ошибка с точкой и именами зон.

- [ ] **Step 1:** вынести тело из `squareEquivalence.test.ts` в `expectEquivalent` (тест площади вызывает её; два набора флагов остаются).
- [ ] **Step 2:** Run `npx vitest run tests/scene/squareEquivalence.test.ts` — Expected: PASS (поведение не менялось).
- [ ] **Step 3:** Commit `test: общий помощник эквивалентности экранов`.

### Task 2: HOME — `street`, `apartment`, `party`

**Files:** Create `src/scenes/home/{street,apartment,party}.ts`; Modify `src/game/levels/HOME.ts`; Test `tests/scene/homeEquivalence.test.ts`.

**Interfaces:**
- Consumes: `defineScreen`, `sceneObject`, `rect`, `compileScreen`; `expectEquivalent`.
- Produces: экраны `HOME/street`, `HOME/apartment`, `HOME/party`.

- [ ] **Step 1: Failing test** `homeEquivalence.test.ts`: для каждого из трёх экранов `expectEquivalent(def, 'assets/maps/home_<id>.json', [∅, {HOME_SPITZ_FREED, HOME_NOTEBOOK_GOT}])`.
- [ ] **Step 2:** Run — FAIL (файлов нет).
- [ ] **Step 3:** написать три экрана по старым `tools/maps/home_*.ts` и скрипту `HOME.ts`: `sofa`, `table`, `fridge`, `door` (apartment, условные ветви `unless`/`when` → `onUse`/`onInspect`/`onItem` с `g.has`), `to_apartment`, `to_square` (street; `exit` с `when: 'TOWER_CABINET_OPEN'`, закрытая ветвь — реплика шпица `home.street.to_square.locked`), `party` без объектов. `onEnter` каждого экрана — через `g`; прологовая катсцена `g.cutscene`. В `HOME.ts` подставить `compileScreen(...).script`; для `party` сохранить `illustration: true` (поле скрипта) и убрать из `compileScreen` не нужно — задать его после компиляции: `{ ...compileScreen(party).script, illustration: true }`.
- [ ] **Step 4:** Run `npx vitest run tests/scene tests/levels` — Expected: PASS.
- [ ] **Step 5:** добавить экраны в `tests/scene/screens.test.ts` (`checkScreen` без ошибок). Если проверка ловит подход вне `walkable` у ВАНИЛЬНОЙ старой карты — это дефект данных: поправить в новом файле минимально и записать `Ruling:` в ledger.
- [ ] **Step 6:** Commit `refactor: район HOME на формат экрана`.

### Task 3: SQUARE — `sleigh`, `gate`

**Files:** Create `src/scenes/square/{sleigh,gate}.ts`; Modify `src/game/levels/SQUARE.ts`; Test `tests/scene/squareScreensEquivalence.test.ts`.

**Interfaces:** Consumes — как в Задаче 2, плюс `TO_TREE`, `GATE_SCENE`/`TRY_GATE` из `SQUARE.ts` (вынести общее в `squareSteps.ts` при необходимости). Produces — экраны `SQUARE/sleigh`, `SQUARE/gate`.

- [ ] **Step 1: Failing test:** `expectEquivalent` для `sleigh` и `gate` (`assets/maps/square_sleigh.json`, `square_gate.json`), наборы флагов `[∅, {SLEIGH_MOVED, GATES_OPEN}]`; в тесте SQUARE-сценариев (`tests/levels/square.test.ts`) уже есть проверки ворот — остаются зелёными.
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** перевести. `sleigh` — `onItem.ITEM_SLEIGH_KEY` (катсцена `nika_sleigh_park`, флаг `SLEIGH_MOVED`, реплика, `g.checkpoint()`), `to_factory` с `exit.when` по `SLEIGH_MOVED`; `onEnter` с `FACTORY_RECONCILED`. `gate` — `gate`/`owl`/`to_forest` с условиями `GATES_OPEN`; `to_forest` — `exit` в FOREST.
- [ ] **Step 4:** Run `npx vitest run tests/scene tests/levels` — Expected: PASS.
- [ ] **Step 5:** Commit `refactor: экраны sleigh и gate площади на формат экрана`.

### Task 4: SQUARE — `tree`; смысловые проверки; документация

**Files:** Create `src/scenes/square/tree.ts`; Modify `src/game/levels/SQUARE.ts`, `tests/scene/screens.test.ts`, `docs/DECISIONS.md`.

- [ ] **Step 1: Failing test:** `expectEquivalent` для `tree` (`square_tree.json`, флаги `[∅, {SVETA_THAWED, SQUARE_STAR_LIT}, {MIDNIGHT}]`); `screens.test.ts` проходит `checkScreen` по `tree`, `gate`, `sleigh`, `street`, `apartment` (с `cutsceneSprites` из соответствующих катсцен).
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** перевести `tree`: `sveta` (три ветви: заморожена / не светится / светится; `onItem.ITEM_STAR`), `sveta_tinsel`, `star_hair` (`onItem.ITEM_LOUPE`), `square_guest_{woman,boy,man}`, `tree` (ветви `SQUARE_STAR_LIT`), `sleigh_wreck`, `pryanya_after_ride`, `to_fair`, `to_square`; `onEnter` с катсценой `pryanya_sleigh_crash`. Общие шаги (`HANG_STAR`, `SVETA_STORY`) остаются в `squareSteps.ts` и вызываются через `g.run`. После этого `SQUARE.ts` целиком состоит из `compileScreen(...).script` для четырёх экранов.
- [ ] **Step 4:** Run `npm test` — Expected: PASS (505+ тестов); `npx vue-tsc --noEmit` — без ошибок.
- [ ] **Step 5:** `docs/DECISIONS.md`: запись «А-2: площадь и HOME переведены; остаются CHAPEL (chapel, tower), FAIR, FACTORY, STATION и вагоны, FOREST, CAVE, TOWER; затем удаление старого формата (§8.5)».
- [ ] **Step 6:** Commit `refactor: экран tree площади на формат экрана` и `docs: статус А-2`; `git fetch`, при необходимости merge; `git push -u origin v0.0.2`.

---

## Self-Review

- Покрытие спеки: §8.3 — SQUARE (остаток) и HOME; CHAPEL, FAIR, FACTORY, STATION, FOREST, CAVE, TOWER — планы А-3…; §8.5 удаление — после последнего района.
- Типы согласованы с А-1: `defineScreen`, `sceneObject`, `rect`, `compileScreen`, `ScreenGame`, `checkScreen(def, { cutsceneSprites })`.
- Известный риск: `illustration` — поле старого `ScreenScript`, `compileScreen` его не знает (задаётся поверх результата).
