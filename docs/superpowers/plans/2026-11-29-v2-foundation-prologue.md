# v2: фундамент движка и пролог — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Перевести движок с 8 уровней v1 на город из районов v2 и сделать проходимым на заглушках путь «квартира → Часовня → площадь» с картой города, Блокнотом, записками «М.», замёрзшими персонажами и куклой Ксюши.

**Architecture:** Сценарный движок v1 (`ScriptRunner`, `LevelScript` со screens, Tiled-карты из `tools/maps/*.ts`, `HintSystem`, Vue-HUD через `EventBus`) сохраняется. «Уровень» становится «районом»: тип `LevelId` получает значения районов v2, все районы открыты для свободных переходов `goto`. Новое: глобальный список целей, улики и записки в состоянии, карта города (чистая функция доступа + Vue-панель), кукла Ксюши (чистая математика позы + Phaser-контейнер), замёрзшие спрайты по флагу.

**Tech Stack:** Vue 3.5, TypeScript 5.9, Phaser 4.2.1, Vite 8, Vitest 5, Playwright 1.63 (e2e). Перед использованием API Phaser — сверка через Context7 (`/phaserjs/phaser`, версия 4.2.1), как требует `CLAUDE.md`.

**Spec:** `docs/VISION.md`, `docs/STORY_BIBLE.md`, `docs/CASE_FILE.md`, `docs/WORLD_MAP.md`, `docs/MAIN_STORY.md`, `docs/QUESTS.md`, `docs/GAMEPLAY.md`, `docs/CHARACTERS.md`, `docs/ART_BIBLE.md` (§3 кукла, §4 слои).

## Дорожная карта (этот план — №1 из 5)

| План | Что даёт | Документы |
|---|---|---|
| **1. Фундамент + пролог** (этот) | Районы, карта, Блокнот, записки, заморозка, кукла; квартира → Часовня → площадь | всё ниже |
| 2. Ярмарка и фабрика | Акты 2–3: лампочки, P-GEN, Ника; сани, Кондитер и Пряня, P-SACKS, Лёха | `QUESTS.md` §2 акты 2–3 |
| 3. Экспресс | Урна, допросы «Предъявить улику», доска вердикта, подарки, Брюзгин, звезда | `CASE_FILE.md` §5, `GAMEPLAY.md` §9 |
| 4. Клетка, ворота, лес, пещера | Света, игра за шпица (P-CAGE), P-DEDUCE, сова, «Позвать», пещера | `QUESTS.md` акты 5–6, `GAMEPLAY.md` §10, §12а–б |
| 5. Финал и выпуск | Полночь, Курьер + Telegram, «все дома», «Финал ещё раз», побочные X1–X6, телефон, подключение графики | `GAMEPLAY.md` §14–16, `CASE_FILE.md` §9 |

## Global Constraints

- Дедлайн игры: **30.12.2026**. План 1 должен уложиться в ~4 дня.
- Базовое разрешение **1920×1080**, вписывание с сохранением 16:9; телефон — только горизонтально.
- Инвентарь — **6 ячеек**; комбинирования предметов в v2 **нет** (`GAMEPLAY.md` §2).
- Один стиль рисовки на всю игру: никаких `w1/w2/w3`, `pixelArt`, «перерисовки кистью».
- Замёрзшие: голубой оттенок **`#BFE3F2`**, неподвижность; отдельных картинок нет (`ART_BIBLE.md` §1.2, `GAMEPLAY.md` §7).
- Автоподсказка через **90 с** без прогресса; подсказки — 3 ступени (`GAMEPLAY.md` §12).
- Ксюша ≈ **1/3 высоты экрана** (≈ 360 px); скорость ходьбы ≈ **300 px/с**.
- Пока картинки нет — цветная заглушка с подписью ключа (существующее поведение `placeholder.ts`), игра не падает.
- Тексты — только через ключи `public/data/texts/ru.json`; реплики, которых ещё нет в `DIALOGUES.md`, пишутся черновиком с пометкой `[ЧЕРНОВИК]` в конце строки.
- Фраза пролога: **«Что случилось, собачка?»**; имя «Марат» заблокировано репликой **«Это имя уже занято»**.
- Коммиты — на русском, Conventional Commits (`CLAUDE.md` §5); работа в ветке `v0.0.2`.
- Сохранения v1 (version 2) при загрузке **отбрасываются** (меню показывает только «Начать»).

## Review Focus

1. **Старое сохранение v1 в браузере Ксюши** (`version: 2`, `levelId: 'L03'`) → игра не падает, «Продолжить» скрыта, «Начать» запускает пролог. Тест — Task 1.
2. **Клик по закрытому району на карте** → переход не происходит, показана причина («Переулок перегорожен санями»), карта не закрывается молча. Тест — Task 5.
3. **Карта во время катсцены, диалога или скрипта** → кнопка недоступна, переход не ломает выполняющийся скрипт. Тест — Task 5 (функция `canOpenMap`).
4. **Нет деталей куклы (графика ещё не готова)** → Ксюша рисуется прежним спрайтом-заглушкой, ходьба работает. Тест — Task 6.
5. **Повторный клик по замёрзшей подруге после разморозки и перезагрузки** → она остаётся размороженной (флаг из сохранения), иней не возвращается. Тест — Task 3.

