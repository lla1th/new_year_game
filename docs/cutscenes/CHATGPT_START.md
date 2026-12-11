# Старт для ChatGPT: картинки к роликам-комиксам

> 10.12.2026. **Этот файл — для ChatGPT.** Автор пишет тебе название ролика, ты работаешь по этому файлу.
> Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`** (не `master`). Читай файлы из репозитория сам: автор их
> не прикладывает.

## 1. Кто ты и что делаешь

Ты — художник браузерного квеста «Операция: Новый год» (point-and-click, новогодняя сказка про городок Полночье,
где время замерло на 23:59). Ты рисуешь **картинки-слои для коротких мультфильмов в стиле «живой комикс»**.
Потом программист оживляет их кодом: двигает слои, камеру, добавляет иней, снег, свет, звуковые слова. Поэтому важны
точный дизайн персонажей, чистые края, прозрачный фон у персонажей и **никаких букв**.

## 2. Как начать ролик

Автор пишет: «Ролик: <название>». Тогда:
1. Найди ролик в §4 и прочитай целиком, по порядку:
   1. его задание `docs/cutscenes/<ЗАДАНИЕ>.md`;
   2. `docs/cutscenes/PILOT_PROMPTS.md` — **только часть A**: правила, блоки `[PANEL_BG]`/`[PANEL_CHAR]`, `{KSYUSHA}`, `{SPITZ}`, самопроверка, формат отчёта;
   3. `docs/cutscenes/CUTSCENES.md` — §0 и параграф ролика.
2. Открой эталоны манеры: `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и
   `docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`. Это линия, покраска и фактура для всех картинок.
3. **Узнай, с какой картинки начинать:** посмотри папку ролика в репозитории (`docs/cutscenes/<папка>/`). Картинки,
   которые там уже лежат, одобрены. Начни с первой отсутствующей. Если автор назвал номер — начни с него.
4. Ответь одной строкой: «Прочитал. Ролик <название>, начинаю с картинки N — <имя файла>». Затем рисуй.

## 3. Как рисовать каждую картинку

1. **Одна картинка за ответ.** Промпт = блок из части A `PILOT_PROMPTS.md` + английский текст картинки из задания.
2. **Перед рисованием открой все эталоны картинки** из таблицы в §4 (пути полные) и используй их как образ, а не
   только упоминай. Если какой-то файл открыть не можешь — не рисуй наугад: напиши автору точный путь и попроси
   приложить его в чат.
3. **Картинки-правки.** Если в задании сказано «сделай её правкой картинки N» (в §4 помечено ✎), открой готовую
   картинку N из папки ролика и **редактируй её**: всё остаётся на месте до пикселя, меняется только сказанное.
   Если её нет в репозитории — попроси автора приложить.
4. **После картинки** пройди самопроверку из части A и строку «Следи» ролика в §4. Хоть один пункт «нет» — переделай
   сам до показа.
5. **Отчёт** одной строкой (формат из части A), и **жди «ок»**. «Ок» — следующая картинка. Правка — переделываешь.
6. **Сохранение.** Если можешь записывать в репозиторий — клади PNG в папку ролика под именем из задания. Если не
   можешь — отдай PNG в чате с этим именем, автор сохранит сам.
7. **Если дизайн начал плыть** (обычно после 6–8 картинок) — скажи автору: «Предлагаю новый чат, продолжить с
   картинки N». В новом чате начнёшь по §2: уже готовые картинки найдёшь в папке.

**Никогда не рисуй:**
- буквы, цифры, надписи, пузыри, звуковые слова;
- иней, лёд, снег в воздухе, свечение, искры, пар, линии скорости — если в тексте картинки не сказано иначе;
- шахматку вместо прозрачности (прозрачный фон или ровный зелёный `#00FF00`).

**Отдавай только PNG**, без уменьшения и зерна. **Ничего не придумывай** сверх задания; сомневаешься — задай один вопрос.

## 4. Ролики

