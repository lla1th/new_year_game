# v2: механики, предметы, башня, клетка за шпица, мизансцены — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** живой город (жители заняты делом, часть экранов — панорамы), обоснованные предметы, Блокнот из башни,
второй этаж башни с P-GEARS, клетка с управлением шпицем, усложнённые головоломки.

**Architecture:** движок остаётся тем же (Phaser-сцена `LevelScene` + декларативные `LevelScript` + чистые модули логики
головоломок в `src/puzzles/logic/` с юнит-тестами). Куклы удаляются; все персонажи — кадровые анимации по соглашению
`<anim>_idle_loop` / `<anim>_talk_loop` (оно уже есть в `LevelScene`). Эпизод за шпица — не оверлей, а режим сцены,
который вызывается тем же `openPuzzle('P-CAGE')`, поэтому скрипты уровней и тест-харнесс не меняют форму.

**Tech Stack:** TypeScript 5.9, Vue 3, Phaser 4.2, Vite 8, Vitest 5, Playwright 1.63.

**Spec:** `docs/superpowers/specs/2026-11-30-v2-mechanics-staging-design.md`

## Global Constraints

- Ветка `v0.0.2`; коммиты на русском, Conventional Commits; трейлеры сессии — как в CLAUDE.md/системе.
- Перед кодом с API Phaser (камера `startFollow`/`setDeadzone`/`setBounds`, звук `pan`, анимации) — свериться с
  документацией через context7 (CLAUDE.md §3–4). Если context7 недоступен — сообщить и спросить.
- Нет таймеров, штрафов, тупиков; у каждой головоломки 3 ступени подсказки и бесплатный сброс (спека §0, §6).
- Высота сцены всегда 1080; ширина — из карты (1920 / 2880 / 3840) (спека §7.2).
- Кнопки интерфейса ≥ 88×88 px, текст ≥ 28 px в координатах 1920×1080 (`GAMEPLAY.md` §16).
- Тексты — в `public/data/texts/ru.json`, сцены диалогов — `public/data/dialogs.json`; черновые реплики помечать
  ` [ЧЕРНОВИК]`, как остальные.
- Карты собираются из `tools/maps/*.ts` командой `npm run maps:build`; JSON в `public/assets/maps/` руками не правим.
- Нет картинки → заглушка (`ensureTexture`), игра не падает. Графику рисует автор позже.
- Итоговая проверка каждой задачи: `npm test` и `npx vue-tsc --noEmit` зелёные.

## Review Focus

1. **Сохранение из старой версии** (флаги `CHAPEL_BRIEFED` без `NOTEBOOK_GOT`, `ITEM_WHEEL` в инвентаре) — игра
   должна мигрировать, а не застрять: кнопка Блокнота видна, руль превращается в ключ от саней. Тест — задача 6.
2. **Выход из игры посреди эпизода за шпица** — после загрузки Ксюша снова в клетке, коробки на старте, управление
   у шпица; Ксюшей нельзя уйти из Часовни. Тест — задача 15.
3. **Панорама + клик у края экрана / зум на головоломку** — координаты клика переводятся с учётом прокрутки, зум к
   хотспоту за пределами первого экрана не уводит камеру в пустоту. Тест — задача 3.
4. **P-GEARS: перекрывающиеся шестерёнки и «заклинивание» (нечётный цикл)** — расстановка не ломает состояние,
   показывается «заело», сброс всегда спасает. Тест — задача 8.
5. **Лес без звука (телефон на беззвучном)** — направление читается по осыпающемуся снегу и подписи. Тест — задача 12.

---

## Часть A. Движок: кадровые персонажи и панорамы

### Task 1: Убрать кукол

**Files:**
- Delete: `src/game/puppet/` (все файлы), `public/data/rigs.json`, `tests/puppet/`
- Modify: `src/game/scenes/LevelScene.ts` (поля `puppet`, `followers`, `speakingPuppet`, `attachPuppet`, ветки
  `PuppetView`), `src/game/debug.ts` (`forcePuppet`), `src/game/data/loadData.ts` и `gameData.ts` (загрузка `rigs`),
  `src/game/map/parseTiledMap.ts` + `tools/mapSpec.ts` (свойство `rig`), `tools/maps/*.ts` (убрать `rig:`),
  `tests/data/dataFiles.test.ts`, `tests/data/loadData.test.ts` (если проверяют rigs)

**Interfaces:**
- Produces: `SpriteDef` без поля `rig`. Персонаж без кадровой анимации показывается картинкой `texture` (или заглушкой).

- [ ] **Step 1:** Удалить модули и все ссылки; `npx vue-tsc --noEmit` укажет оставшиеся.
- [ ] **Step 2:** Добавить в `tests/map/parseTiledMap.test.ts` тест `«rig» в карте игнорируется` — карта со
  свойством `rig` парсится, в `SpriteDef` нет ключа `rig`.
- [ ] **Step 3:** `npm run maps:build`, `npm test`, `npx vue-tsc --noEmit` — зелёные; `git grep -n "Puppet\|rigs" src tests tools` — пусто.
- [ ] **Step 4:** Commit `refactor: убрать кукол — все персонажи кадровыми анимациями`

### Task 2: Мизансцена жителя в карте

**Files:**
- Modify: `src/game/map/parseTiledMap.ts`, `tools/mapSpec.ts`, `src/game/scenes/LevelScene.ts`
  (`buildScene` ~740, `presentLine` ~1150, заморозка ~520)
- Create: `src/game/systems/npcAnim.ts`
- Test: `tests/systems/npcAnim.test.ts`, `tests/map/parseTiledMap.test.ts`