---

### Task 1: Модель данных v2 и сохранение версии 3

**Files:**
- Modify: `src/game/data/types.ts` (весь файл), `src/state/GameStateModel.ts`, `src/state/SaveService.ts`
- Test: `tests/state/model.test.ts` (новый), `tests/state/save.test.ts` (новый), `tests/smoke.test.ts` (переписать)

**Interfaces:**
- Produces (в `types.ts`):
  - `type LevelId = 'HOME' | 'CHAPEL' | 'SQUARE' | 'FAIR' | 'FACTORY' | 'STATION' | 'FOREST' | 'CAVE'` (смысл — район); `DISTRICT_ORDER: readonly LevelId[]` в этом порядке.
  - `type ItemId = 'ITEM_TANGERINE' | 'ITEM_SAUSAGE' | 'ITEM_LOUPE' | 'ITEM_CORK' | 'ITEM_BULB' | 'ITEM_SHOVEL' | 'ITEM_HOOK' | 'ITEM_COCOA' | 'ITEM_SLEIGH_KEY' | 'ITEM_WHEEL' | 'ITEM_VALVE' | 'ITEM_STORAGE_KEY' | 'ITEM_TURNSTILE_KEY' | 'ITEM_STAR'` + `ALL_ITEM_IDS`; `STACKABLE_ITEMS: readonly ItemId[] = ['ITEM_BULB']`.
  - `type ClueId = 'CLUE_CAT_HAT' | 'CLUE_FUR' | 'CLUE_COSTUME_TAG' | 'CLUE_PAWS' | 'CLUE_SVETA' | 'CLUE_TWO_SPIRITS' | 'CLUE_CAGE'` (У0–У6; план 3 добавит улики экспресса) + `ALL_CLUE_IDS`.
  - `type NoteId = 'NOTE_M1' | 'NOTE_M2' | 'NOTE_M3' | 'NOTE_M4' | 'NOTE_M5'` + `ALL_NOTE_IDS`.
  - `FLAG_IDS` (as const): `HOME_SPITZ_FREED, HOME_NAME_CHOSEN, HOME_LEFT, CHAPEL_BRIEFED, SQUARE_REACHED, FAIR_LIT, SLEIGH_MOVED, FACTORY_DONE, EXPRESS_SOLVED, SVETA_THAWED, CAGE_DONE, DEDUCED, GATES_OPEN, CAVE_FOUND, CAVE_DONE, MIDNIGHT, GAME_COMPLETED` (планы 2–5 дописывают свои).
  - `type SpeakerId = 'ksyusha' | 'spitz' | 'snail' | 'vasilisa' | 'nika' | 'lekha' | 'sveta' | 'snowman' | 'owl' | 'tik' | 'tak' | 'pendulum' | 'vendor' | 'ball' | 'penguin' | 'crow' | 'konditer' | 'pryanya' | 'marmeladych' | 'bryuzgin' | 'samovarova' | 'fifa' | 'peacock' | 'plombir' | 'ledenchik' | 'walrus'`.
  - Удаляются: `LEVEL_ORDER`, `LEVEL_STYLE`, `WorldStyle`. `PartId`, `MoodId`, `Facing`, `CursorKind`, `GAME_WIDTH/HEIGHT`, `INVENTORY_SIZE` — без изменений.
- Produces (в `GameStateModel`): поля `clues: ClueId[]`, `notes: NoteId[]`; методы `addClue(c): boolean` (false, если уже есть), `hasClue(c)`, `addNote(n)`, `itemCount(i): number`; `addItem` допускает повтор только для `STACKABLE_ITEMS` (лимит 6 считается по **уникальным** предметам); `removeItem` убирает **один** экземпляр. `reset()` ставит `levelId = 'HOME'`.
- Produces (в `SaveService`): `SaveData.version: 3`, поля `clues`, `notes`; `loadGame()` возвращает `null` для любой версии ≠ 3; `SAVE_KEY` остаётся `'onye-save-v1'`.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/state/model.test.ts
test('лампочки складываются в одну ячейку', () => {
  const s = new GameStateModel();
  s.addItem('ITEM_BULB'); s.addItem('ITEM_BULB'); s.addItem('ITEM_LOUPE');
  expect(s.itemCount('ITEM_BULB')).toBe(2);
  s.removeItem('ITEM_BULB');
  expect(s.itemCount('ITEM_BULB')).toBe(1);
});
test('лимит 6 по уникальным предметам', () => {
  const s = new GameStateModel();
  for (const i of ['ITEM_LOUPE','ITEM_CORK','ITEM_COCOA','ITEM_HOOK','ITEM_SHOVEL','ITEM_STAR'] as const) s.addItem(i);
  expect(s.addItem('ITEM_VALVE')).toBe(false);
  expect(s.addItem('ITEM_BULB')).toBe(false);
});
test('улики не дублируются', () => {
  const s = new GameStateModel();
  expect(s.addClue('CLUE_FUR')).toBe(true);
  expect(s.addClue('CLUE_FUR')).toBe(false);
  expect(s.clues).toEqual(['CLUE_FUR']);
});
test('reset → HOME', () => { const s = new GameStateModel(); s.levelId = 'FAIR'; s.reset(); expect(s.levelId).toBe('HOME'); });

