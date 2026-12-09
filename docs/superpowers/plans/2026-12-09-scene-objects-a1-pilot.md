# Объекты сцены, подсветка и редактор — план А-1: фундамент и пилот «площадь» Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Движок принимает экран в формате `defineScreen` (объекты с позицией, кликом, подсветкой и async-действиями) рядом со старым Tiled-форматом; экран `square` переведён; в `npm run dev` работает редактор `?edit=1`, который сохраняет правки чисел прямо в TS-файл экрана.

**Architecture:** `defineScreen` — чистые данные + функции. `compileScreen(def)` приводит их к тем же структурам, что уже использует `LevelScene` (`LevelMap` + `ScreenScript`), поэтому остальной движок не знает о новом формате. Действия-функции исполняются как новый шаг `{ run }` в `ScriptRunner`. Редактор — dev-only: Vite-плагин принимает правки `{ path, value }` и переписывает только текст числовых литералов через компилятор TypeScript.

**Tech Stack:** Phaser 4, Vue 3, Vite 8, TypeScript 5.9 (`typescript` API для редактора), Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-09-scene-objects-editor-design.md` (далее «спека»). Следующие планы (А-2…): перевод районов по §8 спеки, удаление старого формата.

## Global Constraints

- Игра не ломается ни после одного коммита; после каждой задачи зелёные `npm test` и `npx vue-tsc --noEmit`.
- Имена спрайтов для катсцен (`scene.getSprite('...')`) находятся по-прежнему; имя объекта = старый `id` зоны клика (спека §5.5).
- Поведение площади не меняется: тот же `LevelMap` и те же реплики/флаги/порядок шагов.
- Тексты (`ru.json`, `dialogs.json`) и ключи реплик не трогаются.
- Координаты `at` — подошвы в пикселях всей картинки; всё, что принадлежит объекту (`click`, `approach`, `blocker`, стрелка), — смещение от `at`; исключение `absolute: true`.
- Редактор: только `import.meta.env.DEV` и `?edit=1`; пишет только внутри `src/scenes/`; меняет только текст литералов (число, массив чисел, строка); целые пиксели, `scale` — до двух знаков.
- Коммиты: на русском, Conventional Commits, в конце — строки атрибуции из системного напоминания. Миграций БД нет. Документацию библиотек (TypeScript compiler API, Phaser, Vite) сверять через context7 до написания кода, который их использует.
- Расширения спеки, принятые в этом плане: `click: { size, offset? }` (смещение коробки, может быть `.5` для нечётной ширины); условие `{ hasItem: ItemId }` (замена `hideIfItem`); `when` у состояний спрайта — только флаг / `{ not }` / `{ hasItem }` (функцию принимают лишь `highlight.when` и действия); `ScreenDef.file` вычисляется правилом `src/scenes/<district в нижнем регистре>/<id>.ts`.

## Review Focus

1. Спрайт и зона клика с разными именами (`snowman` / `snowman_cork`, слои без клика) — после компиляции все старые имена спрайтов и `id` зон на месте.
2. Функция в `when` состояния спрайта — понятная ошибка компиляции, а не молчаливое игнорирование.
3. Правка числа в файле с CRLF, комментариями и висячими запятыми — остальной текст байт-в-байт тот же.
4. Нечётная ширина клика (`rect(1750,100,510,675)` и др.) — получается тот же многоугольник, что в `square.json`.
5. Правка с устаревшим путём (объект переименован после загрузки страницы) — отклонена, файл не тронут.
6. Правка поля, заданного состоянием, пишется в состояние, а не в базу.

## File Structure

- Create `src/game/scene/types.ts` — типы `ScreenDef`, `SceneObjectDef`, `Condition`, `HighlightSpec`, `ScreenGame`.
- Create `src/game/scene/define.ts` — `defineScreen`, `sceneObject`, `rect` (тождественные хелперы с типами).
- Create `src/game/scene/compile.ts` — `compileScreen(def): { map: LevelMap; script: ScreenScript }`.
- Create `src/game/scene/game.ts` — `makeScreenGame(ctx: ScriptContext): ScreenGame`.
- Create `src/game/scene/highlightDefaults.ts`, `src/game/scene/highlight.ts` — умолчания и `resolveHighlight`.
- Create `src/scenes/square/square.ts` — экран площади в новом формате.
- Create `tools/editor/applyEdits.ts`, `tools/editor/vitePlugin.ts`; `src/editor/` — слой редактора и инспектор.
- Modify: `src/game/script/types.ts`, `ScriptRunner.ts`, `selectSteps.ts`, `src/game/scenes/LevelScene.ts`, `src/game/levels/SQUARE.ts`, `tests/levels/harness.ts`, `vite.config.ts`.

---

### Task 1: Типы и `compileScreen` (чистая часть)

**Files:**
- Create: `src/game/scene/types.ts`, `src/game/scene/define.ts`, `src/game/scene/compile.ts`
- Test: `tests/scene/compile.test.ts`

**Interfaces:**
- Produces: `defineScreen(def: ScreenDef): ScreenDef`, `sceneObject(def: SceneObjectDef): SceneObjectDef`, `rect(x,y,w,h): Polygon`; `compileScreen(def: ScreenDef): { map: LevelMap; script: ScreenScript }`; тип `Condition = FlagId | { not: FlagId } | { hasItem: ItemId } | ((g: ScreenGame) => boolean)`.
- Форма `ScreenDef`: `id`, `district: LevelId`, `background`, `pixelArt?` (по умолчанию `false`), `width?`, `footsteps`, `music`, `backgroundIf?`, `depthScale?`, `walkable: Polygon[]`, `points: Record<string, [number, number]>`, `arrivals?: Record<string, { ksyusha: [n,n]; spitz: [n,n] }>`, `onEnter?: (g) => Promise<void>`, `objects: Record<string, SceneObjectDef>`. `arrivals.<from>` компилируется в точки `spawn_from_<from>` / `spitz_from_<from>`.
- Форма `SceneObjectDef`: `at`, `scale?`, `flip?`, `depthY?`, `sprite?: { name?, texture, anim?, ambient?, speaker?, canTurn?, route?, rotation? }`, `states?: { when: Condition; at?, scale?, flip?, visible?: boolean, name?, sprite?: Partial<…> }[]`, `frozen?: { until: FlagId; thawed?: string }`, `click?: { size: [w,h]; offset?: [dx,dy] } | { shape: [n,n][]; absolute?: boolean }`, `approach?: { at: [dx,dy]; face: Facing }`, `blocker?: { size: [w,h]; offset?: [dx,dy] } | { shape; absolute? }`, `cursor?: CursorKind`, `exit?: { to: { district: LevelId; screen?: string }; side: 'left'|'right'|'up'|'down' }`, `highlight?`, `onUse?`, `onInspect?`, `onItem?`, `supported?: boolean`, `enabledIf?`/`hiddenIf?: Condition` (зона клика; только флаг/`not`).

- [ ] **Step 1: Failing tests** в `tests/scene/compile.test.ts` (пока без площади — малый экран-фикстура):
  - `click.size [220,240]` + `offset [14,13]` при `at [716,867]` даёт `rect(620,640,220,240)` (верхний-левый угол = `at.x+dx-w/2`, нижняя грань = `at.y+dy`).
  - `approach.at [-181,83]` → `HotspotDef.approach = {x:535,y:950}`, `facing = 'ur'`; зона без `cursor` получает `'eye'`, объект с `exit` — `'exit'`.
  - объект со `states: [{ when:'F', at:[724,866], flip:true, name:'snowman_cork', sprite:{anim:'x'} }]` даёт два `SpriteDef`: база `hideIf:'F'` и `snowman_cork` с `showIf:'F'`, `flip:true`, `pos` из состояния.
  - состояние `{ when:{hasItem:'ITEM_CORK'}, visible:false }` → `hideIfItem:'ITEM_CORK'`; `{ when:'F', visible:false }` → `hideIf:'F'`.
  - `when` — функция в состоянии спрайта → `expect(() => compileScreen(def)).toThrow(/функци/)`.
  - `arrivals: { street: { ksyusha:[110,895], spitz:[184,916] } }` → `points.spawn_from_street`, `points.spitz_from_street`.
  - `absolute: true` у `click.shape` оставляет координаты как есть; без него — прибавляется `at`.
  - `depthY` отсутствует → `pos.y`.
- [ ] **Step 2: Run** `npx vitest run tests/scene/compile.test.ts` — FAIL (модуля нет).
- [ ] **Step 3: Implement** три файла по сигнатурам выше. Подсказки: типы `LevelMap`, `HotspotDef`, `SpriteDef` — из `src/game/map/parseTiledMap.ts`; `ScreenScript` — из `script/types.ts`; `ScreenScript.hotspots` строится в Task 2 (здесь пустой массив `[]`, `map: 'inline:<district>/<id>'`). Лимит спеки для состояний: у одного спрайта максимум по одному `showIf` и `hideIf` + `hideIfItem`; превышение — ошибка с именем объекта. `LevelMap.widthPx = width ?? 1920`.
- [ ] **Step 4: Run** тот же тест — PASS; `npx vue-tsc --noEmit` — без ошибок.
- [ ] **Step 5: Commit** `feat: формат экрана defineScreen и компиляция в LevelMap`.

---

### Task 2: Действия-функции и `g`

**Files:**
- Create: `src/game/scene/game.ts`
- Modify: `src/game/script/types.ts`, `src/game/script/ScriptRunner.ts`, `src/game/script/selectSteps.ts`, `src/game/scene/compile.ts`
- Test: `tests/scene/game.test.ts`

**Interfaces:**
- Consumes: `ScriptContext` (`ScriptRunner.ts`), `compileScreen` из Task 1.
- Produces: шаг `Step` `{ run: (g: ScreenGame) => Promise<void>; leaves?: boolean }`; `makeScreenGame(ctx: ScriptContext): ScreenGame` с методами из §5.4 спеки: `has/set/clear/hasItem/give/giveOnce/take/count/hasClue/clue/hasNote/spitzName`, `say/dialog/walkTo(point | [x,y])/face/play/cutscene/sfx/wait/goto(district, screen?)/openPuzzle/openTalk/note/checkpoint/chooseName/notebookArrive`, `highlight(name, mode, opts?)`, `unhighlight(name)`, `run(steps: Step[])`. `ScriptContext` получает необязательные `highlight?(name, mode, until?)`, `unhighlight?(name)`, `face?(dir)`, `walkToXY?(p)`. Компиляция заполняет `ScreenScript.hotspots`: по одному `HotspotScript` на объект с `click`; `onUse = [{ run: obj.onUse, leaves: !!obj.exit }]`, у объекта с `exit` без `onUse` — `{ goto }`-шаг из `exit.to`; `onItem` — по `{ run }` на предмет; `enabledIf/hiddenIf` → поля зоны.
- `leadsAway` считает `{ run, leaves: true }` переходом.

- [ ] **Step 1: Failing tests** `tests/scene/game.test.ts` (фейковый `ScriptContext`, как в `tests/levels/harness.ts`):
  - `g.set('F')` ставит флаг и вызывает `ctx.progress()`; `g.giveOnce('ITEM_X')` второй раз не добавляет предмет.
  - `g.say('snowman','k')` пишет в журнал `say:snowman:k`; `g.goto('CHAPEL')` → `goto:CHAPEL:`.
  - `g.walkTo([10,20])` вызывает `walkToXY`.
  - Шаг `{ run }` в `ScriptRunner.run([...])` исполняется и ждёт промис.
  - `leadsAway([{ run: async () => {}, leaves: true }], state) === true`, без `leaves` — `false`.
  - Скомпилированный экран-фикстура: `script.hotspots` содержит запись `hotspot:'door'` с `onUse` из одного шага `{ run }`, у объекта с `exit` — `leadsAway(...)` истинно без `onUse`.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** `makeScreenGame`; ветка `if ('run' in step)` в `ScriptRunner.runStep` (должна идти до проверки `'then'`); `leadsAway` + `HotspotScript` без изменений типов; в `compileScreen` собрать `hotspots`.
- [ ] **Step 4: Run** `npm test` целиком — PASS; `npx vue-tsc --noEmit`.
- [ ] **Step 5: Commit** `feat: действия-функции объектов сцены и API g`.

---

### Task 3: LevelScene принимает встроенную карту; harness

**Files:**
- Modify: `src/game/script/types.ts` (`ScreenScript.mapData?: LevelMap`), `src/game/scenes/LevelScene.ts` (≈ строка 519), `tests/levels/harness.ts`
- Test: `tests/levels/harness.test.ts` (новый) или правка существующих

**Interfaces:**
- Produces: `screenMap(sc: ScreenScript): LevelMap` в `src/game/script/screenMap.ts` — `sc.mapData ?? parseTiledMap(<json по sc.map>)` (в тестах json читается с диска, в игре — из `cache.json`; поэтому функция принимает `getJson: (path) => unknown`).

- [ ] **Step 1: Failing test:** `harness`/`checkLevelData` на уровне с одним `compileScreen`-экраном (`mapData` задан, `map: 'inline:…'`) проходит без чтения JSON; `harness(level).click('door')` пишет в журнал то, что делает `onUse`.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement:** `LevelScene.loadLevel`: `this.map = screenScript.mapData ?? parseTiledMap(...)`, загрузка json только когда `mapData` нет; `checkLevelData` и `square.test.ts`-подобные места берут карту через `screenMap`. `compileScreen` кладёт `mapData`.
- [ ] **Step 4: Run** `npm test` — PASS (старые уровни не затронуты).
- [ ] **Step 5: Commit** `feat: экран со встроенной картой и harness для нового формата`.

---

### Task 4: Площадь в новом формате (пилот)

**Files:**
- Create: `src/scenes/square/square.ts`
- Modify: `src/game/levels/SQUARE.ts`
- Test: `tests/scene/squareEquivalence.test.ts`

**Interfaces:**
- Consumes: Tasks 1–3. `SQUARE.screens.square` = результат `compileScreen(squareScreen).script`; экраны `tree`, `sleigh`, `gate` остаются старыми. `tools/maps/square.ts` и `public/assets/maps/square.json` пока остаются (эталон для теста; удаляются в плане А-N).

- [ ] **Step 1: Failing test** `squareEquivalence.test.ts`: `compileScreen(squareScreen).map` глубоко равен `parseTiledMap(readJson('assets/maps/square.json'))` (одинаковый порядок `hotspots` и `sprites`, `points`, `depthScale`, `backgroundIf`); плюс все старые тесты `tests/levels/square.test.ts` проходят без правок логики.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** `src/scenes/square/square.ts` механически (спека §8.4): каждый `hotspot` + одноимённый `sprite` → один объект; `snowman` + `snowman_cork` → состояние; `home_sign`…`fair_sign`, `stepladder`, `tree_star`, `gate_*`, `bench_cork`, `snowman_window_reflection` — объекты без `click`; зоны без спрайта (`tree`, `to_*`, `gate`) — объекты без `sprite` с `at` = низ-центр прямоугольника, `click.size` = его размер, `offset` по необходимости; варианты `{ hotspot, when, unless }` из `levels/SQUARE.ts` → один `onUse` с `if` в том же порядке приоритета (порядок шагов, реплики и флаги те же; `g.run(steps)` допустим для крупных блоков вроде `HANG_STAR`). Выходы — через `exit`. `onEnter` переносится как `g.run(…)` старого массива. Условия `blockers`/`walkable` — из `tools/maps/square.ts` без изменений.
- [ ] **Step 4: Run** `npm test` и `npx vue-tsc --noEmit` — PASS; затем `npm run e2e -- tests/e2e/prologue-play.spec.ts tests/e2e/panorama.spec.ts` (проверка, что игра по-прежнему проходит площадь).
- [ ] **Step 5: Commit** `feat: площадь переведена на формат объектов сцены`.

---

### Task 5: Подсветка

**Files:**
- Create: `src/game/scene/highlightDefaults.ts`, `src/game/scene/highlight.ts`
- Modify: `src/game/scene/types.ts`, `src/game/scene/compile.ts`, `src/game/scenes/LevelScene.ts` (`drawOutlines`, обработчик `highlight:all`, tap-вспышка), `src/game/scene/game.ts`, `src/scenes/square/square.ts`
- Test: `tests/scene/highlight.test.ts`

**Interfaces:**
- Produces: `type HighlightMode = 'glow'|'none'|{ contour: 'click'|Polygon }|{ arrow:[number,number]; dir:'up'|'down'|'left'|'right' }`; `resolveHighlight(obj: ResolvedObject, trigger: 'hover'|'hint'|'tap', has: (c: Condition) => boolean): HighlightMode` — применяет `highlight.when`, поле триггера, иначе умолчание: спрайт → `'glow'`, без спрайта → `{contour:'click'}`, `exit` → `{arrow, dir: side}` (уместное смещение — центроид клика). `ScreenScript.objects?: Record<string, ResolvedObject>` (то, что нужно подсветке: имя, mapped-спрайты `with`, `highlight`, `exit`). Постоянные команды: `g.highlight(name, mode, { until })` / `g.unhighlight(name)` → в `LevelScene` Map активных подсветок, сбрасывается в `loadLevel`, в сохранение не пишется; пропадает при появлении флага `until`.

- [ ] **Step 1: Failing tests:** `resolveHighlight` — умолчания трёх типов; `when` ложно → `'none'`; явное `hover: 'none'` отключает; `{ arrow }` берётся как задано. Тест `LevelScene`-независимой части постоянной подсветки: хранилище `ActiveHighlights` (`add/remove/active(has)`) снимает запись, когда флаг `until` стал истиной.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement.** В `drawOutlines` для зон с записью в `screen.objects` режим берётся из `resolveHighlight` (все три триггера: hover, `highlight:all` = hint, `tapFlash` = tap), для остальных зон — старый код без изменений; `highlight.with` заменяет `OUTLINE_SPRITES` для объектов нового формата. Дефолтный стиль — прежний (`#ffe6a3`, обводка `#39263a`, glow 5). На площади явно задать `highlight` для снеговика (`hint`-стрелка, пока нет `FAIR_SNOWMAN_NOSE`) и двери-выходов оставить умолчания.
- [ ] **Step 4: Run** `npm test`, `npx vue-tsc --noEmit`; вручную через Playwright MCP открыть площадь и проверить наведение/подсказку (скриншот снеговика). Если Playwright MCP недоступен — сообщить и спросить, можно ли использовать библиотеку напрямую (CLAUDE.md §7).
- [ ] **Step 5: Commit** `feat: явная подсветка объектов сцены`.