Порядок, если автор не сказал иначе: 4.1 → 4.10. Поздние ролики берут готовые картинки ранних.

### 4.1 «Бегом к Часовне» — `docs/cutscenes/STREET_CHATGPT.md`, §1, папка `street/`, 13 картинок

**Держи открытыми весь ролик:** `docs/cutscenes/STREET_CHATGPT.md`, `docs/refs/ref_ksyusha_sheet.webp`, `docs/refs/ref_spitz_sheet.png`, `public/assets/img/backgrounds/bg_street_home_t23.webp`.

| # | Картинка | Эталоны (открой перед рисованием) |
|---|---|---|
| 1 | `s01_door_bg` | `public/assets/img/backgrounds/bg_street_home_t23.webp`, `docs/cutscenes/intro/p1_bg.png` |
| 2 | `s01_spitz_leap` | `public/assets/img/characters/spitz_walk_side_sheet.webp`, `docs/refs/spitz_assembled.png` |
| 3 | `s01_ksyusha_run_out` | `docs/refs/ksyusha_side_assembled.png` |
| 4 | `s02_street_wide` (3:1) | `public/assets/img/backgrounds/bg_street_home_t23.webp`, `docs/cutscenes/intro/i01_town_top.png` |
| 5 | `s02_statues` (3 фигуры) | `public/assets/img/characters/nika_frozen.png`, `public/assets/img/characters/sveta_frozen.png`, `docs/refs/lekha_assembled.png` |
| 6 | `s03_spitz_nose` | `public/assets/img/characters/spitz_head.png`, `public/assets/img/characters/spitz_head_panic.png` |
| 7 | `s04_ksyusha_snap` | `docs/refs/ksyusha_front_assembled.png` |
| 8 | `s05_scarf_pull` | `docs/refs/ksyusha_side_assembled.png`, `public/assets/img/characters/ksyusha_walk_side_sheet.webp`, `public/assets/img/characters/spitz_walk_side_sheet.webp` |
| 9 | `s05_crow_frozen` | `public/assets/img/characters/crow_idle.png`, `public/assets/img/characters/crow_idle_sheet.png` |
| 10 | `s06_tower_base` (2:3) | `docs/cutscenes/intro/i01_town_top.png`, `public/assets/img/backgrounds/bg_chapel_t23.webp` |
| 11 | `s06_spitz_point` | `public/assets/img/characters/spitz_walk_side_sheet.webp` |
| 12 | `s06_ksyusha_breath` | `docs/refs/ksyusha_side_assembled.png` |
| 13 | `s01_ksyusha_run_away` (доработка, вид со спины) | `docs/refs/ksyusha_back_assembled.png`, `docs/cutscenes/street/s01_ksyusha_run_out.png` |

**Новый чат:** предложи автору после 6.
**Следи (самопроверка ролика):**
- Прохожие в картинке 5 должны быть **обычных цветов**, без инея.
- У вороны на газете — полоски, а не буквы.
- Картинка 4 — сверхширокая 3:1. Если такой формат не выходит, нарисуй 3:2 с запасом неба и мостовой по краям и скажи об этом в отчёте — программист дотянет.

### 4.2 «Свет на ярмарке» — `docs/cutscenes/FAIR_LIGHTS_CHATGPT.md`, §2, папка `fair_lights/`, 10 картинок

**Держи открытыми весь ролик:** `docs/cutscenes/FAIR_LIGHTS_CHATGPT.md`, `docs/refs/ref_ksyusha_sheet.webp`, `public/assets/img/backgrounds/bg_fair_backyard_t23.png`, `public/assets/img/backgrounds/bg_fair_entrance_t23.png`.