// tests/state/save.test.ts — fake Storage на Map
test('сохранение v1 (version 2) отбрасывается', () => {
  const st = memStorage({ 'onye-save-v1': JSON.stringify({ version: 2, levelId: 'L03', screenId: null, flags: {}, inventory: [], parts: [], completed: false, savedAt: 'x', spitzName: null, talksSeen: [] }) });
  expect(loadGame(st)).toBeNull();
});
test('v3 сохраняется и читается без потерь', () => {
  const s = new GameStateModel(); s.levelId = 'SQUARE'; s.addClue('CLUE_CAT_HAT'); s.addNote('NOTE_M1'); s.addItem('ITEM_BULB'); s.addItem('ITEM_BULB');
  const st = memStorage({}); saveGame(s.toSaveData(new Date(0)), st);
  const t = new GameStateModel(); t.loadFrom(loadGame(st)!);
  expect([t.levelId, t.clues, t.notes, t.itemCount('ITEM_BULB')]).toEqual(['SQUARE', ['CLUE_CAT_HAT'], ['NOTE_M1'], 2]);
});
test('неизвестная улика в сохранении → null', () => { /* clues: ['CLUE_X'] */ });
```

`tests/smoke.test.ts`: `expect(FLAG_IDS).toContain('HOME_SPITZ_FREED'); expect(DISTRICT_ORDER[0]).toBe('HOME'); expect(INVENTORY_SIZE).toBe(6);`

- [ ] **Step 2: Run to verify fail** — `npx vitest run tests/state tests/smoke.test.ts` → FAIL (нет `addClue`, `DISTRICT_ORDER`, version 3).

- [ ] **Step 3: Implement** типы, модель и `isSaveData` по Interfaces. Остальной код пока не компилируется — это исправляет Task 2 (в этой задаче запускаются только тесты из Step 1).

- [ ] **Step 4: Run to verify pass** — та же команда → PASS.

- [ ] **Step 5: Commit** — `git commit -m "feat: модель данных v2 — районы, улики, записки, сохранение v3"`

---

### Task 2: Удалить контент v1 и привязать движок к районам

**Files:**
- Delete: `src/game/levels/L0*.ts`, `src/game/levels/visuals.ts`, `src/game/levels/startState.ts`, `src/game/cutscenes/world1_2.ts`, `src/game/scenes/FactoryRoom.ts`, `src/puzzles/screens/*` и `src/puzzles/logic/*` (кроме того, что используется вне головоломок — проверить `grep`), `src/puzzles/itemPuzzles.ts`, `src/ui/LevelSelect.vue`, `tools/maps/*.ts`, `tools/l02common.ts`, `public/assets/maps/L0*.json`, `public/assets/maps/postcredits.json`, `tests/levels/L0*.test.ts`, `tests/levels/L02Maps.test.ts`, `tests/levels/L01Workshop.test.ts`, `tests/levels/startState.test.ts`, `tests/puzzles/*`, `tests/e2e/*` (кроме `helpers.ts`, если он общий), записи v1 в `public/data/assets.json`, `items.json`, `characters.json`, `dialogs.json`, `talks.json`, `gallery.json`, `texts/ru.json` (оставить только ключи `common.*`, `ui.*`, `menu.*`, `settings.*`, `hint.*`-общие, если такие есть).
- Create: `src/game/levels/index.ts` (переписать): `LEVELS: Record<LevelId, LevelScript>` — пока у каждого района один экран-заглушка `stub` с картой `assets/maps/stub.json` и выходом на площадь; `tools/maps/stub.ts` (пустая комната 1920×1080, `walkable: [rect(80,560,1760,440)]`, хотспот `exit`).
- Modify: `LevelScene.ts` (убрать `charStyle`, `brushTransition`, `PIXEL_SCALE`, ветки `w1/w2/w3`, `FactoryRoom`, таблицу крупных планов v1 строк ~1394–1400 — новые крупные планы регистрируются планами 2–4), `manifest.ts` (`levels` валидируются по `DISTRICT_ORDER` + `'common'`), `loadLevelAssets.ts`, `registry.ts`, `talk/topics.ts` (`fromLevel/toLevel` по `DISTRICT_ORDER`), `schemas.ts`, `portraits.ts`, `audio/volume.ts`, `debug.ts`, `DebugPanel.vue`, `MainMenu.vue` (убрать «Выбор уровня»), `App.vue`, `DialogBox.vue`, `events.ts`, `controller.ts`, `tools/build-texts.ts` (источник — `docs/DIALOGUES.md`; если файла нет — выход с кодом 0 и сообщением «DIALOGUES.md ещё нет»).
- Test: `tests/levels/registry.test.ts` (новый)

**Interfaces:**
- Consumes: Task 1 (`LevelId`, `DISTRICT_ORDER`).
- Produces: `LEVELS` со всеми 8 районами; `startScreen(level, screenId)` без изменений сигнатуры; `ScriptContext.goto(level: LevelId, screen?: string)` без изменений.

- [ ] **Step 1: Write the failing test**

```ts
// tests/levels/registry.test.ts
test('у каждого района есть сценарий и первый экран', () => {
  for (const d of DISTRICT_ORDER) {
    expect(LEVELS[d].levelId).toBe(d);
    expect(LEVELS[d].screens[LEVELS[d].firstScreen]).toBeDefined();
  }
});
test('все карты экранов существуют в public/assets/maps', () => { /* readFileSync для каждого screen.map */ });
```

- [ ] **Step 2: Run to verify fail** — `npx vitest run tests/levels/registry.test.ts` → FAIL.
- [ ] **Step 3: Implement** удаление и правки по списку; `npm run maps:build` собирает `stub.json`.
- [ ] **Step 4: Verify** — `npx vitest run` → PASS (все оставшиеся тесты); `npm run build` → без ошибок `vue-tsc`; `npm run dev` + Playwright: «Начать» → экран-заглушка HOME, Ксюша ходит по клику, консоль без ошибок.
- [ ] **Step 5: Commit** — `git commit -m "refactor: убрать уровни v1, движок работает с районами v2"`

---

### Task 3: Глобальные цели, шаги «улика» и «записка», замёрзшие спрайты

**Files:**
- Modify: `src/game/script/types.ts`, `src/game/script/ScriptRunner.ts`, `src/game/map/parseTiledMap.ts`, `tools/mapSpec.ts`, `src/game/scenes/LevelScene.ts`, `src/events.ts`
- Create: `src/game/levels/goals.ts`, `src/game/systems/frozen.ts`, `src/ui/NoteCard.vue`
- Test: `tests/script/steps.test.ts`, `tests/systems/frozen.test.ts`

**Interfaces:**
- Produces:
  - `Step` += `{ giveClue: ClueId }` и `{ note: NoteId }`. `ScriptContext` += `note(id: NoteId): Promise<void>` (резолвится, когда игрок закрыл записку).
  - `ScriptRunner`: `giveClue` → `state.addClue` и `progress()` (только если улика новая) и событие `clue:new` в `EventBus`; `note` → `state.addNote`, затем `await ctx.note(id)`.
  - `GOALS: Goal[]` в `goals.ts` — **один список на всю игру**, по порядку флагов `QUESTS.md`; `LevelScript.goals` удаляется; `HintSystem` создаётся один раз от `GOALS`.
  - `SpriteDef.frozenUntil?: FlagId` (свойство Tiled `frozenUntil`); `isFrozen(def: SpriteDef, hasFlag: (f: FlagId) => boolean): boolean`.
  - Сцена: замёрзший спрайт — `setTint(0xBFE3F2)`, анимация на паузе, редкие искры; когда флаг выставлен во время игры — «оттаивание»: 600 мс плавный переход тинта к белому + вспышка искр; при загрузке экрана с уже выставленным флагом — сразу обычный вид.
  - `NoteCard.vue`: лист падает сверху (≈ 1 с), Ксюша «поднимает», показывается текст `note.<NoteId>` и подпись «— М.»; закрытие кликом → `EventBus` `note:closed`.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/script/steps.test.ts (через tests/levels/harness.ts, добавив note в фейковый контекст)
test('giveClue: улика добавлена один раз, progress один раз', async () => { /* run [{giveClue:'CLUE_FUR'},{giveClue:'CLUE_FUR'}] → clues == ['CLUE_FUR'], progressCalls == 1 */ });
test('note: записка сохраняется и ждёт закрытия', async () => { /* run [{note:'NOTE_M1'}] → log содержит 'note:NOTE_M1', state.notes == ['NOTE_M1'] */ });
test('GOALS: флаги целей уникальны и входят в FLAG_IDS', () => { /* ... */ });

// tests/systems/frozen.test.ts
test('замёрзший, пока флага нет', () => expect(isFrozen({ ...def, frozenUntil: 'SVETA_THAWED' }, () => false)).toBe(true));
test('оттаял после флага (в т.ч. из сохранения)', () => expect(isFrozen({ ...def, frozenUntil: 'SVETA_THAWED' }, f => f === 'SVETA_THAWED')).toBe(false));
test('без frozenUntil никогда не замёрзший', () => expect(isFrozen(def, () => false)).toBe(false));
```