**Interfaces:**
- Produces: `SpriteDef` получает необязательные поля
  `anim?: string` (префикс анимаций, по умолчанию `name`), `speaker?: SpeakerId` (чьи реплики озвучивает спрайт,
  по умолчанию `name`), `canTurn?: boolean`, `route?: string[]` (имена точек слоя `points`), `ambient?: string`
  (префикс ключей реплик мимоходом). `MapSpec.sprites` — те же поля.
- Produces: `npcAnim.ts`:
  `npcAnimKey(def: SpriteDef, state: 'idle' | 'talk' | 'walk' | 'frozen'): string` →
  `${def.anim ?? def.name}_idle_loop` / `_talk_loop` / `_walk_loop` / `_frozen`;
  `spritesForSpeaker(defs: SpriteDef[], speaker: SpeakerId, visible: (name: string) => boolean): SpriteDef[]`.

- [ ] **Step 1: Тесты** — `npcAnimKey({name:'nika_bar', anim:'nika_pour'}, 'talk') === 'nika_pour_talk_loop'`;
  без `anim` — по имени; `spritesForSpeaker` находит `nika_bar` для `'nika'` по `speaker` и пропускает невидимые;
  парсер читает `anim/speaker/canTurn/route/ambient`, `route` хранится в Tiled строкой `"a,b,c"`, неизвестная точка
  в `route` → ошибка `Tiled map: route point "x" ...`.
- [ ] **Step 2:** Убедиться, что тесты падают.
- [ ] **Step 3:** Реализовать; в `LevelScene` заменить `${s.name}_idle_loop`/`_talk_loop` на `npcAnimKey`,
  говорящего искать через `spritesForSpeaker` (заменяет частный случай `snowman_cork`). Замёрзший: если есть
  текстура `npcAnimKey(def,'frozen')` — показать её кадром, иначе первый кадр idle (как сейчас) + `FROST_TINT`.
  `canTurn`: на время реплики спрайт зеркалится лицом к Ксюше (по `x`), после — обратно.
- [ ] **Step 4:** Тесты зелёные. Commit `feat: занятие жителя в карте — anim, speaker, frozen-кадр, поворот`

### Task 3: Панорамы с прокруткой камеры

**Files:**
- Modify: `tools/mapSpec.ts` (`width?: 1920 | 2880 | 3840`, в JSON `width` в тайлах = px/8), `parseTiledMap.ts`
  (`LevelMap.widthPx`), `LevelScene.ts` (строки ~436, 445, 565, 729–737, 777, 1235, 1258 — все `GAME_WIDTH` для
  мира заменить на `this.map.widthPx`), `src/game/nav/NavGrid.ts` (если ширина зашита)
- Create: `src/game/systems/camera.ts`
- Test: `tests/systems/camera.test.ts`, `tests/map/parseTiledMap.test.ts`

**Interfaces:**
- Produces: `LevelMap.widthPx: number` (по умолчанию 1920).
- Produces: `camera.ts`: `followScrollX(targetX: number, scrollX: number, mapW: number, viewW = 1920, deadZone = 480): number`
  — новая прокрутка: цель держится в центральной зоне шириной `deadZone`, результат в `[0, mapW - viewW]`;
  `zoomScrollX(hotspotCenterX: number, mapW: number, viewW = 1920): number` — центр на хотспоте с тем же ограничением.

- [ ] **Step 1: Тесты** — `followScrollX(960, 0, 1920) === 0`; `followScrollX(3800, 0, 3840) === 1920`;
  `followScrollX(1500, 0, 2880) === 1500 - 960 - 240` (вышла за правый край мёртвой зоны); цель внутри зоны не
  двигает камеру; `zoomScrollX(3700, 3840) === 1920`; парсер: нет `width` → 1920, `width: 360` тайлов → 2880.
- [ ] **Step 2:** Тесты падают.
- [ ] **Step 3:** Реализовать функции; в `LevelScene` камера `setBounds(0,0,widthPx,1080)` и каждый кадр
  `scrollX = followScrollX(...)` (своя функция, а не `startFollow`, — чтобы тестировалось; поведение сверить с
  context7 по Phaser 4 Camera). Фон и передний план — `setDisplaySize(widthPx, 1080)`. Клики — через
  `pointer.worldX/worldY`. Подписи, маркеры интерфейса — `setScrollFactor(0)`. Зум к головоломке — через `zoomScrollX`.
- [ ] **Step 4:** Временно поставить `width: 2880` в `tools/maps/train_dining.ts`, собрать, запустить
  `npm run dev` и проверить Playwright-скриптом: клик по `ledenchik` справа уводит камеру, клик по полу у края
  работает, P-ASK открывается и закрывается без скачка камеры. Тест в `camera.test.ts`: `zoomScrollX` для хотспота
  у правого края панорамы не выходит за `mapW - viewW` (Review Focus 3). Вернуть ширину не нужно — задача 17 всё равно её ставит.
- [ ] **Step 5:** Тесты зелёные. Commit `feat: панорамы — ширина сцены из карты, камера следует за Ксюшей`

### Task 4: Реплики мимоходом, имя при наведении, реакции на предметы

**Files:**
- Create: `src/game/systems/ambient.ts`
- Modify: `src/game/script/selectSteps.ts`, `src/game/scenes/LevelScene.ts`
- Test: `tests/systems/ambient.test.ts`, `tests/script/selectSteps.test.ts`

**Interfaces:**
- Produces: `ambient.ts`:
  `pickAmbient(npcs: { name: string; x: number; y: number; ambient?: string }[], ksyusha: Vec2, said: Set<string>, keysOf: (prefix: string) => string[], radius = 300): { name: string; key: string } | null`
  — ближайший в радиусе житель, ещё не говоривший в этот визит; ключ — случайный из `keysOf(prefix)`.
