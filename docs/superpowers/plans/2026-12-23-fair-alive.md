# Fair Alive Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** После рубильника карусель крутится, на ней катаются, на задворках светло и играют кукольный спектакль.

**Architecture:** Слой `fairMotion` строится вместе с экраном и зависит от `FAIR_LIT` (как `factoryMotion` от вентиля). Катание и
спектакль — необязательные катсцены поверх него. Картинки приходят через импортёр; пока картинки нет, её часть слоя молчит.

**Tech Stack:** TypeScript, Phaser 4, Vitest, Python + Pillow.

**Spec:** `docs/superpowers/specs/2026-12-23-fair-alive-design.md`

## Global Constraints
- Ветка `v0.0.3`; в `master` не вливать. Коммиты на русском, Conventional Commits.
- Новых загадок, предметов, заданий нет. Новый флаг один: `FAIR_SHOW_SEEN`.
- Улики У1 и У2, крюк, рубильник, выходы не перекрываются новыми зонами.
- После правки экранов — `npm run maps:build`, после картинок — `python3 tools/assets/make_mobile.py`.
- Браузер и e2e — только после слова автора.

## Review Focus
1. Сохранение с `FAIR_LIT` → карусель сразу на полном ходу, без разгона (Task 1).
2. Пропуск катания в любой момент → Ксюша и шпиц видны, масштаб камеры 1, камера следит (Task 2).
3. Пропуск спектакля → куклы убраны, флаг стоит, второй раз — короткий вариант (Task 3).
4. До `FAIR_LIT` клик по карусели и сцене → прежний осмотр, катсцен нет (Tasks 2, 3).
5. «Уменьшить движение» → карусель стоит, камера не ездит (Tasks 1, 2).

---

### Task 1: Карусель
**Files:** Create `src/game/scenes/fairMotion.ts`; Modify `src/game/scenes/LevelScene.ts`, `src/scenes/fair/steps.ts`; Test `tests/scenes/fairMotion.test.ts`

**Interfaces — Produces:**
- `horseAt(turn: number, index: number, count: number): { x; y; scaleX; scale; front }` — место лошадки, `turn` в оборотах.
- `nextSpeed(speed: number, on: boolean, delta: number): number` — разгон 0→1 за 3 с, при `on=false` сразу 0.
- `buildFairMotion(scene, map, has)` → `{ update(delta): void; ride(on: boolean): void } | undefined`; поле `LevelScene.fairMotion`.

- [x] Тесты: передняя (`turn 0`) лошадка крупнее, ниже и смотрит вправо, задняя (`turn 0.5`) мельче, выше, смотрит влево и `front === false`; через оборот место то же; `nextSpeed(0, true, 1500) === 0.5`, не больше 1; построение с `FAIR_LIT` → скорость сразу 1.
- [x] Код; слои по глубине 1–4: задние лошадки, `prop_carousel_column`, передние, `fg_carousel_canopy`.
- [x] В `lightsOn` после `FAIR_LIT` — `g.wait(1400)`: Ксюша входит со стороны карусели, и игрок видит, как та трогается.
- [x] Прогон, коммит `feat: карусель на ярмарке крутится после включения света`.

### Task 2: Катание и гости
**Files:** Modify `src/game/cutscenes/fair.ts`, `src/scenes/fair/entrance.ts`, `src/game/scenes/LevelScene.ts` (`pinToScreen`), `src/game/data/types.ts`, `public/data/{characters.json,texts/ru.json}`, `src/game/audio/talkBlips.ts`; Test `tests/scenes/fairShow.test.ts`, `tests/levels/fair.test.ts`

**Interfaces — Produces:** катсцена `fair_carousel_ride`; говорящие `fair_guest_1`, `fair_guest_2`; мальчик — с картинкой 49.7 (Task 4).

- [x] Тесты: до света клик по карусели → `say:ksyusha:fair.carousel.inspect`, после → `cutscene:fair_carousel_ride`; пропуск → `ride(false)`, `setZoom(1)`, `releaseCamera` ровно по разу; гости отвечают только при `FAIR_LIT`.
- [x] Код: 9 с, масштаб 1.3, две подписи из трёх пар по очереди; подписи и кнопка пропуска остаются на экране при любом масштабе.
- [x] Прогон, коммит `feat: катание на карусели и разговорчивые гости ярмарки`.

### Task 3: Спектакль и свет на задворках
**Files:** Modify `src/game/cutscenes/fair.ts`, `src/scenes/fair/backyard.ts`, `src/game/scenes/ambientMotion.ts`, `types.ts` (`FAIR_SHOW_SEEN`), `ru.json`; Test те же.

**Interfaces — Produces:** катсцены `fair_puppet_show`, `fair_puppet_show_short`.

- [x] Тесты: до света — осмотр; первый клик → полная и флаг, второй → короткая; пропуск убирает кукол; улики доступны как раньше.
- [x] Код: 5 подписей по 4 с, короткий вариант — 2; куклы входят, качаются на нитках; шпиц лает на второй подписи.
- [x] Прогон, коммит `feat: кукольный театр и огни на задворках ярмарки`.

### Task 4: Картинки (ждёт задание 49)
**Files:** Create `tools/assets/import_fair.py`; Modify `public/data/assets.json`, экраны ярмарки, `src/game/artbook.ts`, `docs/{SCENE_LAYOUT,DECISIONS,CHATGPT_QUEUE}.md`; Test `tests/assets/*`

- [ ] Собрать 49.1–49.7, вырезать колонну и крышу, выставить числа в `fairMotion.ts`; `backgroundIf` задворок; зрители и мальчик.
- [ ] Проверить: видимая разница 49.1 и 49.4 с исходниками есть только в нужных местах.
- [ ] Мобильные копии, полный прогон, коммит `feat: подключить картинки живой ярмарки`.