- [ ] **Step 2: Run to verify fail** — `npx vitest run tests/script tests/systems/frozen.test.ts` → FAIL.
- [ ] **Step 3: Implement** по Interfaces (Phaser: `setTint`, `anims.pause/resume`, tween тинта и частицы — сверить с Context7 `/phaserjs/phaser` 4.2.1: `this.add.particles`, `tweens.addCounter`).
- [ ] **Step 4: Verify** — тесты PASS; на заглушке с тестовым спрайтом `frozenUntil` вручную через `?debug=1` выставить флаг → спрайт оттаивает.
- [ ] **Step 5: Commit** — `git commit -m "feat: улики, записки М., глобальные цели и замёрзшие персонажи"`

---

### Task 4: Блокнот проекта «Полночь»

**Files:**
- Create: `src/ui/Notebook.vue`, `src/game/notebook/view.ts`
- Modify: `src/ui/Hud.vue` (кнопка 📓 с точкой «новое», клавиша `B`), `src/ui/uiState.ts`, `public/data/texts/ru.json` (ключи `clue.<ClueId>.title`, `clue.<ClueId>.text`, `note.<NoteId>`, `goal.<FlagId>`, `notebook.tab.goals|clues|notes`)
- Test: `tests/notebook/view.test.ts`

**Interfaces:**
- Consumes: Task 1 (`clues`, `notes`), Task 3 (`GOALS`).
- Produces: `notebookView(state: GameStateModel): { goals: { key: string; done: boolean }[]; clues: ({ id: ClueId } | { id: null })[]; notes: NoteId[] }`:
  - `goals` — до 3 ближайших невыполненных целей из `GOALS` + последняя выполненная (зачёркнута); ключ текста `goal.<flag>`.
  - `clues` — **ровно 7 ячеек** У0–У6 в порядке `ALL_CLUE_IDS`; ненайденная → `{ id: null }` (рисуется «?»).
  - `notes` — найденные записки по порядку `ALL_NOTE_IDS`.