- Produces: `itemSteps(s, itemId, pickWrongKey, react?: { speaker: SpeakerId; has: (key: string) => boolean })` —
  без `onItem[itemId]`: если `react` задан и есть ключ `react.<speaker>.<ITEM_ID>`, шаг `say speaker` с ним;
  иначе прежний `common.wrongItem.*`.
- Produces: ключ имени хотспота `<lvl>.<hotspot>.name` (lvl — `levelId.toLowerCase()`).

- [ ] **Step 1: Тесты** — `pickAmbient` выбирает ближайшего в радиусе, пропускает `said`, вне радиуса → `null`,
  житель без `ambient` не говорит; `itemSteps` с `react` и ключом `react.pryanya.ITEM_COCOA` → `say pryanya`, без
  ключа → `common.wrongItem`.
- [ ] **Step 2:** Тесты падают.
- [ ] **Step 3:** Реализовать. В `LevelScene`: раз в 250 мс вызывать `pickAmbient`; реплика — облачко над жителем на
  2,5 с, не блокирует ввод, не во время диалога/головоломки; `said` сбрасывается при входе на экран. Подпись имени
  у курсора при наведении (desktop) и при долгом тапе вместе с осмотром — если ключ `.name` есть. Подсветка любого
  активного хотспота под перетаскиваемым предметом. Шпиц на событие `clue:new` играет `spitz_sniff` (если есть) и
  облачко «!» на 1 с (спека §8 п. 5). `speaker` хотспота для `react` = спрайт с тем же `name`
  (через `spritesForSpeaker`-обратный поиск по `name`), неживые объекты — без `react`.
- [ ] **Step 4:** Тесты зелёные. Commit `feat: реплики мимоходом, имена объектов, личные реакции на предметы`

### Task 5: Ходячие жители (Кондитер, Самоварова)

**Files:**
- Create: `src/game/systems/route.ts`
- Modify: `src/game/scenes/LevelScene.ts`
- Test: `tests/systems/route.test.ts`

**Interfaces:**
- Produces: `routeStep(pos: Vec2, points: Vec2[], index: number, speedPx: number, dtMs: number, pauseMs: number, pausedFor: number): { pos: Vec2; index: number; pausedFor: number; moving: boolean; dx: number }`
  — идёт к `points[index]`, по приходу стоит `pauseMs`, затем к следующей (по кругу).

- [ ] **Step 1: Тесты** — за `dt` смещение не больше `speed*dt`; по прибытии `moving=false`, пауза копится, после
  паузы индекс +1 по модулю; `dx` знак направления для зеркала.
- [ ] **Step 2:** Тесты падают. **Step 3:** Реализовать; в сцене: скорость 120 px/с, пауза 2500 мс, анимация
  `walk`/`idle` через `npcAnimKey`, глубина = y. Во время реплики этого жителя и при клике по нему — стоит на месте;
  точка подхода хотспота берётся от текущей позиции спрайта (хотспот движется вместе со спрайтом: смещение формы =
  смещение спрайта от исходной точки).
- [ ] **Step 4:** Тесты зелёные. Commit `feat: ходячие жители по маршруту`

---

## Часть B. Сюжет, предметы, головоломки

### Task 6: Аудит предметов — данные и цепочки

**Files:**
- Modify: `src/game/data/types.ts` (убрать `ITEM_WHEEL`; флаги — ниже), `public/data/items.json`,
  `src/game/levels/SQUARE.ts`, `FAIR.ts`, `FACTORY.ts`, `src/state/GameStateModel.ts` / `SaveService.ts` (миграция),
  `public/data/texts/ru.json`, `public/data/dialogs.json`
- Test: `tests/levels/square.test.ts`, `fair.test.ts`, `factory.test.ts`, `tests/state/save.test.ts`

**Interfaces:**
- Produces: флаги `FAIR_DRIFT_BULB` (лампочка из сугроба взята). `FAIR_SPARE_BULB_TAKEN` удалить.

Правила (спека §2.1):
- Снеговик (`ITEM_CORK`): реплика-причина про лопату `square.snowman.gift` — новый текст (И4).
- Сани (`to_factory` + `ITEM_SLEIGH_KEY`): ключ **не** удаляется, `ITEM_WHEEL` не выдаётся; реплика
  `square.sleigh.moved` — Ксюша оставляет ключ себе.
- Ника (`fair_nika_thaw`): строка «Бери сани, катайтесь кто хочет — развозка всё равно встала».
- Сарай (`shed` + `ITEM_SHOVEL`): удалить лопату, `FAIR_SHED_DUG`, выдать `ITEM_BULB`, `FAIR_DRIFT_BULB`, реплика
  `fair.shed.dug` про лампочку в снегу; спрайт `shovel_in_drift` (`showIf: FAIR_SHED_DUG`).
- Сундук (`chest`): только `CLUE_COSTUME_TAG`, без лампочки.
- Рубильник (`lever`): `onUse`/`onInspect` → `fair.lever.plain` («Рубильник как рубильник»);
  `onItem.ITEM_LOUPE` → `CLUE_FUR` + `fair.lever.fur`. Подсказка `hint.FAIR_LIT.*` упоминает лупу.
- Пряня (`ITEM_SLEIGH_KEY`): «Мне не от тебя надо — мне надо, чтобы ОН заметил» (`factory.pryanya.key`).
- Кондитер после `FACTORY_PRYANYA_HEARD` + `ITEM_SLEIGH_KEY`: удалить ключ, `factory_reconcile` (переписать: дарит
  поездку на санях), вентиль и ключ от склада. `ITEM_WHEEL` в скриптах больше не встречается.
- Миграция сохранения: `ITEM_WHEEL` в инвентаре → `ITEM_SLEIGH_KEY` (если его нет); неизвестные предметы отбрасываются.

