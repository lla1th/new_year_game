# Как вести ChatGPT по роликам — инструкция для автора

> 10.12.2026. Порядок работы — тот же, что у вступления (`PILOT_PROMPTS.md` часть C.2, `INTRO_CHATGPT.md`). Задания на
> картинки — шесть файлов `*_CHATGPT.md` в этой папке. Здесь — что отправить ChatGPT, что приложить к каждой картинке
> и где ждать подвохов.

## 0. Короткий путь: у ChatGPT есть доступ к репозиторию

Для ChatGPT есть своя инструкция в проекте — `docs/cutscenes/CHATGPT_START.md`. В ней правила, порядок, полные пути
ко всем эталонам каждой картинки, и она сама определяет, с какой картинки продолжать (по готовым файлам в папке
ролика). Тогда ничего прикладывать не нужно. Первое сообщение в новом чате:

```
Репозиторий lla1th/new_year_game, ветка v0.0.2. Прочитай docs/cutscenes/CHATGPT_START.md и работай строго по нему.
Ролик: «<название>».
```

Дальше только «ок» или «переделай: <что не так>». Если ChatGPT не может открыть какой-то файл, он сам назовёт путь
и попросит его приложить. Всё, что ниже, — запасной ручной путь (если доступа нет) и подробности для проверки.

## 1. Общий порядок (одинаков для всех роликов)

1. **Один ролик — один новый чат.** Модель с генерацией картинок. Не смешивай ролики в одном чате: дизайн поплывёт.
2. **Первое сообщение:** приложи «постоянный пакет» ролика (§2) и вставь стартовый текст из §2. ChatGPT прочитает
   правила и нарисует картинку 1.
3. **Перед каждой следующей картинкой** приложи её эталоны (колонка «Приложить» в §2) и напиши: «ок, картинка N».
   Файлы-эталоны лежат в репозитории по путям из таблицы персонажей в задании ролика; короткие имена ниже — оттуда же
   (`intro/…` — это `docs/cutscenes/intro/…`).
4. **Проверка каждой картинки — твоя:** сравни с эталоном. Если не то — «переделай: <что не так>, сверься с <файл>».
   Не правь сам.
5. **Картинки-пары, которые делаются правкой предыдущей** (в задании так и написано «сделай её правкой картинки N»):
   приложи готовую картинку N и проси «отредактируй эту картинку», а не «нарисуй». Это важно: я смешиваю такие пары
   по маске, любой сдвиг ломает кадр.
6. **Новый чат каждые 6–8 картинок** или раньше, если дизайн поплыл: снова постоянный пакет + уже одобренные картинки,
   на которые ссылается следующая, и текст «продолжай с картинки N». Точки разрыва для каждого ролика — в §2.
7. **Сохраняй** PNG под именем из задания в папку ролика (`docs/cutscenes/<папка>/`) и коммить в `v0.0.2` — или
   просто пришли мне картинки в чат, я разложу.
8. **Брак, который надо сразу возвращать:**
   - серо-белая «шахматка» вместо прозрачного фона (ровный зелёный `#00FF00` — можно, я уберу сам);
   - буквы, цифры, надписи, пузыри, звуковые слова;
   - нарисованный иней, снег в воздухе, свечение, пар, искры, линии скорости — всё это делаю я кодом;
   - персонаж «уплыл» от листа: другие цвета одежды, лишние детали, не те пропорции;
   - JPEG вместо PNG, уменьшенный размер, зерно.

**Стартовый текст** (подставь имя файла задания, номер параграфа и папку из §2):

```
Ты рисуешь картинки-слои для мультфильма в стиле «живой комикс» к браузерной игре «Операция: Новый год».
Прочитай приложенные файлы целиком, по порядку: 1) <ЗАДАНИЕ>.md — задание на этот ролик; 2) PILOT_PROMPTS.md —
только часть A (правила, блоки [PANEL_BG]/[PANEL_CHAR], {KSYUSHA}, {SPITZ}, самопроверка, формат отчёта);
3) CUTSCENES.md — §0 и §<N> (раскадровка ролика). Работай строго по части A: одна картинка за ответ →
самопроверка → отчёт одной строкой → ждёшь моего «ок». Эталоны к каждой картинке я прикладываю перед ней,
используй их как образ, не только упоминай. Никаких букв, иней, свет и снег не рисуй — это добавит программист.
Начни с картинки 1.
```