---

### Task 6: Сохранение правок в TS-файл (`applyEdits`)

**Files:**
- Create: `tools/editor/applyEdits.ts`
- Test: `tests/tools/applyEdits.test.ts`

**Interfaces:**
- Produces: `type Edit = { path: (string|number)[]; value: number | string | number[] | [number,number][] }`; `applyEdits(source: string, edits: Edit[]): string` — выбрасывает `EditError` (`class EditError extends Error { code: 'NOT_LITERAL'|'NOT_FOUND'|'SYNTAX' }`). `resolveScreenFile(rel: string, root: string): string` — отклоняет всё вне `src/scenes/` (`EditError code 'FORBIDDEN_PATH'`).
- Перед кодом свериться с context7 по TypeScript compiler API (`createSourceFile`, `forEachChild`, `getStart`, `getEnd`, `ScriptKind.TS`).

- [ ] **Step 1: Failing tests** на фикстуре-файле с комментариями, CRLF и висячими запятыми:
  - правка `['objects','snowman','at']` на `[724,866]` меняет только текст массива; `expect(result.replace(newText, oldText)).toBe(source)`.
  - путь через состояние `['objects','snowman','states',0,'at']`.
  - отсутствующее поле (`scale`) добавляется в конец литерала объекта, комментарии не теряются.
  - значение-выражение (`at: [BASE_X + 1, 2]`) → `EditError NOT_LITERAL` с понятным текстом; файл не изменён.
  - неверный путь (`'objects','ghost','at'`) → `NOT_FOUND`.
  - результат не парсится (подсунули `value` ломающий синтаксис) → `SYNTAX`, исходник не меняется.
  - числа форматируются целыми, `scale` — до двух знаков.
  - `resolveScreenFile('../package.json')` и `'src/game/x.ts'` → `FORBIDDEN_PATH`.
  - Несколько правок одним вызовом применяются с конца файла к началу (смещения не плывут).
