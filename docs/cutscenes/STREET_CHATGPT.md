# Ролик «Бегом к Часовне» — задание для ChatGPT (все картинки)

> 10.12.2026. Статус: **[APPROVED]** сюжет (автор: «пиши задание на ролик „Бегом к Часовне“»), картинки — в работе.
> Раскадровка — `CUTSCENES.md` §1. Правила, блоки промптов и самопроверка — часть A файла `PILOT_PROMPTS.md`;
> здесь они не повторяются. Файл ролика — `public/assets/video/street.mp4` (≈25 с).

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`** (не `master`: там этих файлов нет). Только читать, ничего не менять.

**Прочитай целиком, по порядку:**
1. этот файл;
2. `docs/cutscenes/PILOT_PROMPTS.md` — **только часть A** (правила, блоки `[PANEL_BG]`/`[PANEL_CHAR]`, `{KSYUSHA}`,
   `{SPITZ}`, самопроверка, формат отчёта). Картинки части B уже нарисованы, их не повторяй;
3. `docs/cutscenes/CUTSCENES.md` — §0 (общие правила) и §1 (раскадровка этого ролика).

**Не читай** `docs/archive/` (устарело) и не бери задания на картинки из других документов.

**Как работать.** Строго по части A `PILOT_PROMPTS.md`: одна картинка за ответ → самопроверка → отчёт → ждёшь «ок».
Порядок — по номерам, 1 → 12. Каждый эталон из строки «Эталоны» **открой из репозитория и используй как образ**, а не
только упоминай. Ко всем картинкам дополнительно — эталоны манеры: `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и
`docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.

**Куда класть.** Если можешь записывать в репозиторий — в `docs/cutscenes/street/` под именем из задания. Если нет —
отдай PNG в чате с этим именем, автор сохранит сам.

**Сюжет одной фразой.** Без одной минуты полночь время в городке Полночье остановилось. Ксюша и маленький шпиц —
хранитель Часов — выбегают из дома и видят, что замерло всё: снег висит в воздухе, прохожие застыли, как статуи.
Шпиц в панике тащит Ксюшу к Часовне у подножия Часовой башни. Настроение — тревожное, но смешное и сказочное, не
страшное.

**Главное правило ролика: замершие прохожие нарисованы обычными, живыми цветами.** Иней, голубой оттенок и блики
льда Claude кладёт кодом поверх — **не рисуй иней, лёд, сосульки и синеву на замерших**. Снежинки в воздухе тоже
кодом — **не рисуй падающий или висящий снег** (снег на крышах и земле рисуй).

**Персонажи и предметы из игры** (дизайн менять нельзя, ракурс и поза — новые):

| Метка | Эталоны | Описание для промпта |
|---|---|---|
| `{KSYUSHA}` | `docs/refs/ref_ksyusha_sheet.webp`, `docs/refs/ksyusha_side_assembled.png`, `public/assets/img/characters/ksyusha_walk_side_sheet.webp` | см. `PILOT_PROMPTS.md` §A.4 |
| `{SPITZ}` | `docs/refs/ref_spitz_sheet.png`, `docs/refs/spitz_assembled.png`, `public/assets/img/characters/spitz_walk_side_sheet.webp`, `public/assets/img/characters/spitz_head_panic.png` | см. `PILOT_PROMPTS.md` §A.4 (красная шапочка с золотым бубенчиком — обязательно) |
| `{CROW}` | `public/assets/img/characters/crow_idle.png`, `public/assets/img/characters/crow_idle_sheet.png` | `the town crow, a scruffy dark grey-black cartoon crow with ruffled head feathers, a big grey beak, round curious eyes, clutching a rolled newspaper under one wing` |

**Город — тот же, что в игре и во вступлении:** `public/assets/img/backgrounds/bg_street_home_t23.webp` (улица у дома
Ксюши с Часовой башней в конце), `public/assets/img/backgrounds/bg_chapel_t23.webp` (Часовня внутри),
`docs/cutscenes/intro/i01_town_top.png` (город сверху, башня с аркой внизу). Дом Ксюши — каменный домик с
деревянной арочной дверью, гирляндами и фонарём слева на улице.

---

## Картинки 1–12

Звуковые слова («ВЖУХ!»), пузыри «?» и «!», стрелки, снег в воздухе, иней на замерших, пар изо рта и движение
камеры Claude делает кодом — **не рисуй их**. Букв и цифр нигде нет (на газете вороны — только серые полоски вместо
текста).

### Кадр 1 — дверь распахивается

**1. `s01_door_bg.png`** — `[PANEL_BG]`. Эталоны: `bg_street_home_t23.png` (та же дверь снаружи), `docs/cutscenes/intro/p1_bg.png` (дом Ксюши внутри).
```
The small cozy entrance hall of Ksyusha's stone cottage seen from inside, looking out through the wide-open arched
wooden front door: a coat hook with a hanging bag, a doormat, a little shelf with a candle, warm lamp light inside.
Through the open door — the snowy cobblestone street at night with glowing windows and garlands of the houses
opposite, cold blue night light pouring in across the floor. The doorway fills the center of the frame. No people,
no animals. No falling snow.
```

**2. `s01_spitz_leap.png`** — `[PANEL_CHAR]` + `{SPITZ}`. Эталоны: `ref_spitz_sheet.png`, `spitz_walk_side_sheet.png`.
```
{SPITZ} in mid-leap toward the viewer and slightly to the right, all four paws off the ground, front paws stretched
forward, ears flapping back, tail streaming, eyes wide with panic, mouth open. The cap is pressed back by the wind,
the bell flying.
```

**3. `s01_ksyusha_run_out.png`** — `[PANEL_CHAR]` + `{KSYUSHA}`. Эталоны: `ref_ksyusha_sheet.webp`, `ksyusha_side_assembled.png`.
```
{KSYUSHA}, full body, running out of a doorway toward the viewer at a slight angle (3/4 view facing right), one leg
stepping forward, one hand still tying the end of her scarf on the run, the other hand swinging. Hurried, a bit
puzzled face, mouth open as if calling "wait!". Hair flying back.
```

### Кадр 2 — замёрзшая улица

**4. `s02_street_wide.png`** — `[PANEL_BG]`, **формат 3:1 сверхширокий, 2304×768** (камера едет вдоль улицы слева
направо). Эталоны: `bg_street_home_t23.png`, `docs/cutscenes/intro/i01_town_top.png`.
```
A very wide panoramic view along the same snowy cobblestone street of the fairy-tale town at night, the camera at
eye height: on the left — Ksyusha's stone cottage with the arched wooden door and a street lamp, then a row of
crooked snow-capped houses with warm glowing windows, garlands across the street, a small snowy hill with a sled
track in the middle of the frame, a shop with a striped awning, and on the far right at the end of the street the
tall Clock Tower with its big glowing clock face above a stone archway. Deep blue starry sky. The street is EMPTY:
no people, no animals. Everything is unnaturally still: no smoke from chimneys, no falling snow.
```

**5. `s02_statues.png`** — `[PANEL_CHAR]` (прозрачный фон), **формат 3:2 горизонтальный, 1536×1024**.
Эталоны: стиль жителей — `public/assets/img/characters/nika_frozen.png`, `public/assets/img/characters/sveta_frozen.png`, `docs/refs/lekha_assembled.png`.
**Три отдельные фигуры на одной картинке, не касаются друг друга**, между ними прозрачный промежуток не меньше
60 px; Claude разрежет и расставит по улице. Все трое — **застыли посреди движения**, живыми цветами, без инея.
```
Three separate frozen-in-motion townsfolk on a fully transparent background, in the same comic cartoon style as the
game characters, funny exaggerated silhouettes, caught in the middle of an action like a paused movie:
1 (left): a tall skinny street sweeper in a long padded coat, a big fur hat with ear flaps and a long scarf, sweeping
   snow with a twig broom in a big wide swing, the broom raised high, a puff of kicked-up snow frozen at the broom
   tip, one leg lifted, cheeks puffed.