- Вкладка «Дело экспресса» — в плане 3. Кнопка «Сложить картину» — в плане 4.

- [ ] **Step 1: Write the failing test**

```ts
test('7 ячеек улик, ненайденные пустые', () => {
  const s = new GameStateModel(); s.addClue('CLUE_FUR');
  const v = notebookView(s);
  expect(v.clues).toHaveLength(7);
  expect(v.clues[1]).toEqual({ id: 'CLUE_FUR' });
  expect(v.clues[0]).toEqual({ id: null });
});
test('цели: первая — невыполненная', () => {
  const s = new GameStateModel(); s.setFlag('HOME_SPITZ_FREED');
  expect(notebookView(s).goals.find(g => !g.done)?.key).toBe(`goal.${GOALS.find(g => !s.hasFlag(g.flag))!.flag}`);
});
test('у каждой улики, записки и цели есть текст в ru.json', () => { /* ... */ });
```

- [ ] **Step 2: Run to verify fail** — `npx vitest run tests/notebook` → FAIL.
- [ ] **Step 3: Implement** `notebookView`, `Notebook.vue` (три вкладки, крупный текст ≥ 28 px в координатах 1920×1080, кнопки ≥ 88×88), кнопку в HUD (видна после `CHAPEL_BRIEFED`). Тексты улик У0–У6 — по `CASE_FILE.md` §6, пометка `[ЧЕРНОВИК]`.
- [ ] **Step 4: Verify** — тесты PASS; в браузере: улика через debug → точка на кнопке, вкладка «Улики» показывает её и 6 «?».
- [ ] **Step 5: Commit** — `git commit -m "feat: Блокнот проекта «Полночь» — цели, улики, записки"`

---

### Task 5: Карта Полночья

**Files:**
- Create: `src/game/map/cityAccess.ts`, `src/ui/CityMap.vue`
- Modify: `src/ui/Hud.vue` (кнопка 🗺, клавиша `M`), `src/game/scenes/LevelScene.ts` (обработчик `map:travel`), `src/events.ts`, `public/data/texts/ru.json` (`map.<LevelId>`, `map.lock.<LevelId>`)
- Test: `tests/map/cityAccess.test.ts`

**Interfaces:**
- Produces:
  - `districtAccess(state: GameStateModel): Record<LevelId, { open: boolean; lockKey?: string }>` — правила (`WORLD_MAP.md` §2): `HOME` открыт всегда; `CHAPEL` — `HOME_LEFT`; `SQUARE` и `FAIR` — `CHAPEL_BRIEFED`; `FACTORY` — `SLEIGH_MOVED`; `STATION` — `FACTORY_DONE`; `FOREST` — `GATES_OPEN`; `CAVE` — `CAVE_FOUND`. Закрытый → `lockKey: 'map.lock.<LevelId>'`.
  - `canOpenMap(s: { mapUnlocked: boolean; busy: boolean; cutscene: boolean; talking: boolean; playingAsSpitz: boolean }): boolean` — `mapUnlocked = state.hasFlag('SQUARE_REACHED')`; любое из остального → false.
  - Событие `map:travel { level: LevelId }` → `ctx.goto(level)` (первый экран района); открытый район — переход с затемнением 0,3 с; закрытый — текст `map.lock.*` в панели, карта остаётся открытой.

- [ ] **Step 1: Write the failing tests**

```ts
test('в начале открыт только HOME', () => { const a = districtAccess(new GameStateModel()); expect(DISTRICT_ORDER.filter(d => a[d].open)).toEqual(['HOME']); });
test('после брифинга — площадь и ярмарка', () => { /* setFlag HOME_LEFT, CHAPEL_BRIEFED → HOME, CHAPEL, SQUARE, FAIR */ });
test('фабрика закрыта с причиной до SLEIGH_MOVED', () => { /* a.FACTORY = { open:false, lockKey:'map.lock.FACTORY' } */ });
test('карта недоступна в катсцене/диалоге/скрипте/за шпица и до площади', () => { /* все комбинации → false; все false кроме mapUnlocked → true */ });
test('у каждого района есть map.<id> и map.lock.<id> в ru.json', () => { /* ... */ });
```