- [ ] **Step 2: Run** `npx vitest run tests/tools/applyEdits.test.ts` — FAIL.
- [ ] **Step 3: Implement.** Путь ищется внутри первого аргумента вызова `defineScreen({...})`: свойства по именам, элементы массивов по индексам. Заменяется текст узла-литерала `[getStart, end)`; для добавления поля — вставка перед закрывающей `}` объекта с отступом соседнего поля. После правок — повторный разбор, диагностика `parseDiagnostics` пустая.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat: безопасное сохранение числовых правок в TS-файл экрана`.

---

### Task 7: Vite-плагин и редактор `?edit=1`

**Files:**
- Create: `tools/editor/vitePlugin.ts`, `src/editor/EditorLayer.ts` (Phaser-слой: рамки, перетаскивание, подписи), `src/editor/Inspector.vue`, `src/editor/index.ts`
- Modify: `vite.config.ts` (плагин только при `command === 'serve'`), `src/game/scenes/LevelScene.ts` (точка расширения: режим редактора отключает скрипты, переходы и ходьбу), `src/App.vue` или `src/main.ts` (динамический `import('./editor')` под `import.meta.env.DEV && location.search.includes('edit=1')`)
- Test: `tests/tools/editorPlugin.test.ts`; ручная проверка (Playwright MCP)

**Interfaces:**
- Consumes: `applyEdits`, `resolveScreenFile` (Task 6), `ScreenDef.file` (правило путей).
- Produces: `POST /__editor/save` с `{ file: string; edits: Edit[] }` → `200 { ok: true }` или `422 { ok:false, code, message }`; `ScreenDef` хранится в реестре `getScreenDef(district, id)` (заполняется `defineScreen`).

- [ ] **Step 1: Failing test** `editorPlugin.test.ts`: обработчик запроса (вынести как `handleSave(body, root): { status, json }`, плагин лишь вешает его на middleware) — запись правки в temp-копию файла, `422` для не-литерала и для пути вне `src/scenes/`, файл при ошибке не изменён.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** плагин и редактор по §7 спеки в пределах пилота: перетаскивание `at`, углов/вершин `click`, `approach`, `blocker`, вершин `walkable`, точек `points`/`arrivals`; колесо над объектом — `scale`; инспектор — числа `at`/`scale`/`flip`, подпись «пишу в: состояние … / в базу» и кнопка «Сохранить» / «Отменить» (откат к последнему сохранённому); переключатель флагов предпросмотра. Правка поля, которое задаёт активное состояние, пишется в `states[i]`. Сохранение → `fetch('/__editor/save')`; Vite перезагружает страницу, `?edit=1` сохраняется. В продакшен-сборку редактор не попадает (`import.meta.env.DEV` — статически известная ветка; проверить `npm run build` и поиск `__editor` в `dist/`).
- [ ] **Step 4: Run** `npm test`, `npx vue-tsc --noEmit`, `npm run build` (в `dist/` нет `__editor`). Вручную: `npm run dev`, `?edit=1`, перетащить Снеговика, «Сохранить», убедиться, что `git diff src/scenes/square/square.ts` — только числа `at`.
- [ ] **Step 5: Commit** `feat: редактор объектов сцены ?edit=1 (dev)`.

---

### Task 8: Смысловые проверки экранов и документация

**Files:**
- Create: `tests/scene/screenChecks.ts` (функция `checkScreen(def)`), `tests/scene/screens.test.ts`
- Modify: `docs/AUDIT_SIMPLIFICATION.md` (отметить §2.2/§3.1 как начатые), `docs/DECISIONS.md` (запись: формат экрана принят, расширения спеки из этого плана), `docs/superpowers/specs/2026-12-09-scene-objects-editor-design.md` (статус → APPROVED для А-1; расширения)

**Interfaces:**
- Produces: `checkScreen(def: ScreenDef)` — для каждого экрана нового формата: точка подхода внутри `walkable`; центр клика попадает в свой объект; из `spawn` достижимы все подходы (`NavGrid`); спрайты катсцен находятся по имени.

- [ ] **Step 1: Failing test:** `screens.test.ts` прогоняет `checkScreen` по `square`; негативные фикстуры (подход вне `walkable`, перекрытый клик) падают с именем объекта.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** `checkScreen`; в `station.test.ts` и `tests/tools/staging.test.ts` ничего не менять (их замена — в планах по районам).
- [ ] **Step 4: Run** `npm test` — PASS; `npx vue-tsc --noEmit`.
- [ ] **Step 5: Commit** `test: смысловые проверки экранов нового формата` и `docs: статус проекта А, расширения спеки`; затем `git push -u origin v0.0.2` (перед этим `git fetch` и merge при необходимости).

---

## Self-Review

- Покрытие спеки: §5 формат (T1–T2, T4), §5.4 API g (T2), §6 подсветка (T5), §7 редактор (T6–T7), §8.1–8.2 сосуществование и пилот (T3–T4), §9 тесты (T3, T6–T8). Не входит (планы А-2…): §8.3–8.5 — остальные районы и удаление старого формата; `defineDistrict` (районы переводятся там); `hover`-контуры по `Polygon` (форма разрешена типом, но используется в планах районов).
- Известные риски: `highlight.when`-функции не сохраняются в сохранение игры (по спеке); `LevelScene.drawOutlines` остаётся двухрежимным до конца миграции.