| # | Картинка | Эталоны (открой перед рисованием) |
|---|---|---|
| 1 | `f01_lever_wall` | `public/assets/img/props/prop_lever_down.png` |
| 2 | `f02_lever_hand` | `public/assets/img/props/prop_lever_up.png` |
| 3 | `f03_generator` | `public/assets/img/props/anim_generator.png` |
| 4 | `f04_bulbs` | `public/assets/img/props/prop_bulb_red.png`, `public/assets/img/props/prop_bulb_gold.png`, `public/assets/img/props/prop_bulb_blue.png` |
| 5 | `f05_backyard_wire` (3:1) | `docs/cutscenes/intro/i04_fair.png`, `docs/refs/fair_backyard_t23_scale.webp` |
| 6 | `f06_entrance_dark` (8:3) | `docs/refs/fair_entrance_t23_states.webp` |
| 7 | `f07_entrance_lit` | ✎ **правка** готовой `docs/cutscenes/fair_lights/f06_entrance_dark.png`; свет — по `public/assets/img/backgrounds/bg_fair_entrance_lit_t23.png` |
| 8 | `f08_nika_catch` | `docs/refs/nika_assembled.png`, `public/assets/img/characters/nika_frozen.png` |
| 9 | `f09_nika_smile` | готовая `docs/cutscenes/fair_lights/f08_nika_catch.png` (тот же ракурс), `docs/refs/nika_assembled.png` |
| 10 | `f10_ksyusha_spitz_back` | `docs/refs/ksyusha_back_assembled.png`, `docs/refs/ref_spitz_sheet.png` |

**Новый чат:** предложи автору после 5.
**Следи (самопроверка ролика):**
- В 1–6 всё **выключено**: ни одна лампочка не горит.
- В 7 ничего не сдвинулось относительно 6: те же предметы на тех же местах, меняется только свет.
- У Ксюши голые руки, без варежек.

### 4.3 «Подарки Брюзгину» — `docs/cutscenes/BRYUZGIN_GIFTS_CHATGPT.md`, §5, папка `bryuzgin_gifts/`, 11 картинок

**Держи открытыми весь ролик:** `docs/cutscenes/BRYUZGIN_GIFTS_CHATGPT.md`, `docs/refs/ref_ksyusha_sheet.webp`, `public/assets/img/characters/bryuzgin_head.png`, `public/assets/img/characters/bryuzgin_body.png`, `public/assets/img/backgrounds/bg_train_dining_t23.webp`.

| # | Картинка | Эталоны (открой перед рисованием) |
|---|---|---|
| 1 | `e01_corridor` | `public/assets/img/backgrounds/bg_train_corridor_t23.webp` |
| 2 | `e02_trolley` | `public/assets/img/characters/samovarova_head.png`, `public/assets/img/characters/samovarova_body.png`, `public/assets/img/characters/samovarova_walk_side_sheet.webp`, `public/assets/img/characters/bryuzgin_lying.webp` |
| 3 | `e03_passengers_wall` | `public/assets/img/characters/fifa_head.png`, `public/assets/img/characters/fifa_stand.png`, `public/assets/img/characters/plombir_head.png`, `public/assets/img/characters/plombir_body.png`, `public/assets/img/characters/ledenchik_head.png`, `public/assets/img/characters/ledenchik_body.png` |
| 4 | `e04_dining_table` | `public/assets/img/props/express_dining_chair.webp` |
| 5 | `e05_bryuzgin_sit_frozen` | `public/assets/img/characters/bryuzgin_frozen.png`, `public/assets/img/props/express_dining_chair.webp` |
| 6 | `e06_gifts_samovarova_fifa` | `public/assets/img/characters/samovarova_head.png`, `public/assets/img/characters/samovarova_body.png`, `public/assets/img/characters/fifa_head.png`, `public/assets/img/characters/fifa_sorry_sheet.webp`, `public/assets/img/props/train_watch_case.webp` |
| 7 | `e07_gifts_beloper_plombir_ledenchik` | `public/assets/img/characters/beloper_head.png`, `public/assets/img/characters/beloper_body.png`, `public/assets/img/characters/beloper_sing_sheet.png`, `public/assets/img/characters/plombir_head.png`, `public/assets/img/characters/plombir_body.png`, `public/assets/img/props/train_slippers.webp`, `public/assets/img/characters/ledenchik_head.png`, `public/assets/img/characters/ledenchik_body.png` |
| 8 | `e08_ksyusha_cocoa` | `docs/refs/ksyusha_side_assembled.png`, `public/assets/img/characters/nika_frozen.png` (термос) |
| 9 | `e09_bryuzgin_face` | `public/assets/img/characters/bryuzgin_frozen.png` |
| 10 | `e10_bryuzgin_tear` | ✎ **правка** готовой `docs/cutscenes/bryuzgin_gifts/e09_bryuzgin_face.png` |
| 11 | `e11_dining_all` (8:3) | `docs/refs/lekha_assembled.png`, `docs/refs/ref_spitz_sheet.png`, готовые `docs/cutscenes/bryuzgin_gifts/e06_gifts_samovarova_fifa.png` и `docs/cutscenes/bryuzgin_gifts/e07_gifts_beloper_plombir_ledenchik.png` (как образ пассажиров) |