- [ ] **Step 2: Run to verify fail** — `npx vitest run tests/map` → FAIL.
- [ ] **Step 3: Implement** функции и `CityMap.vue` (схема по `WORLD_MAP.md` §1 кнопками-районами; закрытые — серые с замком; текущий район подсвечен).
- [ ] **Step 4: Verify** — тесты PASS; в браузере после площади: карта открывается, клик по ярмарке переносит, клик по фабрике показывает «Переулок перегорожен санями» `[ЧЕРНОВИК]`.
- [ ] **Step 5: Commit** — `git commit -m "feat: карта Полночья с открытием районов"`

---

### Task 6: Кукла Ксюши

**Files:**
- Create: `src/game/puppet/pose.ts` (чистая математика), `src/game/puppet/Puppet.ts` (Phaser), `src/game/puppet/CharacterView.ts`, `public/data/rigs.json`
- Modify: `src/game/scenes/LevelScene.ts` (Ксюша через `CharacterView`), `src/game/data/loadData.ts` (+ `rigs.json`), `src/game/data/schemas.ts`
- Test: `tests/puppet/pose.test.ts`, `tests/puppet/rigs.test.ts`

**Interfaces:**
- Produces:
  - `type RigDir = 'side' | 'front' | 'back'`; `pickRig(dx: number, dy: number): { dir: RigDir; flip: boolean }` — `|dy| > 1.2·|dx|` → `dy < 0 ? 'back' : 'front'`, иначе `'side'`, `flip = dx < 0`.
  - `advancePhase(phase: number, speedPx: number, dtMs: number, strideLenPx: number): number` — `(phase + speedPx·dtMs/1000/strideLenPx) mod 1` (ноги не скользят).
  - `walkPose(phase: number): JointAngles` и `idlePose(tMs: number): JointAngles`, где `JointAngles = { thighF, thighB, shinF, shinB, armF, armB, foreF, foreB, bodyY, bodyTilt, headTilt, hairLag, scarfLag }` (градусы, `bodyY` в px). Ходьба: `thighF = 25·sin(2π·phase)`, `thighB = −thighF`; руки в противофазе ногам, амплитуда 18°; колено сгибается только назад (`shin ≤ 0`, до −35°); `bodyY = −6·|sin(2π·phase)|` (тело пружинит дважды за цикл); волосы и шарф запаздывают на 0,15 цикла. Покой: только дыхание `bodyY = 2·sin(2π·t/3000)`, остальное 0.
  - `rigs.json`: `{ "<rigId>": { "parts": [{ "id": string, "texture": string, "x": number, "y": number, "pivotX": number, "pivotY": number, "parent"?: string, "z": number, "back"?: boolean }], "heads": { "blink"?: string, "talk"?: string, "hihik"?: string, "surprised"?: string } } }`; ригы `ksyusha_side`, `ksyusha_front`, `ksyusha_back` с текстурами из `ART_BIBLE.md` T03; `back: true` — дальняя конечность (тот же PNG, тинт на 25% темнее, z ниже туловища).
  - `interface CharacterView { setPosition(x, y); setDepth(d); setFacing(dx, dy); setMoving(speedPx); setTalking(on); setPose(p: 'idle' | 'use' | 'hihik'); update(dtMs); destroy() }` с реализациями `SpriteView` (поведение v1: картинка + покачивание) и `PuppetView`. `PuppetView` выбирается, **только если в манифесте есть все текстуры рига** `ksyusha_side`; иначе `SpriteView` (Review Focus №4).
  - Моргание раз в 3–5 с (смена текстуры головы на 150 мс), рот — смена `head`/`talk` с частотой 8 Гц, пока `setTalking(true)`.

- [ ] **Step 1: Write the failing tests**

```ts
test('ноги в противофазе', () => { for (const p of [0, .1, .37, .8]) { const a = walkPose(p); expect(a.thighF).toBeCloseTo(-a.thighB); } });
test('амплитуды в пределах', () => { for (let p = 0; p < 1; p += .01) { const a = walkPose(p); expect(Math.abs(a.thighF)).toBeLessThanOrEqual(25); expect(a.shinF).toBeLessThanOrEqual(0); expect(a.shinF).toBeGreaterThanOrEqual(-35); } });
test('тело ниже всего в момент шага', () => expect(walkPose(.25).bodyY).toBeCloseTo(-6));
test('фаза не зависит от частоты кадров', () => { /* 10×16 мс == 1×160 мс при 300 px/с, stride 180 */ });
test('pickRig', () => { expect(pickRig(10, -40)).toEqual({ dir: 'back', flip: false }); expect(pickRig(-50, 5)).toEqual({ dir: 'side', flip: true }); });
test('покой: только дыхание', () => { const a = idlePose(750); expect(a.thighF).toBe(0); expect(a.bodyY).toBeCloseTo(2); });
// rigs.test.ts
test('у каждой детали рига есть запись в assets.json, родитель существует', () => { /* ... */ });
```