- [ ] **Step 1: Тесты** — (square) ключ саней после `to_factory` остаётся, `SLEIGH_MOVED`; (fair) лопата у сарая
  даёт лампочку и `FAIR_DRIFT_BULB`, сундук лампочку не даёт, клик по рубильнику не даёт `CLUE_FUR`, лупа — даёт;
  три лампочки собираются из снеговика, Блеска и сугроба; (factory) Пряня ключ не берёт, Кондитер берёт → вентиль и
  ключ склада, ключа саней больше нет; (save) старое сохранение с `ITEM_WHEEL` грузится с `ITEM_SLEIGH_KEY`.
  Существующие тесты с `ITEM_WHEEL` переписать под ключ.
- [ ] **Step 2:** Тесты падают. **Step 3:** Реализовать данные и тексты. **Step 4:** `npm test` зелёный,
  `git grep ITEM_WHEEL` — только миграция.
- [ ] **Step 5:** Commit `feat: предметы обоснованы — лампочка в сугробе, ключ саней в подарок Пряне, шерсть в лупу`

### Task 7: Второй этаж башни и появление Блокнота

**Files:**
- Create: `tools/maps/tower_mechanism.ts` (1920; хотспоты `mechanism`, `cabinet`, `gap`, `to_chapel`; точки
  `spawn`, `spitz_spawn`), `src/ui/NotebookArrive.vue` (или анимация в `Hud.vue`)
- Modify: `tools/maps/chapel.ts` (хотспот `stairs`), `src/game/levels/CHAPEL.ts` (экран `tower`),
  `src/game/data/types.ts` (флаги `NOTEBOOK_GOT`, `NOTEBOOK_TUTORIAL_SEEN`, `TOWER_GAP_SEEN`; `PuzzleId` `'P-GEARS'`),
  `src/game/levels/goals.ts` (`CHAPEL_BRIEFED` → `NOTEBOOK_GOT` в ORDER), `src/ui/Hud.vue` (`notebookVisible` по
  `NOTEBOOK_GOT`; индикатор деталей тоже), `src/ui/Notebook.vue` (подписи-обучение до `NOTEBOOK_TUTORIAL_SEEN`),
  `src/events.ts` (`'notebook:arrive'`), `src/game/script/types.ts` + `ScriptRunner.ts` (шаг `{ event: 'notebook:arrive' }`
  или отдельный `{ notebookArrive: true }`), сохранение (миграция: `CHAPEL_BRIEFED` без `NOTEBOOK_GOT` и с
  `SQUARE_REACHED` → поставить `NOTEBOOK_GOT` и выдать `ITEM_LOUPE`, если нет), тексты и `dialogs.json`
- Test: `tests/levels/prologue.test.ts` (или новый `tests/levels/chapel.test.ts`), `tests/state/save.test.ts`

Сценарий (спека §3, §4.1):
- `snail` до `CHAPEL_BRIEFED`: `chapel_brief` (без лупы и улики) → `CHAPEL_BRIEFED` → реплика «Хранитель, покажи ей,
  чего не хватает. Наверху».
- `stairs` (когда `CHAPEL_BRIEFED`) → `goto CHAPEL/tower`; иначе «Сначала к Улитке».
- `tower.cabinet` до `NOTEBOOK_GOT`: `openPuzzle P-GEARS` → onSolved: `tower_cabinet` (диалог про журнал) →
  `{ notebookArrive: true }` → `giveItem ITEM_LOUPE` → `giveClue CLUE_CAT_HAT` → `setFlag NOTEBOOK_GOT` → checkpoint.
- `tower.mechanism` осмотр: три пустых места; `tower.gap` с `ITEM_LOUPE` → `TOWER_GAP_SEEN` + реплика про волосок
  (не улика).
- `chapel.door` открыт по `NOTEBOOK_GOT` (было `CHAPEL_BRIEFED`).

- [ ] **Step 1: Тесты** — после брифинга нет лупы и Блокнота; дверь закрыта до `NOTEBOOK_GOT`; лестница ведёт в
  `tower`; шкафчик открывает P-GEARS, после решения — лупа, `CLUE_CAT_HAT`, `NOTEBOOK_GOT`, лог содержит
  `notebook:arrive`; нерешённый P-GEARS ничего не выдаёт; миграция старого сохранения. `checkLevelData(CHAPEL)` зелёный.
- [ ] **Step 2:** Тесты падают. **Step 3:** Реализовать (скрипты, карта, HUD, обучение в Блокноте: первое открытие
  подсвечивает вкладки «Цели» и «Улики» подписью `ui.notebook.tutorial.*`, ставит `NOTEBOOK_TUTORIAL_SEEN`).
- [ ] **Step 4:** `npm run maps:build`, тесты зелёные. Commit `feat: второй этаж башни, журнал хранителя — Блокнот и лупа`

### Task 8: P-GEARS — логика

**Files:**
- Create: `src/puzzles/logic/gears.ts`
- Test: `tests/puzzles/gears.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type GearSize = 1 | 2 | 3;                       // радиус в условных единицах
  export interface Peg { id: string; x: number; y: number }
  export interface GearsLevel {
    pegs: Peg[]; driver: { peg: string; size: GearSize }; lock: { peg: string; size: GearSize };
    blocked: string[];               // гнездо украденной шестерни — ставить нельзя
    spares: GearSize[];              // [1, 1, 2, 3]
    unlockDir: 1 | -1;               // 1 = по часовой
  }
  export type Placement = Readonly<Record<string, GearSize>>;   // pegId → размер
  export type Spin = { kind: 'ok'; dir: Map<string, 1 | -1> } | { kind: 'jam' };
  export function canPlace(level: GearsLevel, p: Placement, peg: string, size: GearSize): boolean; // свободно, не blocked, есть такая запасная, не перекрывает соседей
  export function spin(level: GearsLevel, p: Placement): Spin;      // обход от ведущей (dir=1); противоречие → jam
  export function lockState(level: GearsLevel, p: Placement): 'still' | 'wrong' | 'open' | 'jam';
  export function solutions(level: GearsLevel): Placement[];        // перебор
  export const GEARS_LEVEL: GearsLevel;
  ```
  Зацепление: `|dist(a,b) − (ra+rb)| < 0.05`; перекрытие: `dist < ra+rb − 0.05`.