**Новый чат:** предложи автору после 5 и после 9.
**Следи (самопроверка ролика):**
- В игре у пассажиров голова и тело — отдельные файлы. Открывай **оба** и собирай персонажа целиком, голову не придумывай.
- Кетчупное пятно на рубашке Брюзгина обязательно.
- Белопер в картинке 7 — со сложенным хвостом, не веером.
- Картинка 7 — самая перегруженная: три персонажа и 8 эталонов. Если не получается чисто — предложи автору разделить её
  на три картинки по одному персонажу: `e07a_beloper.png`, `e07b_plombir.png`, `e07c_ledenchik.png`.

### 4.4 «План Тика и Така» — `docs/cutscenes/CAGE_TRAP_CHATGPT.md`, §6, папка `cage_trap/`, 10 картинок

**Держи открытыми весь ролик:** `docs/cutscenes/CAGE_TRAP_CHATGPT.md`, `docs/refs/ref_ksyusha_sheet.webp`, `public/assets/img/characters/tik.png`, `public/assets/img/characters/tak.png`, `public/assets/img/backgrounds/bg_tower_mechanism_t23.webp`.

| # | Картинка | Эталоны (открой перед рисованием) |
|---|---|---|
| 1 | `c01_tower_bg` | `docs/refs/tower_mechanism_t23_scale.webp` |
| 2 | `c02_twins_peek` | `public/assets/img/characters/tik_shelf_sheet.webp`, `public/assets/img/characters/tak_shelf_sheet.webp` |
| 3 | `c03_plan_board` | `public/assets/img/props/prop_cage_stopper.png` |
| 4 | `c04_plan_chalk` (5 рисунков мелом) | `public/assets/img/props/prop_tower_cage_closed.webp`, `public/assets/img/characters/pendulum.png`, `public/assets/img/props/prop_cage_stopper.png` |
| 5 | `c05_twins_stopper` | `public/assets/img/characters/tik_panic_sheet.png`, `public/assets/img/props/prop_cage_stopper.png` |
| 6 | `c06_ksyusha_look_up` | `public/assets/img/characters/ksyusha_full_loupe.png` |
| 7 | `c07_ksyusha_latch` | `public/assets/img/characters/ksyusha_full_loupe.png`, `public/assets/img/characters/ksyusha_unlatch_sheet.png` |
| 8 | `c08_latch_closeup` | `public/assets/img/props/prop_tower_cage_front.webp`, `public/assets/img/props/prop_golden_cage_open.webp`, `public/assets/img/props/prop_cage_stopper.png` |
| 9 | `c09_ksyusha_hands_on_hips` | `public/assets/img/characters/ksyusha_caged_sheet.webp`, `public/assets/img/characters/ksyusha_cage_react.png` |
| 10 | `c10_spitz_burst` | `docs/refs/ref_spitz_sheet.png`, `docs/refs/cage_boxes_t24_scale.webp`, `public/assets/img/characters/spitz_bark_sheet.png` |