- [ ] **Step 2: Run to verify fail** — `npx vitest run tests/puppet` → FAIL.
- [ ] **Step 3: Implement** `pose.ts` по формулам; `Puppet.ts` — `Container` с вложенными `Image` деталями, `setOrigin(pivotX, pivotY)` и поворотом по `JointAngles` (сверить с Context7: Container, origin, rotation в Phaser 4.2.1); `CharacterView` и подключение в `LevelScene` вместо прямой работы со спрайтом Ксюши. Заглушки деталей — существующий `placeholder.ts` (прямоугольники), чтобы куклу было видно до прихода графики.
- [ ] **Step 4: Verify** — тесты PASS; в браузере на заглушке: Ксюша-кукла из прямоугольников ходит влево-вправо (зеркало), вверх (спина), вниз (анфас), моргает, открывает рот в диалоге; если временно убрать одну текстуру рига из манифеста — ходит прежний спрайт.
- [ ] **Step 5: Commit** — `git commit -m "feat: кукла Ксюши из деталей с анимацией ходьбы"`

---

### Task 7: Пролог — квартира, улица, Часовня

**Files:**
- Create: `src/game/levels/HOME.ts`, `src/game/levels/CHAPEL.ts`, `tools/maps/home_apartment.ts`, `tools/maps/home_street.ts`, `tools/maps/chapel.ts`, `src/game/cutscenes/prologue.ts`
- Modify: `src/game/levels/index.ts`, `src/game/levels/goals.ts`, `public/data/texts/ru.json`, `public/data/dialogs.json`, `public/data/characters.json` (имена всех `SpeakerId`), `public/data/items.json` (все `ItemId` v2), `public/data/talks.json` (шпиц: «Что делать?» = подсказка), `public/data/assets.json` (фоны `bg_apartment`, `bg_street_home`, `bg_chapel`, спрайты — пути из `ART_BIBLE.md`)
- Test: `tests/levels/prologue.test.ts`

**Interfaces:**
- Consumes: Tasks 1–6.
- Produces: флаги `HOME_SPITZ_FREED`, `HOME_NAME_CHOSEN`, `HOME_LEFT`, `CHAPEL_BRIEFED`; улика `CLUE_CAT_HAT`; предметы `ITEM_LOUPE`; выход Часовни → `SQUARE`.
- Сценарий (`QUESTS.md` §2 пролог и акт 1):
  - `apartment.onEnter`: катсцена `prologue_clock` (часы замирают, снег зависает), один раз.
  - Стол → `ITEM_TANGERINE`; диван + мандарин → чих, мандарин **удаляется** (Ксюша съедает: `home.sofa.tangerine.eat`); холодильник → `ITEM_SAUSAGE`; диван + колбаса → `HOME_SPITZ_FREED`, диалог `home_intro_a` (первая реплика Ксюши — `«Что случилось, собачка?»`; шпиц не может сосредоточиться: `«Беда! Часы… детали… Надо бежать к Улитке!»`), `chooseName`, `HOME_NAME_CHOSEN`, checkpoint.
  - Дверь до `HOME_SPITZ_FREED` — реплика «Сначала надо найти, кто там скулит»; после — `HOME_LEFT`, `goto HOME/street`, катсцена `prologue_street` (замерший город, шпиц тянет), автоматически `goto CHAPEL`.
  - `CHAPEL`: Улитка (`snail`) — диалог `chapel_brief`: «Ты Василиса?» → «Замарашка, ты привёл Василису? И-и-и вы так похожи!» → Ксюша узнаёт свою улитку → задание; `giveItem ITEM_LOUPE`, `giveClue CLUE_CAT_HAT`, `CHAPEL_BRIEFED`, checkpoint. Повторный разговор — загадка-намёк `chapel.snail.riddle.1` (X6). Тик, Так, Маятник — реплики-шутки. Клетка `cage` — только осмотр («Золотая. Красивая. И очень грустная»). Дверь → `goto SQUARE` после `CHAPEL_BRIEFED`.
  - Имя: вариант 3 «Марат» неактивен, при нажатии шпиц: `«Это имя уже занято»` (существующий `NameChoice.vue`, проверить текст).
- Тексты, которых нет в документах, — черновик с `[ЧЕРНОВИК]`.

- [ ] **Step 1: Write the failing test** (через `harness`)