2 (center): a little boy in a pompom hat and a puffy jacket on a small wooden sled, the sled caught in mid-air after
   jumping off a bump (draw the sled and boy floating, nothing under them), the boy with arms up and mouth open in a
   happy scream, scarf ends sticking straight back.
3 (right): a round plump auntie in a long coat and a knitted shawl balancing on one leg after slipping on ice, the
   other leg kicked up, one arm windmilling, the other arm holding a tall cake box with a ribbon high above her head
   to save it, eyes squeezed shut.
No ground, no snow under them, no shadows, no frost, no ice.
```

### Кадр 3 — нос шпица и снежинка

**6. `s03_spitz_nose.png`** — `[PANEL_CHAR]` + `{SPITZ}`. Эталоны: `ref_spitz_sheet.png`, `spitz_head.png`, `spitz_head_panic.png`.
```
Extreme close-up of {SPITZ}'s head and fluffy chest, side profile facing right, the nose stretched forward as if
sniffing or poking something tiny right in front of the nose. Eyes wide and round, crossed slightly as he stares at
the tip of his own nose, ears perked up, the cap with the bell tilted. Nothing in front of the nose (the snowflake
is added in code). The head fills most of the image.
```

### Кадр 4 — Ксюша щёлкает пальцами

**7. `s04_ksyusha_snap.png`** — `[PANEL_CHAR]` + `{KSYUSHA}`. Эталоны: `ref_ksyusha_sheet.webp`, `docs/refs/ksyusha_front_assembled.png`.
```
Close-up of {KSYUSHA} from the waist up, 3/4 view facing right, leaning forward, snapping her fingers right in front
of her (her hand raised at eye level on the right side of the image, fingers just snapped). Her face — puzzled and a
little worried, one eyebrow raised, lips pursed, looking at someone in front of her (not drawn).
```

### Кадр 5 — бег (страница из трёх панелей)

**8. `s05_scarf_pull.png`** — `[PANEL_CHAR]` + `{KSYUSHA}` + `{SPITZ}`. Эталоны: `ksyusha_side_assembled.png`, `ksyusha_walk_side_sheet.png`, `spitz_walk_side_sheet.png`.
```
{SPITZ} and {KSYUSHA}, both full body, side view facing right, running. The spitz runs ahead, low to the ground,
paws scrabbling, holding the fringed end of Ksyusha's long pink-red scarf in his teeth and pulling hard, the scarf
stretched taut between them. Ksyusha runs after him, leaning forward, one hand holding her beanie on her head,
the other arm swinging, a "whoa, slow down!" face. Ksyusha's whole body and the spitz's whole body are visible.
```

**9. `s05_crow_frozen.png`** — `[PANEL_CHAR]` + `{CROW}`. Эталоны: `crow_idle.png`, `crow_idle_sheet.png`.
```
{CROW} frozen in mid-flight, wings spread wide, seen from slightly below, as if hanging in the air: beak open in a
caw, a rolled newspaper slipping out from under the wing, a few loose feathers frozen in the air next to it. The
newspaper has only grey lines instead of text. No frost, no ice.
```

### Кадр 6 — Часовня у подножия башни

**10. `s06_tower_base.png`** — `[PANEL_BG]`, **формат 2:3 вертикальный, 1024×1536** (камера едет снизу вверх по
башне и обратно). Эталоны: `docs/cutscenes/intro/i01_town_top.png` (та же башня), `bg_street_home_t23.png` (башня в
конце улицы), `bg_chapel_t23.png` (Часовня внутри: та же дверь).
```
Low-angle view looking up at the tall stone Clock Tower of the fairy-tale town at night, the same tower as the
reference. At the bottom of the frame — the snowy little square at the foot of the tower and the small Chapel built
into its base: an arched heavy wooden door with brass bands, a lantern beside it, a garland over the door, two snowy
steps. Above, the tower rises up through the frame to the huge round glowing clock face near the top, its hands
pointing to one minute before twelve (the minute hand just left of 12, the hour hand at 12). Deep blue starry sky.
No people, no animals, no falling snow.
```

**11. `s06_spitz_point.png`** — `[PANEL_CHAR]` + `{SPITZ}`. Эталоны: `ref_spitz_sheet.png`, `spitz_walk_side_sheet.png`.
```
{SPITZ}, full body, standing at a door (not drawn) after a hard stop, side view facing right but the head turned
back over his shoulder toward the viewer, one front paw raised and pointing to the right, urgent "come on, here!"
face, eyebrows up, mouth open in a bark.
```

**12. `s06_ksyusha_breath.png`** — `[PANEL_CHAR]` + `{KSYUSHA}`. Эталоны: `ref_ksyusha_sheet.webp`, `ksyusha_side_assembled.png`.
```
{KSYUSHA}, full body, side view facing right, stopped after running, bent forward with both hands on her knees,
catching her breath, beanie slightly askew, scarf hanging down, looking up and forward with determination and a tired
half-smile. No breath vapor (added in code).
```

---

### Доработка 1 — Ксюша убегает в дверь (картинка 13)

**13. `s01_ksyusha_run_away.png`** — `[PANEL_CHAR]` + `{KSYUSHA}`. Эталоны: `docs/refs/ksyusha_back_assembled.png`,
`docs/refs/ref_ksyusha_sheet.webp`, `docs/cutscenes/street/s01_ksyusha_run_out.png` (та же Ксюша, та же одежда).
В кадре 1 Ксюша выбегает из прихожей **в дверь, от зрителя**. Картинка 3 смотрит на зрителя, поэтому в этом движении
Ксюша выглядит бегущей спиной вперёд. Нужна поза со спины.
```
{KSYUSHA}, full body, seen from BEHIND in 3/4 (her back to the viewer, the face hidden, only a bit of cheek and the
cat-ear beanie visible), running away from the viewer into the depth and slightly to the right, mid-stride: one leg
pushing off with the sole of the cream sneaker visible to us, the other leg stepping forward, arms swinging, leaning
forward. Long wavy copper hair and the ends of the pink-red scarf flying back toward the viewer. Same outfit as
image 3: dark brown puffer jacket, grey cuffed jeans, cream sneakers.
```

---

## Как Claude соберёт ролик (для автора)

| Кадр §1 | Картинки |
|---|---|
| 1 Дверь распахивается | 1 + 2 (вылетает) + 13 (следом, со спины) |
| 2 Улица, камера едет | 4 + фигуры из 5, иней и висящий снег — кодом |
| 3 Нос и снежинка | 6 на размытом 4, снежинка — кодом, тычок — сдвигом слоя |
| 4 Щелчок пальцами | 7 + мальчишка из 5 сбоку, пузырь «?» — кодом |
| 5 Бег, три панели | (а) 8 на 4; (б) 8 под аркой башни из 4 со статуями из 5; (в) 9 над головами, шпиц из 8 пригибается |
| 6 Часовня | 10 (камера вверх к циферблату и вниз) + 11 + 12, пузырь «!» и стрелка — кодом |