**Новый чат:** предложи автору после 5.
**Следи (самопроверка ролика):**
- **Тик и Так различаются одним зубом:** у Така выщерблен зуб справа вверху и прищур. Проверяй на каждой картинке, где
  они есть. У обоих тонкие латунные ножки в ботиночках и ручки в перчатках.
- В картинке 4 — пять рисунков **раздельно**, на прозрачном, без букв. «Кошка» в плане должна быть узнаваемой Ксюшей
  в шапке, с нарисованными усами — в этом весь гэг.
- В 7 и 9 клетку не рисуй: её ставит программист слоями.

### 4.5 «Первый выезд Пряни» — `docs/cutscenes/PRYANYA_RIDE_CHATGPT.md`, §4, папка `pryanya_ride/`, 12 картинок

**Держи открытыми весь ролик:** `docs/cutscenes/PRYANYA_RIDE_CHATGPT.md`, `public/assets/img/characters/pryanya_head_happy.png`, `public/assets/img/characters/pryanya_body_happy.png`, `public/assets/img/characters/konditer_head.png`, `public/assets/img/characters/konditer_body.png`, `public/assets/img/props/prop_nika_sleigh_front.webp`.

| # | Картинка | Эталоны (открой перед рисованием) |
|---|---|---|
| 1 | `r01_alley` | `public/assets/img/backgrounds/bg_square_sleigh_t23.webp`, `docs/refs/square_sleigh_t23_states.webp` |
| 2 | `r02_sleigh_side` | `public/assets/img/props/prop_nika_sleigh_back.webp` |
| 3 | `r03_konditer_pryanya_walk` | `public/assets/img/characters/konditer_walk_side_sheet.webp`, `public/assets/img/characters/pryanya_big_sleigh_poses.webp` |
| 4 | `r04_key_hands` | `public/assets/img/items/inventory/item_sleigh_key.png` |
| 5 | `r05_boarding` | готовая `docs/cutscenes/pryanya_ride/r02_sleigh_side.png` (те же сани), `public/assets/img/characters/pryanya_sleigh_sheet.png` |
| 6 | `r06_pryanya_key` | `public/assets/img/characters/pryanya_sleigh_sheet.png`, `public/assets/img/items/inventory/item_sleigh_key.png` |
| 7 | `r07_sleigh_ride` | готовая `docs/cutscenes/pryanya_ride/r02_sleigh_side.png` (те же сани), `public/assets/img/characters/pryanya_sleigh_sheet.png` |
| 8 | `r08_fair_guests` | `public/assets/img/characters/fair_guest_1_head.png`, `public/assets/img/characters/fair_guest_1_body.png`, `public/assets/img/characters/fair_guest_2_head.png`, `public/assets/img/characters/fair_guest_2_body.png`, `docs/refs/nika_assembled.png` |
| 9 | `r09_square_run` | `public/assets/img/backgrounds/bg_square_tree_t23.webp`, `docs/refs/square_tree_t23_approach.webp` |
| 10 | `r10_lamp` | `public/assets/img/props/prop_sleigh_streetlamp.png` |
| 11 | `r11_pryanya_fly_drift` | — (хватает файлов ролика) |
| 12 | `r12_tree_final` | `public/assets/img/backgrounds/bg_square_tree_t23.webp`, `public/assets/img/props/prop_nika_sleigh_wreck.webp`, `public/assets/img/props/prop_sleigh_streetlamp.png` |

**Новый чат:** предложи автору после 6.
**Следи (самопроверка ролика):**
- **У саней штурвал, а не вожжи, и никаких оленей или лошадей.** Сани едут сами.
- Пряня маленький, примерно по колено Кондитеру.
- В картинке 12 — та же площадь и тот же ракурс, что фон игры: на этом кадре ролик переходит в игру.

### 4.6 «Ксюша паркует сани» — `docs/cutscenes/SLEIGH_PARK_CHATGPT.md`, §3, папка `sleigh_park/`, 6 картинок

