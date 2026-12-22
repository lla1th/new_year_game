# Экспресс: дело как цепочка — план

> **For agentic workers:** superpowers:executing-plans. Спека — `docs/superpowers/specs/2026-12-22-express-chain-design.md`.

**Goal:** пройти дело экспресса можно только по цепочке из спеки; ложные версии, мини-игры и звезда логичны.
**Architecture:** правила — чистые функции в `src/puzzles/logic`, экраны их только рисуют; тексты — `public/data/texts/ru.json`.
**Tech Stack:** TypeScript, Phaser 4, Vue 3, vitest, Playwright.

## Global Constraints
Флаги прежних нитей не переименовывать; новые: `EXPRESS_VISITS_DONE`, `EXPRESS_LINK_ALONE`. Новая улика `CLUE_HATBOX`.
Реплики на русском, в голосе персонажа. После правки экранов — `npm run maps:build`.

## Review Focus
- находки собраны в любом порядке до первого вопроса → тупика нет;
- старое сохранение с частью нитей → шаги добираются;
- обвинение невиновного до и после оправдания → одна записка, дело продолжается;
- закрыли загадку посередине → можно вернуться;
- телефон: карточки на доске читаются, лишние исчезают.

### Task 1: логика дела
Files: `src/puzzles/logic/{case,expressBoard,visits}.ts`, `src/game/data/types.ts`; tests `tests/puzzles/{case,visits}.test.ts`.
Produces: `stageOf(state): StageId`, `leadOpen(state, who)`, `VERSIONS`, `versionAgainst(state, node)`, `activeRecords(state)`,
`checkVisits(order): 'ok' | 'incomplete' | 'photo' | 'tracks' | 'grumble' | 'teapot'`.
- [ ] тест «цепочка проходится жадно из любого порядка находок» → красный → код → зелёный → коммит

### Task 2: доска, допрос, загадка «Кто когда заходил»
Files: `VerdictScreen.ts`, `EvidenceScreen.ts`, новый `visitsPage.ts`, тексты.
- [ ] тексты всех ключей существуют (тест) → код → коммит

### Task 3: сцены поезда, иней, табло, снимок, звезда
Files: `src/scenes/station/*`, `src/game/cutscenes/express.ts`, `goals.ts`, `FrostScreen.ts`, `frost.ts`, карты.
- [ ] `tests/levels/station.test.ts` обновлён → код → `maps:build` → коммит

### Task 4: проверка в браузере
- [ ] `express-play.spec.ts` проходит всю цепочку, снимки экранов на ПК и телефоне просмотрены

### Task 5: документы и задание ChatGPT
Files: `docs/fix/EXPRESS_CLUES_CHATGPT.md`, `CHATGPT_QUEUE.md`, `PUZZLES_CHATGPT.md`, `CASE_FILE.md`, `QUESTS.md`, `GAMEPLAY.md`, `DECISIONS.md`.
