# Объекты сцены, проект А-3: CHAPEL, FOREST, CAVE — план

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline).

**Goal:** перевести на формат `defineScreen` экраны `chapel`, `tower` (район CHAPEL), `path` (FOREST), `cave` (CAVE) без изменения поведения.

**Architecture:** как в А-2: `compileScreen(def).script` в `LevelScript.screens`; доказательство — `expectEquivalent` (`tests/scene/equivalence.ts`) + `checkScreen`. Эпизод за шпица (`P-CAGE`) и катсцены ищут точки и спрайты по прежним именам — имена не меняются.

**Spec:** `docs/superpowers/specs/2026-12-09-scene-objects-editor-design.md` (§8.3). Предыдущие: `…a1-pilot.md`, `…a2-square-home.md`.

## Global Constraints

- Те же, что в А-2: игра не ломается после коммита; файл `src/scenes/<район>/<id>.ts`; `at` — подошвы, `click`/`approach`/`blocker` — смещения от `at`; порядок объектов значим для наложения кликов; коммиты на русском; push в `v0.0.2`; PR не создавать; старые карты не удалять.
- Спрайт и зона с одним именем сливаются в один объект (`at` — спрайта); слои одного предмета подсвечиваются через `highlight: { mode: 'glow', with: [...] }` по бывшему `OUTLINE_SPRITES`.
- Контуры из `interactionContours.ts` переносятся в `highlight.mode.contour` (×4 по обеим осям; для `bg_square` ×4 по x) только у НЕ-выходных объектов; выходы остаются на стрелке.
- Основания «до флага» — `closedBlockers`/`blockersUntil`; `frozen` у спрайтов переносится в `frozen`.

## Review Focus

1. Условные ветви одной зоны (`mechanism`: MIDNIGHT / CAVE_DONE / по умолчанию; `snail`: пять веток; `call`, `path_*`, `vasilisa`, `cabinet`, `to_cave`) — каждая ветвь работает как раньше при каждом наборе флагов.
2. Эпизод клетки: имена зон `cage_latch`, `stopper`, `twins`, `box_step`, `box_climb`, точки `cage_*` и спрайты `cage_*`, `box_l`, `tik_cage`, `tak_cage` на месте — `tests/levels/chapel.test.ts` и e2e `cage-play` зелёные.
3. `onEnter` с переходом (`chapel` при `CHAPEL_CAGED`, `tower`, лес `FOREST_FORK_1`) — без подвисания.
4. Развилки леса: `advance` перезаходит на тот же экран (`goto FOREST path`), `FOREST_HEARD` сбрасывается.
5. Выход `to_cave`/`door` с условиями — запертая ветвь показывает реплику, а не уходит.

## Tasks

### Task 1: CHAPEL — `chapel`

**Files:** Create `src/scenes/chapel/chapel.ts`, `tests/scene/chapelEquivalence.test.ts`; Modify `src/game/levels/CHAPEL.ts` (+ переход на `screenMap` в тестах, читающих `.map`).
- [ ] Failing test: `expectEquivalent(chapel, 'assets/maps/chapel.json', [∅, {CHAPEL_BRIEFED}, {CHAPEL_CAGED}, {TOWER_CABINET_OPEN}])` — FAIL (нет файла).
- [ ] Перевести экран (улитка — пять веток по `CHAPEL_BRIEFED`/`CAGE_DONE`/`DEDUCED`/`CHAPEL_CAGED`; `tik`/`tak`/`pendulum` — `g.say`; `stairs`, `door`; `DEDUCE`, `CAGE_SCENE` через `g`/`g.run`).
- [ ] Run `npx vitest run tests/scene tests/levels` — PASS. Commit `refactor: экран chapel на формат экрана`.

### Task 2: CHAPEL — `tower`

**Files:** Create `src/scenes/chapel/tower.ts`, `tests/scene/towerEquivalence.test.ts`; Modify `CHAPEL.ts`.
- [ ] Failing test: `expectEquivalent(tower, 'assets/maps/tower_mechanism.json', [∅, {CHAPEL_CAGED}, {CAGE_DONE}, {TOWER_CABINET_OPEN, TOWER_GAP_SEEN}, {MIDNIGHT}, {CAVE_DONE}])`.
- [ ] Перевести: слияние спрайт+зона (`cage_tinsel`, `cage_open`, `stopper`, `cabinet`→`cabinet_open`, `gap`→`gap_fur`), `highlight.with` по `OUTLINE_SPRITES` (`cage`, `cage_latch`, `twins`, `box_*`, `cabinet`, `gap`), контуры `mechanism`, `cabinet`, `gap` (не выходы); `onEnter`/`cage_latch` запускают `P-CAGE` через `g.openPuzzle`; `mechanism` — три ветви; `FINALE_CLOCK` через `g.run`.
- [ ] Run `npm test`, e2e `cage-play`. Commit `refactor: экран tower на формат экрана`.

### Task 3: FOREST и CAVE; проверки; документация

**Files:** Create `src/scenes/forest/path.ts`, `src/scenes/cave/cave.ts`, `tests/scene/forestCaveEquivalence.test.ts`; Modify `FOREST.ts`, `CAVE.ts`, `tests/scene/screens.test.ts`, `docs/DECISIONS.md`.
- [ ] Failing test: `expectEquivalent` для `path` (`forest_path.json`; наборы с `FOREST_FORK_1/2`, `CAVE_FOUND`) и `cave` (`cave_inside.json`; `CAVE_DONE`).
- [ ] Перевести (`echo`, `advance`, `THIRD_CALL`, `HUG` через `g`/`g.run`). Все четыре экрана — в `screens.test.ts` (`checkScreen`).
- [ ] Run `npm test`, `npx vue-tsc --noEmit`, e2e `gate-play`, `cage-play`. `docs/DECISIONS.md` — запись А-3. Commit, `git fetch`, `git push -u origin v0.0.2`.