- [ ] **Step 1: Тесты** — зацепление и перекрытие на ручных примерах; соседние крутятся в разные стороны;
  треугольник из трёх зацепленных → `jam`; `canPlace` отказывает на `blocked`, занятом, перекрывающем и при
  исчерпанных запасных. **Свойства `GEARS_LEVEL`:** `solutions` даёт 1 или 2 расстановки; существует расстановка
  с `lockState === 'wrong'`, использующая меньше шестерёнок, чем любое решение; ни одно решение не использует все 4
  запасные; на пустой расстановке — `still`.
- [ ] **Step 2:** Тесты падают.
- [ ] **Step 3:** Реализовать функции; раскладку `GEARS_LEVEL` (5–6 штырьков в сетке примерно 12×6 единиц) подобрать
  перебором под свойства выше и записать в файл константой с комментарием «подобрано перебором».
- [ ] **Step 4:** Тесты зелёные. Commit `feat: P-GEARS — логика привода шкафчика`

### Task 9: P-GEARS — экран

**Files:**
- Create: `src/puzzles/screens/GearsScreen.ts`
- Modify: `src/puzzles/screens/index.ts` (`registerScreen('P-GEARS', …)`), тексты `chapel.gears.*`,
  подсказки `hint.NOTEBOOK_GOT.1..3` (тексты из спеки §4.2)

**Interfaces:**
- Consumes: `gears.ts` (задача 8), `OverlayScreen` (`create(container)`, `this.services.say/sfx/progress`, `this.solve()`).

- [ ] **Step 1:** Экран: фон `close_gears` (заглушка, если нет), штырьки, лоток запасных; перетаскивание мышью и
  пальцем (`src/ui/input/press.ts`), отказ `canPlace` → шестерёнка возвращается в лоток; клик по стоящей — снять.
  Кнопка «Крутить»: вращение по `spin` (твин углов 1,2 с, знак из `dir`), затем по `lockState`:
  `wrong` → щелчок + `chapel.gears.wrong_way` (шпиц), `jam` → «заело» + дрожание, `open` → звук, `solve()`.
  Кнопка «Сброс». Состояние расстановки живёт в экране до закрытия, при повторном открытии — из `uiState`-кэша
  по id головоломки.
- [ ] **Step 2:** e2e-кусок в `tests/e2e/prologue-play.spec.ts`: через `?debug` выставить флаги брифинга, открыть
  шкафчик, разложить решение из `solutions(GEARS_LEVEL)[0]` перетаскиванием, нажать «Крутить» → появляется кнопка 📓.
- [ ] **Step 3:** `npm run e2e -- prologue-play` зелёный. Commit `feat: P-GEARS — экран привода`

### Task 10: P-GEN 6×6 «заполнить всё»

**Files:**
- Modify: `src/puzzles/logic/wires.ts`, `src/puzzles/screens/WiresScreen.ts`, тексты `fair.gen.*`, `hint.FAIR_LIT.*`
- Test: `tests/puzzles/wires.test.ts`

**Interfaces:**
- Produces: `WiresLevel` + `blocked: Cell[]` + `fillAll: boolean`; `isSolved(state)` при `fillAll` требует покрытия
  всех не-`blocked` клеток; `countSolutions(level: WiresLevel, limit = 2): number`; `WIRES_LEVEL` — 6×6.

- [ ] **Step 1: Тесты** — путь через `blocked` отвергается; все три провода проведены, но клетка пуста →
  не решено; `countSolutions(WIRES_LEVEL) === 1`; ни один провод в решении не является кратчайшим путём между
  своими концами (прямые пути не работают).
- [ ] **Step 2:** Тесты падают. **Step 3:** Реализовать; раскладку подобрать перебором. Экран: клепка на
  `blocked`, подсветка пустых клеток после «Проверить», лампочки красная/золотая/голубая (цвета `red/yellow/blue`).
- [ ] **Step 4:** Тесты и `npm run e2e -- fair-factory-play` зелёные (обновить шаги решения в e2e).
  Commit `feat: P-GEN 6×6 — провода должны заполнить всю панель`

### Task 11: P-DEDUCE — фразы с пропусками

**Files:**
- Modify: `src/puzzles/logic/deduce.ts`, `src/puzzles/screens/DeduceScreen.ts`, тексты `deduce.*`
- Test: `tests/puzzles/deduce.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface DeducePhrase { id: 'who' | 'where' | 'hide'; options: readonly string[]; answer: number; proofs: number; accepts: readonly ClueId[] }
  export function checkPhrase(p: DeducePhrase, choice: number, picked: readonly ClueId[]): 'ok' | 'word' | 'proof';
  export const PHRASES: readonly DeducePhrase[];
  export const canDeduce: (has: (c: ClueId) => boolean) => boolean;
  ```
  Значения: `who` — варианты `deduce.who.child/cat/peacock`, ответ «кошка», `proofs: 2`, `accepts: CAT_HAT, FUR, PAWS`;
  `where` — `station/forest/home`, ответ «лес», `proofs: 2`, `accepts: SVETA, TWO_SPIRITS`;
  `hide` — `warm/no_doors/crowd`, ответ «нет дверей», `proofs: 1`, `accepts: CAGE`
  (*отступление от спеки «2 улики»: у этой фразы только одна главная улика — У6; спеку поправить в задаче 19*).
  Выбор улик — из всех найденных карточек, включая карточки экспресса (отвлекающие).