**Держи открытыми весь ролик:** `docs/cutscenes/SLEIGH_PARK_CHATGPT.md`, `docs/refs/ref_ksyusha_sheet.webp`, `docs/refs/ref_spitz_sheet.png`, **готовые
`docs/cutscenes/pryanya_ride/r01_alley.png` и `docs/cutscenes/pryanya_ride/r02_sleigh_side.png`** (если ещё не нарисованы — `public/assets/img/backgrounds/bg_square_sleigh_t23.webp`
и `public/assets/img/props/prop_nika_sleigh_front.webp`).

| # | Картинка | Эталоны (открой перед рисованием) |
|---|---|---|
| 1 | `k01_board` | `public/assets/img/characters/ksyusha_sleigh_drive.png` |
| 2 | `k02_key_closeup` | `public/assets/img/items/inventory/item_sleigh_key.png` |
| 3 | `k03_dash` | готовая `docs/cutscenes/sleigh_park/k01_board.png` (те же сани и герои), `public/assets/img/characters/spitz_head_panic.png` |
| 4 | `k04_alley_top` | `docs/refs/square_sleigh_t23_states.webp` |
| 5 | `k05_sleigh_top` | готовая `docs/cutscenes/sleigh_park/k01_board.png` (те же сани и герои) |
| 6 | `k06_parked` | готовая `docs/cutscenes/sleigh_park/k01_board.png` (те же сани и герои) |

**Новый чат:** не нужен, ролик короткий.
**Следи (самопроверка ролика):**
- Сани едут **вправо**, как в игре.
- Штурвал, а не вожжи.
- У Ксюши голые руки.
- Картинка 5 — строго вид сверху, иначе дуга по переулку будет смотреться криво.

### 4.7 «Звезда на ёлке» — `docs/cutscenes/STAR_TREE_CHATGPT.md`, §8, папка `star_tree/`, 9 картинок

**Держи открытыми весь ролик:** `docs/cutscenes/STAR_TREE_CHATGPT.md`, `docs/refs/ref_ksyusha_sheet.webp`, `docs/refs/ref_spitz_sheet.png`, `docs/refs/sveta_assembled.png`, `public/assets/img/backgrounds/bg_square_tree_t23.webp`.

| # | Картинка | Эталоны (открой перед рисованием) |
|---|---|---|
| 1 | `t01_tree_tall` (2:3) | `public/assets/img/backgrounds/bg_square_tree_t23.webp`, `docs/refs/square_tree_t23_approach.webp`, `public/assets/img/props/prop_stepladder.webp` |
| 2 | `t02_ksyusha_climb` | `public/assets/img/characters/ksyusha_ladder_climb.png`, `public/assets/img/items/ITEM_STAR.png` |
| 3 | `t03_spitz_worry` | `docs/refs/spitz_assembled.png`, `public/assets/img/characters/spitz_head_panic.png` |
| 4 | `t04_treetop` | готовая `docs/cutscenes/star_tree/t01_tree_tall.png` |
| 5 | `t05_hand_star` | `public/assets/img/items/ITEM_STAR.png`, `public/assets/img/props/prop_tree_star_lit.png` |
| 6 | `t06_treetop_star` | ✎ **правка** готовой `docs/cutscenes/star_tree/t04_treetop.png` |
| 7 | `t07_sveta_clap` | `docs/refs/sveta_assembled.png`, `public/assets/img/characters/sveta_head_delight.png` |
| 8 | `t08_ksyusha_proud` | `docs/refs/ksyusha_front_assembled.png` |
| 9 | `t09_square_final` | `public/assets/img/backgrounds/bg_square_tree_t23.webp`, готовые `t02`, `t03`, `t07` |

**Новый чат:** предложи автору после 5.
**Следи (самопроверка ролика):**
- Гирлянды и звезда **выключены** на всех картинках: свет добавит программист.
- В картинке 2 **нет стремянки**: только Ксюша и звезда, руки и ноги — как на ступенях.
- В 6 ничего не сдвинулось относительно 4, добавлена только звезда.
- Картинка 9 — тот же ракурс, что фон игры: на ней ролик переходит в игру.

