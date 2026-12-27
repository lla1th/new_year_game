# Square Alive Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Площадь загорается и заполняется вслед за делами Ксюши.

**Architecture:** Слой `squareMotion` кладёт на тёмный фон вырезки с огнями по флагам и проявляет их один раз. Предметы и жители — обычные
`sceneObject` с `states`. Мелочи по клику — необязательные анимации `registerAnim`.

**Tech Stack:** TypeScript, Phaser 4, Vitest, Python + Pillow.

**Spec:** `docs/superpowers/specs/2026-12-23-square-alive-design.md`

## Global Constraints
- Ветка `v0.0.3`; в `master` не вливать. Коммиты на русском, Conventional Commits.
- Загадок, предметов, заданий не добавлять; бар и цепочку с пробкой не менять.
- Новые флаги только `SQUARE_SEEN_FAIR`, `SQUARE_SEEN_FACTORY`.
- Новые зоны не перекрывают выходы, скамейку и жителей.
- После правки экранов — `npm run maps:build`, после картинок — `python3 tools/assets/make_mobile.py`. Браузер — после слова автора.

## Review Focus
1. Старое сохранение со всеми делами → всё горит, загорание не мешает ходить (Task 1).
2. Полночь → вырезок нет, виден полуночный фон (Task 1).
3. Второй возврат на площадь → огни горят сразу (Task 1).
4. Быстрые повторные клики по крыше и окну → сценка не запускается дважды поверх себя (Task 2).
5. «Уменьшить движение» → огни без загорания, снег и снежки не летают (Tasks 1, 2).

---

### Task 1: Огни города
**Files:** Create `src/game/scenes/squareMotion.ts`; Modify `src/game/scenes/LevelScene.ts`, `src/game/data/types.ts`; Test `tests/scenes/squareMotion.test.ts`

**Interfaces — Produces:** `lightsUp(has): SquareLight[]` — какие вырезки горят; `buildSquareMotion(scene, map, has, set)` → `{ update(delta): void } | undefined`.

- [x] Тесты: без флагов — пусто; `FAIR_LIT` → ярмарка и гирлянды; `FACTORY_VALVE_ON` → фабрика; `MIDNIGHT` → пусто; первый показ проявляется и ставит флаг, второй — сразу.
- [x] Код, прогон, коммит.

### Task 2: Мелочи по клику
**Files:** Create `src/game/cutscenes/square.ts`; Modify `src/scenes/square/square.ts`, `public/data/texts/ru.json`; Test `tests/scenes/squareTricks.test.ts`, `tests/levels/square.test.ts`

**Interfaces — Produces:** анимации `square_roof_snow`, `square_window_dance`, `square_window_cat`, `square_window_cake`, `square_snowballs`.

- [x] Тесты: крыша, окна и сугроб вызывают свою анимацию и реплику; сугроб — только при `FAIR_SNOWMAN_NOSE`; после снежков Морковкин на месте.
- [x] Код, прогон, коммит.

### Task 3: Картинки (задание 50)
**Files:** Create `tools/assets/import_square.py`; Modify `public/data/assets.json`, `square.ts`, `ambientMotion.ts`, документы.

- [x] 50.1 и дым фабрики уже подключены. Для 50.2–50.7 выполнить `python3 tools/assets/import_square.py`, затем `python3 tools/assets/make_mobile.py`.
- [x] Тележка у ярмарки, санки у витрины, приезжие у вокзала и жители перед ёлкой появляются по флагам из спецификации. Окна и бросок используют листы из задания 50.
- [x] Проверить расположение на составном кадре, мобильные копии и сборку. В полном прогоне на Windows упала проверка POSIX-пути в `tests/tools/applyEdits.test.ts`. Проверки площади прошли.