- [ ] **Step 1: Тесты** — неверное слово → `'word'`; верное слово, но карточка экспресса или не столько улик →
  `'proof'`; верно → `'ok'`; `canDeduce` требует наличия всех нужных для `accepts` минимумов.
- [ ] **Step 2:** Тесты падают. **Step 3:** Реализовать логику и экран (фраза → три кнопки-слова → гнёзда под
  улики → «Готово»; ошибка — сомнение Ксюши, без штрафа; после двух ошибок на фразе — 1-я ступень подсказки сама).
- [ ] **Step 4:** Тесты зелёные, `tests/levels/endgame.test.ts` зелёный. Commit `feat: озарение — фразы с пропусками и доказательствами`

### Task 12: Лес — идти на мяуканье (P-ECHO)

**Files:**
- Modify: `src/game/levels/FOREST.ts`, `tools/maps/forest_path.ts` (хотспоты `call`, `path_left`, `path_ahead`,
  `path_right`, `to_square`; спрайты `snow_left`/`snow_ahead`/`snow_right`), `src/game/data/types.ts`
  (флаги `FOREST_CALL_1`/`_2` переименовать в `FOREST_FORK_1`/`_2`, добавить `FOREST_HEARD`),
  `src/game/script/types.ts` + `ScriptRunner.ts` + `LevelScene` (шаг `sfx` получает `pan?: -1 | 0 | 1`),
  тексты `forest.echo.*`
- Test: `tests/levels/endgame.test.ts`

Правила: верная дорога на развилках 1–3 — `right`, `left`, `ahead`. `call` → `sfx sfx_meow` с `pan` стороны +
`anim snow_<side>` (снег осыпается с ветки) + подпись `forest.echo.<fork>` («Мяу… справа?») + `FOREST_HEARD`.
Дорога до зова → «Куда идти? Сначала позову» ; верная после зова → затемнение (`goto FOREST/path`), следующая
развилка, `FOREST_HEARD` снимается (нужен шаг `clearFlag` — добавить в `Step`); неверная → «Мы тут уже были, вот
наши следы», без сброса развилки. После 3-й — `THIRD_CALL` как сейчас (М4, `CAVE_FOUND`).

- [ ] **Step 1: Тесты** — без зова дороги не ведут; зов на развилке 1 логирует `sfx:sfx_meow` и `anim:snow_right`;
  неверная дорога не продвигает; три верные → `CAVE_FOUND` и `note:NOTE_M4`; снег и подпись есть всегда (решаемо без звука).
- [ ] **Step 2:** Тесты падают. **Step 3:** Реализовать (`clearFlag`, `pan` в `AudioManager.play` — проверить
  поддержку `pan` в Phaser 4 через context7; при отсутствии — без панорамы, подпись и снег остаются).
- [ ] **Step 4:** Тесты зелёные. Commit `feat: лес — идти на мяуканье по трём развилкам`

### Task 13: Финал в механизме башни

**Files:**
- Modify: `src/game/levels/finale.ts` (`FINALE` → `FINALE_CLOCK` (башня) + `FINALE_SQUARE` (площадь)),
  `CHAPEL.ts` (`tower.onEnter`), `SQUARE.ts` (`onEnter`), `CAVE.ts` (`HUG` → `goto CHAPEL/tower`),
  `types.ts` (флаг `MIDNIGHT_SQUARE`), `dialogs.json` (`finale_clock` — шпиц и Василиса крутят ключ в башне)
- Test: `tests/levels/endgame.test.ts`

Правила: `tower.onEnter`: `CAVE_DONE` и не `MIDNIGHT` → `FINALE_CLOCK` (диалог, снять детали, `sfx_chime`,
`MIDNIGHT`, `goto SQUARE`). `SQUARE.onEnter`: `MIDNIGHT` и не `MIDNIGHT_SQUARE` → `setFlag MIDNIGHT_SQUARE`,
`finale_midnight`, М5, `finale_box`, checkpoint, `COURIER`. Ёлка после полуночи — `COURIER`, как сейчас.

- [ ] **Step 1: Тесты** — после пещеры игрок в башне, детали снимаются, `MIDNIGHT`, площадь показывает М5 и Курьера
  один раз; повторный вход на площадь не повторяет сцену; ёлка открывает Курьера, если окно закрыли.
- [ ] **Step 2–4:** Реализовать, тесты зелёные. Commit `feat: финал — детали в механизм башни, праздник на площади`

---

## Часть C. Шпиц играбельный

### Task 14: Логика клетки — коробки и эпизод