Если у ChatGPT подключён GitHub и он может читать репозиторий `lla1th/new_year_game`, ветка `v0.0.2`, md-файлы
можно не прикладывать: «прочитай `docs/cutscenes/<ЗАДАНИЕ>.md` в ветке v0.0.2 и следуй §0». Картинки-эталоны
всё равно лучше прикладывать: так он их точно видит.

**Порядок роликов** (из-за общих картинок): Бегом к Часовне → Свет на ярмарке → Подарки Брюзгину → План Тика и Така
→ Первый выезд Пряни (берёт фон ярмарки из «Света») → Ксюша паркует сани (берёт переулок и сани из «Пряни»).

---

## 2. По роликам

Во всех роликах в постоянный пакет входят ещё два эталона манеры: `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и
`docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`, а также `PILOT_PROMPTS.md` и `CUTSCENES.md`.
Ниже они не повторяются.

### 2.1 «Бегом к Часовне» — `STREET_CHATGPT.md`, §1, папка `street/`, 13 картинок

**Постоянный пакет:** `STREET_CHATGPT.md`, `ref_ksyusha_sheet.webp`, `ref_spitz_sheet.png`, `bg_street_home_t23.png`.

| # | Картинка | Приложить |
|---|---|---|
| 1 | `s01_door_bg` | `bg_street_home_t23.png`, `intro/p1_bg.png` |
| 2 | `s01_spitz_leap` | `spitz_walk_side_sheet.png`, `spitz_assembled.png` |
| 3 | `s01_ksyusha_run_out` | `ksyusha_side_assembled.png` |
| 4 | `s02_street_wide` (3:1) | `bg_street_home_t23.png`, `intro/i01_town_top.png` |
| 5 | `s02_statues` (3 фигуры) | `nika_frozen.png`, `sveta_frozen.png`, `lekha_assembled.png` |
| 6 | `s03_spitz_nose` | `spitz_head.png`, `spitz_head_panic.png` |
| 7 | `s04_ksyusha_snap` | `ksyusha_front_assembled.png` |
| 8 | `s05_scarf_pull` | `ksyusha_side_assembled.png`, `ksyusha_walk_side_sheet.png`, `spitz_walk_side_sheet.png` |
| 9 | `s05_crow_frozen` | `crow_idle.png`, `crow_idle_sheet.png` |
| 10 | `s06_tower_base` (2:3) | `intro/i01_town_top.png`, `bg_chapel_t23.png` |
| 11 | `s06_spitz_point` | `spitz_walk_side_sheet.png` |
| 12 | `s06_ksyusha_breath` | `ksyusha_side_assembled.png` |
| 13 | `s01_ksyusha_run_away` (доработка, со спины) | `ksyusha_back_assembled.png`, `street/s01_ksyusha_run_out.png` |

**Новый чат:** после 6.
**Следи:**
- Прохожие в картинке 5 должны быть **обычных цветов**, без инея.
- У вороны на газете — полоски, а не буквы.
- Картинка 4 — сверхширокая 3:1. Если ChatGPT не умеет такой формат, пусть рисует 3:2 с пустыми краями неба и мостовой, я дотяну.

### 2.2 «Свет на ярмарке» — `FAIR_LIGHTS_CHATGPT.md`, §2, папка `fair_lights/`, 10 картинок

**Постоянный пакет:** `FAIR_LIGHTS_CHATGPT.md`, `ref_ksyusha_sheet.webp`, `bg_fair_backyard_t23.png`, `bg_fair_entrance_t23.png`.

| # | Картинка | Приложить |
|---|---|---|
| 1 | `f01_lever_wall` | `prop_lever_down.png` |
| 2 | `f02_lever_hand` | `prop_lever_up.png` |
| 3 | `f03_generator` | `anim_generator.png` |
| 4 | `f04_bulbs` | `prop_bulb_red.png`, `prop_bulb_gold.png`, `prop_bulb_blue.png` |
| 5 | `f05_backyard_wire` (3:1) | `intro/i04_fair.png`, `fair_backyard_t23_scale.webp` |
| 6 | `f06_entrance_dark` (8:3) | `fair_entrance_t23_states.webp` |
| 7 | `f07_entrance_lit` | **готовая `f06`** + `bg_fair_entrance_lit_t23.png` — «отредактируй f06» |
| 8 | `f08_nika_catch` | `nika_assembled.png`, `nika_frozen.png` |
| 9 | `f09_nika_smile` | **готовая `f08`**, `nika_assembled.png` |
| 10 | `f10_ksyusha_spitz_back` | `ksyusha_back_assembled.png`, `ref_spitz_sheet.png` |

**Новый чат:** после 5; во второй чат приложи ещё `f06` к картинке 7.
**Следи:**
- В 1–6 всё **выключено**: ни одна лампочка не горит.
- В 7 ничего не сдвинулось относительно 6. Проверь, переключая их туда-обратно: двигаться должен только свет.
- У Ксюши голые руки, без варежек.

### 2.3 «Подарки Брюзгину» — `BRYUZGIN_GIFTS_CHATGPT.md`, §5, папка `bryuzgin_gifts/`, 11 картинок

**Постоянный пакет:** `BRYUZGIN_GIFTS_CHATGPT.md`, `ref_ksyusha_sheet.webp`, `bryuzgin_head.png`, `bryuzgin_body.png`, `bg_train_dining_t23.png`.

| # | Картинка | Приложить |
|---|---|---|
| 1 | `e01_corridor` | `bg_train_corridor_t23.png` |
| 2 | `e02_trolley` | `samovarova_head.png`, `samovarova_body.png`, `samovarova_walk_side_sheet.png`, `bryuzgin_lying.webp` |
| 3 | `e03_passengers_wall` | `fifa_head.png`, `fifa_stand.png`, `plombir_head.png`, `plombir_body.png`, `ledenchik_head.png`, `ledenchik_body.png` |
| 4 | `e04_dining_table` | `express_dining_chair.webp` |
| 5 | `e05_bryuzgin_sit_frozen` | `bryuzgin_frozen.png`, `express_dining_chair.webp` |
| 6 | `e06_gifts_samovarova_fifa` | `samovarova_head.png`, `samovarova_body.png`, `fifa_head.png`, `fifa_sorry_sheet.png`, `train_watch_case.webp` |
| 7 | `e07_gifts_beloper_plombir_ledenchik` | `beloper_head.png`, `beloper_body.png`, `beloper_sing_sheet.png`, `plombir_head.png`, `plombir_body.png`, `train_slippers.webp`, `ledenchik_head.png`, `ledenchik_body.png` |
| 8 | `e08_ksyusha_cocoa` | `ksyusha_side_assembled.png`, `nika_frozen.png` (термос) |
| 9 | `e09_bryuzgin_face` | `bryuzgin_frozen.png` |
| 10 | `e10_bryuzgin_tear` | **готовая `e09`** — «отредактируй e09» |
| 11 | `e11_dining_all` (8:3) | `lekha_assembled.png`, `ref_spitz_sheet.png`, одобренные `e06` и `e07` (как образ пассажиров) |

**Новый чат:** после 5 и после 9; в третьем чате приложи `e09` к картинке 10.
**Следи:**
- В игре у пассажиров голова и тело — отдельные файлы. Прикладывай **оба**, иначе ChatGPT дорисует голову сам.
- Кетчупное пятно на рубашке Брюзгина обязательно.
- Белопер в картинке 7 — со сложенным хвостом, не веером.
- Картинка 7 — самая перегруженная: 8 эталонов. Если ChatGPT путается, раздели её: «нарисуй только Белопера», потом
  Пломбира и Леденчика. Имена файлов — `e07a_…`, `e07b_…`, `e07c_…`.

### 2.4 «План Тика и Така» — `CAGE_TRAP_CHATGPT.md`, §6, папка `cage_trap/`, 10 картинок

**Постоянный пакет:** `CAGE_TRAP_CHATGPT.md`, `ref_ksyusha_sheet.webp`, `tik.png`, `tak.png`, `bg_tower_mechanism_t23.png`.

| # | Картинка | Приложить |
|---|---|---|
| 1 | `c01_tower_bg` | `tower_mechanism_t23_scale.webp` |
| 2 | `c02_twins_peek` | `tik_shelf_sheet.png`, `tak_shelf_sheet.png` |
| 3 | `c03_plan_board` | `prop_cage_stopper.png` |
| 4 | `c04_plan_chalk` (5 рисунков мелом) | `prop_tower_cage_closed.png`, `pendulum.png`, `prop_cage_stopper.png` |
| 5 | `c05_twins_stopper` | `tik_panic_sheet.png`, `prop_cage_stopper.png` |
| 6 | `c06_ksyusha_look_up` | `ksyusha_full_loupe.png` |
| 7 | `c07_ksyusha_latch` | `ksyusha_full_loupe.png`, `ksyusha_unlatch_sheet.png` |
| 8 | `c08_latch_closeup` | `prop_tower_cage_front.png`, `prop_golden_cage_open.png`, `prop_cage_stopper.png` |
| 9 | `c09_ksyusha_hands_on_hips` | `ksyusha_caged_sheet.png`, `ksyusha_cage_react.png` |
| 10 | `c10_spitz_burst` | `ref_spitz_sheet.png`, `cage_boxes_t24_scale.webp`, `spitz_bark_sheet.png` |

**Новый чат:** после 5.
**Следи:**
- **Тик и Так различаются одним зубом:** у Така выщерблен зуб справа вверху и прищур. Проверяй на каждой картинке, где
  они есть. У обоих тонкие латунные ножки в ботиночках и ручки в перчатках.
- В картинке 4 — пять рисунков **раздельно**, на прозрачном, без букв. «Кошка» в плане должна быть узнаваемой Ксюшей
  в шапке, с нарисованными усами — в этом весь гэг.
- В 7 и 9 клетку не рисовать: её ставлю я слоями.

### 2.5 «Первый выезд Пряни» — `PRYANYA_RIDE_CHATGPT.md`, §4, папка `pryanya_ride/`, 12 картинок

**Постоянный пакет:** `PRYANYA_RIDE_CHATGPT.md`, `pryanya_head_happy.png`, `pryanya_body_happy.png`, `konditer_head.png`, `konditer_body.png`, `prop_nika_sleigh_front.png`.

| # | Картинка | Приложить |
|---|---|---|
| 1 | `r01_alley` | `bg_square_sleigh_t23.png`, `square_sleigh_t23_states.webp` |
| 2 | `r02_sleigh_side` | `prop_nika_sleigh_back.png` |
| 3 | `r03_konditer_pryanya_walk` | `konditer_walk_side_sheet.png`, `pryanya_big_sleigh_poses.png` |
| 4 | `r04_key_hands` | `item_sleigh_key.png` |
| 5 | `r05_boarding` | **готовая `r02`**, `pryanya_sleigh_sheet.png` |
| 6 | `r06_pryanya_key` | `pryanya_sleigh_sheet.png`, `item_sleigh_key.png` |
| 7 | `r07_sleigh_ride` | **готовая `r02`**, `pryanya_sleigh_sheet.png` |
| 8 | `r08_fair_guests` | `fair_guest_1_head.png`, `fair_guest_1_body.png`, `fair_guest_2_head.png`, `fair_guest_2_body.png`, `nika_assembled.png` |
| 9 | `r09_square_run` | `bg_square_tree_t23.png`, `square_tree_t23_approach.webp` |
| 10 | `r10_lamp` | `prop_sleigh_streetlamp.png` |
| 11 | `r11_pryanya_fly_drift` | — (хватает постоянного пакета) |
| 12 | `r12_tree_final` | `bg_square_tree_t23.png`, `prop_nika_sleigh_wreck.png`, `prop_sleigh_streetlamp.png` |

**Новый чат:** после 6; во втором чате приложи `r02` к картинке 7.
**Следи:**
- **У саней штурвал, а не вожжи, и никаких оленей.** ChatGPT по привычке рисует упряжку — сразу возвращай.
- Пряня маленький, примерно по колено Кондитеру.
- В картинке 12 — та же площадь и тот же ракурс, что фон игры: на этом кадре ролик переходит в игру.

### 2.6 «Ксюша паркует сани» — `SLEIGH_PARK_CHATGPT.md`, §3, папка `sleigh_park/`, 6 картинок

**Постоянный пакет:** `SLEIGH_PARK_CHATGPT.md`, `ref_ksyusha_sheet.webp`, `ref_spitz_sheet.png`, **готовые
`pryanya_ride/r01_alley.png` и `pryanya_ride/r02_sleigh_side.png`** (если ещё не нарисованы — `bg_square_sleigh_t23.png`
и `prop_nika_sleigh_front.png`).

| # | Картинка | Приложить |
|---|---|---|
| 1 | `k01_board` | `ksyusha_sleigh_drive.png` |
| 2 | `k02_key_closeup` | `item_sleigh_key.png` |
| 3 | `k03_dash` | **готовая `k01`**, `spitz_head_panic.png` |
| 4 | `k04_alley_top` | `square_sleigh_t23_states.webp` |
| 5 | `k05_sleigh_top` | **готовая `k01`** |
| 6 | `k06_parked` | **готовая `k01`** |

**Новый чат:** не нужен, ролик короткий.
**Следи:**
- Сани едут **вправо**, как в игре.
- Штурвал, а не вожжи.
- У Ксюши голые руки.
- Картинка 5 — строго вид сверху, иначе дуга по переулку будет смотреться криво.

### 2.7–2.10 Ролики финала (11.12.2026)

Задания: `STAR_TREE_CHATGPT.md` (§8, папка `star_tree/`, 9 картинок), `VASILISA_THAW_CHATGPT.md` (§9,
`vasilisa_thaw/`, 8), `MIDNIGHT_CHATGPT.md` (§10, `midnight/`, 10), `HOME_PARTY_CHATGPT.md` (§11, `home_party/`, 8).
Постоянный пакет, эталоны к каждой картинке и что проверять — в `CHATGPT_START.md` §4.7–4.10 (там же полные пути).
Короткий путь тот же, что в §0: «Прочитай docs/cutscenes/CHATGPT_START.md… Ролик: «Звезда на ёлке»».

**Следи особо:**
- «Звезда»: гирлянды и звезда выключены; в картинке 2 нет стремянки (она отдельным слоем).
- «Слёзы»: Василиса без инея и слёз; надорванное **левое** ухо.
- «Полночь»: на циферблате нет цифр, стрелки — отдельная картинка; окна в 7 тёмные.
- «Все дома»: гости должны совпасть с финальной иллюстрацией `bg_apartment_finale_t23.png` — на ней ролик кончается.
- Картинки ✎ (t06, v06, m08) — **правка** готовой картинки, не новая.

---

## 3. Когда картинки ролика готовы

Скажи мне «картинки <ролика> готовы» (или пришли их). Дальше моя часть:
1. проверю каждую картинку на брак из §1;
2. соберу ролик — так же, как вступление (`tools/cutscenes/`);
3. встрою в игру вместо движковой катсцены и прогоню тесты;
4. пришлю ролик на просмотр.

Если что-то придётся перерисовать, напишу точный текст правки для ChatGPT.