### 4.8 «Слёзы Ксюши» — `docs/cutscenes/VASILISA_THAW_CHATGPT.md`, §9, папка `vasilisa_thaw/`, 8 картинок

**Держи открытыми весь ролик:** `docs/cutscenes/VASILISA_THAW_CHATGPT.md`, `docs/refs/ref_ksyusha_sheet.webp`, `docs/refs/ref_vasilisa_sheet.png`, `docs/refs/ref_spitz_sheet.png`, `public/assets/img/backgrounds/bg_cave_t23.webp`.

| # | Картинка | Эталоны (открой перед рисованием) |
|---|---|---|
| 1 | `v01_cave_plaid` | `public/assets/img/backgrounds/bg_cave_t23.webp`, `docs/refs/cave_t23_states.webp` |
| 2 | `v02_vasilisa_curled` | `public/assets/img/characters/vasilisa_curled.png` |
| 3 | `v03_ksyusha_kneel` | `docs/refs/ksyusha_side_assembled.png` |
| 4 | `v04_hug_close` | `public/assets/img/characters/vasilisa_in_arms_sheet.webp` |
| 5 | `v05_cat_face` | `public/assets/img/characters/vasilisa_cry_smile_sheet.png` |
| 6 | `v06_cat_eyes_open` | ✎ **правка** готовой `docs/cutscenes/vasilisa_thaw/v05_cat_face.png` |
| 7 | `v07_spitz_teary` | `docs/refs/spitz_assembled.png` |
| 8 | `v08_cave_final` | `public/assets/img/backgrounds/bg_cave_t23.webp`, `docs/refs/cave_t23_states.webp` |

**Новый чат:** не нужен, но если дизайн кошки поплыл — после 5.
**Следи (самопроверка ролика):**
- **Без инея, льда и слёз**: замерзание, таяние и слезу делает программист.
- У Василисы надорван кончик **левого** уха и жёлто-зелёные глаза — на каждой картинке.
- Настроение тихое и нежное, без комедии.

### 4.9 «Полночь» — `docs/cutscenes/MIDNIGHT_CHATGPT.md`, §10, папка `midnight/`, 10 картинок

**Держи открытыми весь ролик:** `docs/cutscenes/MIDNIGHT_CHATGPT.md`, `docs/refs/ref_ksyusha_sheet.webp`, `docs/refs/ref_spitz_sheet.png`, `docs/refs/ref_vasilisa_sheet.png`, `public/assets/img/backgrounds/bg_tower_mechanism_t23.webp`.

| # | Картинка | Эталоны (открой перед рисованием) |
|---|---|---|
| 1 | `m01_mechanism` | `docs/refs/tower_mechanism_t23_scale.webp`, `docs/refs/gears_t24_scale.webp` |
| 2 | `m02_parts` (3 предмета раздельно) | `public/assets/img/items/PART_SPRING.png`, `public/assets/img/items/PART_GEAR.png`, `public/assets/img/items/PART_HANDS.png` |
| 3 | `m03_ksyusha_insert` | `public/assets/img/characters/ksyusha_full_use.png` |
| 4 | `m04_wind_key` | `docs/refs/spitz_assembled.png`, `docs/refs/ref_vasilisa_sheet.png` |
| 5 | `m05_clock_face` | `public/assets/img/backgrounds/bg_tower_mechanism_t23.webp` |
| 6 | `m06_clock_hands` | `public/assets/img/items/PART_HANDS.png`, готовая `docs/cutscenes/midnight/m05_clock_face.png` |
| 7 | `m07_town_window` | `docs/cutscenes/intro/i01_town_top.png`, `public/assets/img/backgrounds/bg_square_midnight_t23.webp` |
| 8 | `m08_town_window_lit` | ✎ **правка** готовой `docs/cutscenes/midnight/m07_town_window.png` |
| 9 | `m09_friends_run` (3 персонажа) | `docs/refs/nika_assembled.png`, `docs/refs/lekha_assembled.png`, `docs/refs/sveta_assembled.png` |
| 10 | `m10_ksyusha_laugh` | `docs/refs/ksyusha_front_assembled.png`, `docs/refs/spitz_assembled.png` |