**Files:**
- Create: `src/puzzles/logic/cage.ts`
- Test: `tests/puzzles/cage.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type BoxId = 's' | 'm' | 'l';
  export interface Cell { row: 0 | 1 | 2; col: number }        // 3 ряда × 6 колонок; ряд 1 — у клетки, ряд 2 — проход
  export interface BoxesState { boxes: Record<BoxId, Cell>; spitz: Cell }
  export type Dir = 'left' | 'right' | 'back' | 'front';
  export const BOXES_START: BoxesState;                          // ряд 1: l col1, m col2, s col3; шпиц ряд 2 col 0
  export function canPush(s: BoxesState, box: BoxId, dir: Dir): boolean;   // шпиц может дойти до клетки за коробкой по свободным клеткам, цель в поле и свободна
  export function push(s: BoxesState, box: BoxId, dir: Dir): BoxesState;  // коробка на 1 клетку, шпиц встаёт на её место
  export function staircase(s: BoxesState): 'ok' | 'wrong' | 'none';     // ряд 1, колонки 3,4,5 (5 — у клетки): s,m,l → ok; заняты все три в ином порядке → wrong
  export function minPushes(start: BoxesState): number;                     // BFS до 'ok'
  export function solvePushes(start: BoxesState): { box: BoxId; dir: Dir }[]; // кратчайшее решение (для e2e и подсказки 3)

  export interface CageState { sniffed: boolean; boxes: BoxesState; onTop: boolean; ticTacGone: boolean; stopperOut: boolean; free: boolean }
  export type CageAct = { t: 'sniff' } | { t: 'push'; box: BoxId; dir: Dir } | { t: 'climb' } | { t: 'bark' } | { t: 'pull' } | { t: 'reset' };
  export function cageAct(s: CageState, a: CageAct): { state: CageState; lines: { speaker: 'spitz' | 'ksyusha' | 'tik' | 'tak'; key: string }[] };
  export const CAGE_START: CageState;
  ```
  Правила `cageAct` (спека §5.2): `climb` при `staircase 'wrong'` → падение (`chapel.cage.fall`), `'none'` →
  «Высоко!»; `bark` с пола → `chapel.cage.bark_floor` (Тик), наверху → `ticTacGone`; `pull` до `ticTacGone` →
  «Не дадут!», после → `stopperOut`, затем `free` + реплики Ксюши про щеколду; `reset` → коробки и шпиц на старт,
  `sniffed/ticTacGone` сохраняются, `onTop=false`; `push` до `sniffed` разрешён (не блокируем порядок).

- [ ] **Step 1: Тесты** — `canPush` нет, если шпицу не дойти или цель занята/вне поля; `push` сдвигает и ставит шпица;
  `staircase` ok/wrong/none; **`minPushes(BOXES_START)` в [8, 14]** (стартовую раскладку при необходимости подобрать);
  `solvePushes(BOXES_START)` применённый по шагам даёт `staircase === 'ok'` за `minPushes` толчков;
  из любого состояния `reset` возвращает `BOXES_START`; полный эпизод sniff → решение BFS → climb → bark → pull → `free`;
  лай с пола не убирает Тика и Така; `climb` при wrong → `onTop=false` и реплика падения.
- [ ] **Step 2:** Тесты падают. **Step 3:** Реализовать. **Step 4:** Зелёные. Commit `feat: клетка — логика коробок и эпизода`

### Task 15: Режим «играем за шпица» в сцене

**Files:**
- Create: `src/game/scenes/SpitzEpisode.ts` (класс-режим, держит `CageState`, связывает клики сцены и `cageAct`)
- Modify: `src/game/scenes/LevelScene.ts` (`openPuzzle`: для `'P-CAGE'` — `new SpitzEpisode(this).run(): Promise<boolean>`
  вместо оверлея; переключение управляемого персонажа; маска проходимости `walkableSpitz` из карты), `tools/mapSpec.ts`
  + `parseTiledMap.ts` (необязательный слой `walkable_spitz`), `tools/maps/chapel.ts` (слой под верстаком;
  сетка коробок: точки `box_r<row>_c<col>`; спрайты `box_s/m/l`, `ksyusha_caged` (`showIf: CHAPEL_CAGED`,
  `hideIf: CAGE_DONE`), `stopper`; хотспоты `cage`, `box_s/m/l`, `stopper`, `tik`, `tak`), `src/ui/Hud.vue`
  (в режиме шпица: кнопка «Гав!» вместо инвентаря, портрет шпица, кнопка подсказки — «Ксюша»), `src/ui/uiState.ts`
  (`playAs: 'ksyusha' | 'spitz'`), сохранение (`CHAPEL_CAGED` без `CAGE_DONE` → эпизод заново с `CAGE_START`)
- Delete: `src/puzzles/screens/CageScreen.ts` и регистрация в `index.ts`
- Test: `tests/levels/endgame.test.ts` (скрипт не меняется — `openPuzzle('P-CAGE')`), e2e `tests/e2e/cage-play.spec.ts`

Поведение (спека §5.3): клик по полу — шпиц бежит (навсетка по `walkable_spitz ∪ walkable`); клик по коробке —
шпиц обходит её и толкает от себя по направлению клика относительно коробки (`left/right/back/front`), если
`canPush`; иначе «Не пролезу». Клик по клетке — `sniff`; по коробке-лесенке при `staircase ok` — `climb`
(шпиц запрыгивает на `box_l`); «Гав!» — `bark`; по `stopper` наверху — `pull`. Реплики — из `lines`. Кнопка
«Сначала» (видна после первого толчка) — `reset`. Ксюшей не управляем, выходы Часовни закрыты до `free`.
`free` → анимации `ksyusha_unlatch` и выход из клетки → `run()` резолвится `true`.

- [ ] **Step 1:** e2e `cage-play.spec.ts`: `?debug` выставляет флаги до клетки → Улитка → клик по клетке (нюх) →
  клики по коробкам по `solvePushes(BOXES_START)` (задача 14) → лесенка → «Гав!» → стопор → Ксюша свободна, в Блокноте `CLUE_CAGE`.
  Второй сценарий: перезагрузка страницы посреди эпизода → снова управление шпицем, коробки на старте.
- [ ] **Step 2:** e2e падает. **Step 3:** Реализовать. **Step 4:** `npm run e2e -- cage-play` и `npm test` зелёные.
- [ ] **Step 5:** Commit `feat: эпизод за шпица в Часовне вместо окна с кнопками`

### Task 16: Сценарий клетки и тексты

**Files:**
- Modify: `src/game/levels/CHAPEL.ts`, `public/data/dialogs.json` (`chapel_cage_intro` — стопор, Тик и Так на крыше;
  `chapel_cage_free` — щеколда изнутри), `ru.json` (`chapel.cage.*`, подсказки `hint.CAGE_DONE.1..3` из спеки §5.3),
  `docs` не трогаем (задача 19)