```ts
test('пролог целиком: мандарин съеден, колбаса выманивает, имя, выход в Часовню', async () => {
  const h = harness(HOME); await h.enter();
  await h.click('table'); await h.use('sofa', 'ITEM_TANGERINE');
  expect(h.state.hasItem('ITEM_TANGERINE')).toBe(false); expect(h.state.hasFlag('HOME_SPITZ_FREED')).toBe(false);
  await h.click('fridge'); await h.use('sofa', 'ITEM_SAUSAGE');
  expect(h.log).toContain('dialog:home_intro_a'); expect(h.log).toContain('chooseName');
  await h.click('door'); expect(h.log).toContain('goto:CHAPEL:');
});
test('Часовня: лупа, улика У0, выход на площадь только после брифинга', async () => { /* ... */ });
test('реплика «Что случилось, собачка?» есть в home_intro_a', () => { /* ru[ключ первой реплики] === 'Что случилось, собачка?' */ });
test('все ключи say/dialog пролога есть в ru.json/dialogs.json; хотспоты есть на картах; точки подхода проходимы', () => { /* как в старом tests/levels/harness checkMaps */ });
```

- [ ] **Step 2: Run to verify fail** — `npx vitest run tests/levels/prologue.test.ts` → FAIL.
- [ ] **Step 3: Implement** сценарии, карты (`npm run maps:build`), тексты и диалоги.
- [ ] **Step 4: Verify** — тесты PASS; в браузере пролог проходится от «Начать» до двери Часовни, катсцены пропускаются кликом, сохранение после брифинга и «Продолжить» возвращают в Часовню.
- [ ] **Step 5: Commit** — `git commit -m "feat: пролог v2 — квартира, улица, Часовня"`

---

### Task 8: Площадь и сквозная проверка

**Files:**
- Create: `src/game/levels/SQUARE.ts`, `tools/maps/square.ts`, `tests/e2e/prologue.spec.ts`
- Modify: `src/game/levels/index.ts`, `goals.ts`, `ru.json`, `dialogs.json`, `talks.json` (Сплетников, ворона, Морковкин — темы), `assets.json` (`bg_square`, жители)
- Test: `tests/levels/square.test.ts`

**Interfaces:**
- Consumes: Tasks 1–7.
- Produces: флаг `SQUARE_REACHED` (на `onEnter`, открывает карту), записка `NOTE_M1` при первом входе («Не бойся. Духов не бывает. — М.»); пробка `ITEM_CORK` у скамейки (хотспот `bench`); Морковкин (`snowman`) с репликами про нос (обмен на лампочку — план 2: здесь `onItem.ITEM_CORK` даёт заглушку «скоро», **без** выдачи предметов); Света — спрайт `sveta` с `frozenUntil: 'SVETA_THAWED'`, клик → реплика Ксюши; ёлка без звезды; выходы: `to_fair` → `FAIR`, переулок к фабрике `to_factory` (до `SLEIGH_MOVED` — реплика про сани), ворота `gate` (реплика «Ворота закрыты, сова спит»), `to_chapel` → `CHAPEL`, `to_home` → `HOME/street`.

- [ ] **Step 1: Write the failing tests**

```ts
test('первый вход: SQUARE_REACHED и записка М1 один раз', async () => { const h = harness(SQUARE); await h.enter(); await h.enter(); expect(h.log.filter(l => l === 'note:NOTE_M1')).toHaveLength(1); expect(h.state.hasFlag('SQUARE_REACHED')).toBe(true); });
test('Света замёрзшая до SVETA_THAWED', () => { /* sprite sveta: isFrozen(...) === true */ });
test('пробка берётся один раз', async () => { /* click bench ×2 → itemCount(ITEM_CORK) == 1 */ });
test('переулок к фабрике закрыт до SLEIGH_MOVED', async () => { /* click to_factory → нет goto */ });
```

`tests/e2e/prologue.spec.ts` (Playwright, `--trace off`): «Начать» → через debug-хуки пройти пролог → на площади видна записка, после её закрытия кнопка 🗺 активна, карта открывается, клик по «Фабрике» показывает причину блокировки.

- [ ] **Step 2: Run to verify fail** — `npx vitest run tests/levels/square.test.ts` → FAIL.
- [ ] **Step 3: Implement** экран площади, карту, тексты.
- [ ] **Step 4: Verify** — `npx vitest run` → всё PASS; `npm run build` → OK; `npm run e2e -- --trace off tests/e2e/prologue.spec.ts` → PASS; ручная проверка на ширине телефона 844×390 (горизонталь): кнопки 📓 и 🗺 нажимаются пальцем.
- [ ] **Step 5: Commit** — `git commit -m "feat: площадь Полночья, записка М1 и сквозной тест пролога"`

---

## Self-review (выполнено при написании)

- **Покрытие спецификации для плана 1:** районы и карта (`WORLD_MAP` §2, `GAMEPLAY` §3) — T2, T5; Блокнот (`GAMEPLAY` §8) — T4; записки (`CASE_FILE` §8, `GAMEPLAY` §11) — T3, T8; заморозка (`GAMEPLAY` §7) — T3; кукла (`ART_BIBLE` §3) — T6; пролог и Часовня (`QUESTS` пролог, акт 1) — T7; площадь — T8; сохранения (`GAMEPLAY` §15) — T1. Остальное — планы 2–5 (таблица выше).
- **Типы:** `LevelId`, `ClueId`, `NoteId`, `ItemId`, флаги определены в T1 и используются в T3–T8 с теми же именами; `notebookView`, `districtAccess`, `canOpenMap`, `pickRig`, `walkPose`, `CharacterView` определены в своих задачах.