**Новый чат:** предложи автору после 6.
**Следи (самопроверка ролика):**
- На циферблате **нет цифр**, только черточки; стрелки — отдельной картинкой 6, на 5 их нет.
- В картинке 7 все окна **тёмные**; в 8 ничего не сдвинулось, только зажёгся свет.
- Салют и снег не рисуй.

### 4.10 «Все дома» — `docs/cutscenes/HOME_PARTY_CHATGPT.md`, §11, папка `home_party/`, 9 картинок

**Держи открытыми весь ролик:** `docs/cutscenes/HOME_PARTY_CHATGPT.md`, `public/assets/img/backgrounds/bg_apartment_t23.webp` (пустая квартира), `docs/refs/ref_ksyusha_sheet.webp`. Старую иллюстрацию `bg_apartment_finale_t23.png` как образ гостей **не бери**: персонажи там устарели. Лёха — **детектив** (фетровая шляпа, тренч), как на `docs/cutscenes/home_party/h07_friends_toast.png`.

| # | Картинка | Эталоны (открой перед рисованием) |
|---|---|---|
| 1 | `h01_street_home` (8:3) | `public/assets/img/backgrounds/bg_street_home_t23.webp`, `docs/refs/street_home_t23_scale.webp` |
| 2 | `h02_procession` (силуэты) | `docs/refs/story_silhouettes_gifts_preview.webp`, `docs/cutscenes/intro/i05_shadow_play.png` |
| 3 | `h03_fifa_ornament` | `public/assets/img/characters/fifa_head.png`, `public/assets/img/characters/fifa_stand.png` |
| 4 | `h04_bryuzgin_cocoa` | `public/assets/img/characters/bryuzgin_head.png`, `public/assets/img/characters/bryuzgin_body.png` |
| 5 | `h05_pryanya_gift` | `public/assets/img/characters/pryanya_head_happy.png`, `public/assets/img/characters/pryanya_body_happy.png` |
| 6 | `h06_snail_table` | `public/assets/img/characters/snail_head.png`, `public/assets/img/characters/snail_body.webp`, `docs/refs/chapel_snail_flower_preview.webp` |
| 7 | `h07_friends_toast` | `docs/refs/nika_assembled.png`, `docs/refs/sveta_assembled.png`, Лёха-детектив — `docs/cutscenes/midnight/m09_friends_run.png` |
| 9 | `h09_party_final` (16:9, ✎ правка `bg_apartment_t23.png`) | `public/assets/img/backgrounds/bg_apartment_t23.webp`, все эталоны гостей из таблицы задания, одобренные `docs/cutscenes/home_party/h03…h08`, `docs/cutscenes/home_party/h07_friends_toast.png` (Лёха) |
| 8 | `h08_spitz_vasilisa` | `docs/refs/ref_spitz_sheet.png`, `docs/refs/ref_vasilisa_sheet.png`, `public/assets/img/characters/vasilisa_curled.png` |

**Новый чат:** предложи автору после 4.
**Следи (самопроверка ролика):**
- Внешность и одежда гостей — по эталонам из таблицы задания и одобренным `h03…h08`; Лёха — детектив.
- Картинка 9: комната — как `bg_apartment_t23.png` до пикселя, 16:9; все десять героев целиком, группой, а не в шеренгу.
- Голова и тело гостей — отдельные файлы: открывай оба.
- Картинка 2 — только чёрные силуэты без деталей, но каждого гостя узнать по контуру.

---

## 5. Когда ролик готов

Напиши автору: «Ролик <название>: все картинки готовы и одобрены, список: …». Дальше работает программист.
Если автор передаёт правку от программиста — исправь только сказанное, остальное не трогай.