- Test: `tests/levels/endgame.test.ts`

- [ ] **Step 1:** Тест: тексты всех ключей из `cage.ts` `lines` существуют в `ru.json` (перебор ключей, экспортировать
  `CAGE_TEXT_KEYS` из `cage.ts`). **Step 2:** падает. **Step 3:** тексты. **Step 4:** зелёный.
  Commit `feat: тексты клетки — щеколда, стопор, лесенка`

---

## Часть D. Мизансцены, данные, документы

### Task 17: Расстановка жителей и панорамы в картах

**Files:**
- Modify: `tools/maps/square.ts` (3840), `train_dining.ts` (2880), `fair_entrance.ts` (2880), `factory_hall.ts` (2880),
  `station_platform.ts` (2880), остальные карты из спеки §7.3 (позиции, `anim`, `speaker`, `canTurn`, `route`,
  `ambient`, спрайты «после события» с `showIf/hideIf`), `public/data/assets.json` (записи листов по соглашению
  `<anim>_idle` / `<anim>_talk` / `<anim>_walk` с `levels`, кадр 384×384, 8 кадров), `ru.json` (реплики мимоходом
  `ambient.<anim>.1..3` черновиком, имена `<lvl>.<hotspot>.name`)
- Test: `tests/levels/*` (`checkLevelData` по всем уровням), новый `tests/tools/staging.test.ts`

Расстановка — строго по таблице спеки §7.3. Координаты — временные, по текущим фонам; для панорам — пропорционально
растянуть разметку старого фона, пока автор не дал новые фоны. Ходячие: Кондитер (`route: konditer_oven,konditer_desk`),
Самоварова (`route: samovarova_a,samovarova_b`).

- [ ] **Step 1: Тест `staging.test.ts`** — на каждом экране: не больше двух жителей с `|Δy| < 40` и `|Δx| < 300`
  (нет «шеренги»); у каждого видимого жителя есть `anim`-записи `_idle` и `_talk` в `assets.json`; точки `route`
  проходимы; у каждого жителя с `ambient` есть ≥ 2 ключа.
- [ ] **Step 2:** падает. **Step 3:** заполнить карты и данные, `npm run maps:build`. **Step 4:** тесты зелёные;
  Playwright-скриншоты площади и вагона-ресторана (как `station-shots.spec.ts`) — посмотреть глазами, что нет кучки.
- [ ] **Step 5:** Commit `feat: мизансцены — жители заняты делом, пять панорам`

### Task 18: Личные реакции на предметы

**Files:**
- Modify: `public/data/texts/ru.json` (`react.<speaker>.<ITEM>`), `src/game/scenes/LevelScene.ts` (передать `react`
  в `itemSteps`, задача 4)
- Test: `tests/data/reactions.test.ts`

Заодно — осмотры-подсказки (спека §8 п. 7): у каждого объекта цепочки текст `.inspect` намекает, что с ним делать
(сугроб, рубильник, бак, турникет, шкафчик, клетка).

Матрица: для каждого района — главные жители × предметы, которые по `QUESTS` могут быть в инвентаре, пока район
открыт и житель доступен (таблица в тесте — константа `EXPECTED_HOLDINGS`, выведенная из цепочки спеки §2.2).

- [ ] **Step 1:** Тест: для каждой пары из `EXPECTED_HOLDINGS` есть ключ `react.*` или `onItem` в скрипте.
- [ ] **Step 2:** падает. **Step 3:** тексты (черновик). **Step 4:** зелёный. Commit `feat: у жителей свои реплики на неподходящие предметы`

### Task 19: Документы — источники правды и графика для автора

**Files:**
- Modify: `docs/QUESTS.md` (схема, матрица, шаги актов 1, 2, 3, 5, 6, финал; предметы §4 по спеке §2.2;
  головоломки §3), `docs/WORLD_MAP.md` (башня 2 этаж, панорамы), `docs/GAMEPLAY.md` (§8 Блокнот, §12а шпиц, §12б лес,
  §13 головоломки, камера §3, реплики мимоходом), `docs/CASE_FILE.md` (лампочки, сугроб, щеколда, финал в башне),
  `docs/CHARACTERS.md` (подарок Пряне, занятия жителей), `docs/VISION.md` (длительность ≈55 мин), `docs/ART_BIBLE.md`
  (T22–T24 уже внесены 30.11 — только сверить имена файлов с кодом), `docs/DECISIONS.md` (решения 30.11 с [A]/[C]), спека §6 (P-DEDUCE «hide» —
  1 улика) и §4.1 (волосок у щели — реплика Ксюши, а не запись в Блокноте: отдельной вкладки заметок нет)
- [ ] **Step 1:** Обновить; `grep -n "ITEM_WHEEL\|руль\|прут шатается\|кукл" docs/*.md` — только в истории решений.
- [ ] **Step 2:** Commit `docs: v2 — механики, предметы, башня, клетка и мизансцены в источниках правды`

### Task 20: Сквозное прохождение

**Files:**
- Modify: `tests/e2e/prologue-play.spec.ts`, `tests/e2e/fair-factory-play.spec.ts`, новый `tests/e2e/endgame-play.spec.ts`
  (клетка, озарение, ворота, лес, пещера, башня, площадь, Курьер)

- [ ] **Step 1:** Прогнать всю игру мышью от квартиры до Курьера (через `?debug` только для пропуска экспресса,
  который уже покрыт), на десктопном и телефонном вьюпорте (`devices['Pixel 7']` в landscape).
- [ ] **Step 2:** `npm run e2e` и `npm test` зелёные, `npm run build` проходит.
- [ ] **Step 3:** Commit `test: сквозное прохождение v2 с башней, клеткой и лесом`; push в `v0.0.2`.
