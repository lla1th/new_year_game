# Ролик «Звезда на ёлке» — задание для ChatGPT (все картинки)

> 11.12.2026. Статус: **[PROPOSED]** сюжет (автор: «напиши сценарий, когда Ксюша приносит звезду на ёлку»), картинки
> ждут правки автора. Раскадровка — `CUTSCENES.md` §8. Правила, блоки промптов и самопроверка — часть A файла
> `PILOT_PROMPTS.md`; здесь они не повторяются. Файл ролика — `public/assets/video/star_tree.mp4` (≈22 с).

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`** (не `master`: там этих файлов нет). Только читать, ничего не менять.

**Прочитай целиком, по порядку:**
1. этот файл;
2. `docs/cutscenes/PILOT_PROMPTS.md` — **только часть A** (правила, блоки `[PANEL_BG]`/`[PANEL_CHAR]`, `{KSYUSHA}`,
   `{SPITZ}`, самопроверка, формат отчёта). Картинки части B уже нарисованы, их не повторяй;
3. `docs/cutscenes/CUTSCENES.md` — §0 (общие правила) и §8 (раскадровка этого ролика).

**Не читай** `docs/archive/` (устарело) и не бери задания на картинки из других документов.

**Как работать.** Строго по части A `PILOT_PROMPTS.md`: одна картинка за ответ → самопроверка → отчёт → ждёшь «ок».
Порядок — по номерам, 1 → 9. Каждый эталон из строки «Эталоны» **открой из репозитория и используй как образ**, а не
только упоминай. Ко всем картинкам дополнительно — эталоны манеры: `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и
`docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.

**Куда класть.** Если можешь записывать в репозиторий — в `docs/cutscenes/star_tree/` под именем из задания. Если
нет — отдай PNG в чате с этим именем, автор сохранит сам.

**Сюжет одной фразой.** Главная ёлка Полночья стоит без звезды: её стащила обезьянка Фифа. Ксюша вернула звезду,
подруга Света (она украшала ёлку и замёрзла, когда остановилось время) оттаяла и уступила Ксюше стремянку. Ксюша
поднимается на самый верх и надевает звезду на шпиль — звезда вспыхивает, и площадь впервые за всю игру наполняется
тёплым светом. Первый по-настоящему праздничный момент: торжественно, радостно, немного волнительно (высоко!).

**Гирлянды и звезда на всех картинках выключены.** Свечение, лучи, волну света по гирляндам, снег делает программист.

**Персонажи и предметы из игры** (дизайн менять нельзя, ракурс и поза — новые):

| Метка | Эталоны | Описание для промпта |
|---|---|---|
| `{KSYUSHA}` | `docs/refs/ref_ksyusha_sheet.webp`, `public/assets/img/characters/ksyusha_ladder_climb.png`, `public/assets/img/characters/ksyusha_ladder_hang.png` | см. `PILOT_PROMPTS.md` §A.4. **Без варежек: руки голые** |
| `{SPITZ}` | `docs/refs/ref_spitz_sheet.png`, `docs/refs/spitz_assembled.png` | см. `PILOT_PROMPTS.md` §A.4 |
| `{SVETA}` | `docs/refs/sveta_assembled.png`, `public/assets/img/characters/sveta_head_delight.png` | `a young woman with shoulder-length wavy chestnut-brown hair, warm brown eyes, a long plum-purple winter coat with a fluffy grey fur collar and a red bow at the waist, dark tights, brown fur-trimmed winter boots, a canvas tote bag with Christmas ornaments` |
| звезда | `public/assets/img/items/ITEM_STAR.png`, `public/assets/img/props/prop_tree_star_lit.png` | `a big five-pointed golden Christmas tree topper star with a short hollow tube at the bottom to slip onto the tree spire` |
| стремянка | `public/assets/img/props/prop_stepladder.webp` | `a tall old wooden stepladder painted red-brown` |

**Место — то же, что в игре:** `public/assets/img/backgrounds/bg_square_tree_t23.webp` (ёлка на круглом каменном
бортике посреди площади), `docs/refs/square_tree_t23_approach.webp`.

---

## Картинки 1–9

Звуковые слова, пузыри, свечение звезды, огоньки гирлянд, снег делает программист — **не рисуй их**. Букв нет.

### Кадр 1 — ёлка во весь рост

**1. `t01_tree_tall.png`** — `[PANEL_BG]`, **вертикальная 2:3**. Эталоны: `bg_square_tree_t23.png`, `square_tree_t23_approach.webp`.
```
The same big Christmas tree as the reference, on its round snowy stone border in the middle of the cobblestone
square, seen from low at the foot of the tree looking up the whole height of the tree to the empty spire at the very
top against the starry night sky. The tree is decorated with red and gold baubles and golden bead garlands, all
lights OFF, no star on top. A tall old red-brown wooden stepladder leans against the tree, reaching about two thirds
up. Snow on the branches and on the stone border. Vertical 2:3. No people, no animals.
```

### Кадр 2 — подъём

**2. `t02_ksyusha_climb.png`** — `[PANEL_CHAR]` + `{KSYUSHA}`. Эталоны: `ksyusha_ladder_climb.png`, `ref_ksyusha_sheet.webp`, `ITEM_STAR.png`.
```
{KSYUSHA} seen from behind and slightly from the side, climbing a ladder: one foot on a higher rung, the other
pushing off, her left bare hand gripping a rung above her head, her right arm held out to the side carefully holding
a big golden five-pointed star. Her head turned slightly so her profile and cat-ear beanie are visible. Draw ONLY the
character and the star, NO ladder (the ladder is a separate layer): the hands and feet are posed exactly as if on
the rungs of a ladder.
```

**3. `t03_spitz_worry.png`** — `[PANEL_CHAR]` + `{SPITZ}`. Эталоны: `ref_spitz_sheet.png`, `spitz_assembled.png`, `public/assets/img/characters/spitz_head_panic.png`.
```
{SPITZ} sitting on the ground, looking straight up, front paws pressed together under his chin, worried and excited
at the same time: big shiny eyes, ears up, tail tucked, the cap with the bell slightly tilted back.
```

### Кадр 3 — верхушка

**4. `t04_treetop.png`** — `[PANEL_BG]`. Эталоны: картинка 1, `bg_square_tree_t23.png`.
```
Close-up of the very top of the same Christmas tree: the last snowy branches with a few red and gold baubles and a
golden bead garland, the bare pointed green spire at the top against the deep blue starry night sky, the roofs and
lit chimneys of the town far below. No star yet. Lights OFF. Keep empty sky above and at the sides.
```

**5. `t05_hand_star.png`** — `[PANEL_CHAR]`. Эталоны: `ref_ksyusha_sheet.webp`, `ITEM_STAR.png`, `prop_tree_star_lit.png`.
```
Close-up of {KSYUSHA}'s bare right hand and forearm (the cuff of a dark brown puffer jacket sleeve visible), coming
from the bottom of the image and reaching up, holding a big golden five-pointed Christmas tree topper star by its
lower part, the hollow tube at the bottom of the star pointing down. Only the hand, forearm and star; cut at the
bottom edge of the image.
```

**6. `t06_treetop_star.png`** — ✎ **правка картинки 4**. Эталоны: готовая картинка 4, `ITEM_STAR.png`.
```
Edit the attached image: keep everything exactly in place to the pixel, only add the same big golden five-pointed
star firmly sitting on the top of the spire. The star is not glowing yet: lights OFF.
```

### Кадр 5 — реакции

**7. `t07_sveta_clap.png`** — `[PANEL_CHAR]` + `{SVETA}`. Эталоны: `sveta_assembled.png`, `sveta_head_delight.png`.
```
{SVETA} sitting on a low stone border (draw no border: she sits on an invisible edge, legs down), looking up with
pure delight, clapping her hands near her face, eyes shining, a wide happy open-mouth smile. Her tote bag with
ornaments on her lap.
```

**8. `t08_ksyusha_proud.png`** — `[PANEL_CHAR]` + `{KSYUSHA}`. Эталоны: `ref_ksyusha_sheet.webp`, `docs/refs/ksyusha_front_assembled.png`.
```
{KSYUSHA}, head and shoulders close-up, 3/4 view looking up and slightly to the side at something bright above her,
a soft amazed happy smile, eyes wide and sparkling, a strand of copper hair across her cheek. The image is cut at the
chest. Warm golden light falls on her face from above.
```

### Кадр 6 — общий план, переход в игру

**9. `t09_square_final.png`** — `[PANEL_BG]`, **но с персонажами**. Эталоны: `bg_square_tree_t23.png`, картинки 2, 3, 7.
```
Exactly the same view, framing and camera angle as the reference game background bg_square_tree_t23 (the big
Christmas tree on its round stone border in the middle of the square, the houses around). The tree garlands are OFF.
A red-brown wooden stepladder stands against the front of the tree, a little left of the trunk. {KSYUSHA} stands
just right of the foot of the stepladder, looking up at the treetop, small happy smile. {SVETA} sits on the stone
border at the far left of the tree, looking up and clapping. {SPITZ} sits next to Ksyusha, wagging. Characters small, at the same scale as characters in
the game. Same night lighting as the reference.
```

---

## Как Claude соберёт ролик (для автора)

| Кадр §8 | Картинки |
|---|---|
| 1 Ёлка во весь рост | 1, камера снизу вверх; Свету сажает на бортик кодом (картинка 7 мелко) |
| 2 Подъём | 1 + стремянка-слой + 2 по ступеням вверх, 3 внизу с «!» |
| 3 Верхушка | 4 + 5 тянется вверх, щёлк — смена на 6 |
| 4 Звезда загорается | 6 + свет, лучи, волна по гирляндам — кодом |
| 5 Реакции | страница: 7, 3 (подпрыгивает кодом), 8 |
| 6 Общий план | 9, огни гирлянд и звезда загораются кодом; затем игра |

Если в игре Света сидит не там, где на картинке 9, Claude сверит с `tree.ts` при сборке и попросит правку.
