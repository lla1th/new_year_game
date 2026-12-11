# Ролик «Первый выезд Пряни» — задание для ChatGPT (все картинки)

> 10.12.2026. Статус: **[APPROVED]** сюжет (автор: «пиши задание на ролик „Первый выезд Пряни“»), картинки — в работе.
> Раскадровка — `CUTSCENES.md` §4. Правила, блоки промптов и самопроверка — часть A файла `PILOT_PROMPTS.md`;
> здесь они не повторяются. Файл ролика — `public/assets/video/pryanya_ride.mp4` (≈35 с).

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`** (не `master`: там этих файлов нет). Только читать, ничего не менять.

**Прочитай целиком, по порядку:**
1. этот файл;
2. `docs/cutscenes/PILOT_PROMPTS.md` — **только часть A** (правила, блоки `[PANEL_BG]`/`[PANEL_CHAR]`, самопроверка,
   формат отчёта). Картинки части B уже нарисованы, их не повторяй;
3. `docs/cutscenes/CUTSCENES.md` — §0 (общие правила) и §4 (раскадровка этого ролика).

**Не читай** `docs/archive/` (устарело) и не бери задания на картинки из других документов.

**Как работать.** Строго по части A `PILOT_PROMPTS.md`: одна картинка за ответ → самопроверка → отчёт → ждёшь «ок».
Порядок — по номерам, 1 → 12. Каждый эталон из строки «Эталоны» **открой из репозитория и используй как образ**, а не
только упоминай. Ко всем картинкам дополнительно — эталоны манеры: `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и
`docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.

**Куда класть.** Если можешь записывать в репозиторий — в `docs/cutscenes/pryanya_ride/` под именем из задания. Если
нет — отдай PNG в чате с этим именем, автор сохранит сам.

**Сюжет одной фразой.** Пряня — пряничный человечек, рабочий пряничной фабрики. Пять лет он мечтал прокатиться на
санях и даже бастовал. Кондитер, его начальник, наконец вручает ему ключ от саней. Пряня, не помня себя от счастья,
мчится по городу, машет всем, бросив штурвал, — и врезается во фонарь у большой ёлки. Пряня вылетает в сугроб, но
выбирается целым и счастливым: «С первым выездом меня!». Настроение — восторг и добрая комедия-катастрофа, никто не
пострадал.

**Сани едут сами — без оленей и лошадей.** Их заводят ключом с бубенчиком, правят **штурвалом** спереди, вожжей нет.

**Персонажи и предметы из игры** (дизайн менять нельзя, ракурс и поза — новые). У персонажей тело и голова в игре —
отдельные файлы: **открывай оба** и собирай персонажа целиком.

| Метка | Эталоны | Описание для промпта |
|---|---|---|
| `{PRYANYA}` | `public/assets/img/characters/pryanya_head_happy.png`, `pryanya_head.png`, `pryanya_body_happy.png`, `pryanya_big_sleigh_poses.png`, `pryanya_sleigh_sheet.png` | `Pryanya, a small gingerbread man, a gingerbread factory worker: warm golden-brown baked gingerbread body with a slightly rough cookie texture, a round head with a white icing swirl on top like a curl, white icing eyebrows and a white icing smile, big glossy dark eyes, white icing zigzag trim at his wrists and ankles, a few round icing buttons on the chest; short chunky arms and legs. He is about knee-high to an adult` |
| `{KONDITER}` | `public/assets/img/characters/konditer_head.png`, `konditer_body.png`, `konditer_walk_side_sheet.png` | `the Konditer, chief confectioner of the gingerbread factory: a plump, kind, fussy man with a tall white chef's hat, wavy brown hair, a big curled brown moustache, rosy cheeks, a dark green shirt with rolled-up sleeves, a cream apron dusted with flour, brown trousers and brown boots. In this film his hands are FREE — no papers` |
| сани Ники | `public/assets/img/props/prop_nika_sleigh_front.webp`, `prop_nika_sleigh_back.png`, `prop_nika_sleigh_wreck.png`, `docs/refs/square_sleigh_t23_states.webp` | `a small fairy-tale self-driving sleigh made of polished caramel-brown wood with carved spiral scrolls at the front and back, cream icing-like trim along the sides, a padded brown leather seat, a small wooden ship's steering wheel on a post at the front, a few wrapped presents behind the seat, curved steel runners` |
| ключ | `public/assets/img/items/inventory/item_sleigh_key.png` | `an old brass key with an ornate bow and a little brass jingle bell hanging from it` |
| фонарь | `public/assets/img/props/prop_sleigh_streetlamp.png` | `a tall slim black cast-iron street lamp with a curled bracket arm and a glass lantern glowing warm yellow` |

**Места — те же, что в игре:** переулок с санями `public/assets/img/backgrounds/bg_square_sleigh_t23.webp` (пекарня
слева, арка фабрики в глубине, каменная стенка справа), площадь с ёлкой `public/assets/img/backgrounds/bg_square_tree_t23.webp`,
вход ярмарки со светом `public/assets/img/backgrounds/bg_fair_entrance_lit_t23.png`.

---

## Картинки 1–12

Звуковые слова («ВЖУХ!», «БУМ!», «ПЛЮХ»), пузыри с сердечком и «!», снежная пыль, искры, осколки стекла и линии
скорости Claude делает кодом — **не рисуй их**, если не сказано. Букв нет.

### Кадры 1–4 — переулок

**1. `r01_alley.png`** — `[PANEL_BG]`. Эталон: `bg_square_sleigh_t23.png` — **тот же переулок, тот же ракурс**.
```
The same snowy cobblestone alley as the reference: the bakery with a striped awning and cakes in the window on the
left, the arch of the gingerbread factory in the depth, the stone wall with a lantern and fir trees on the right,
garlands, warm windows, deep blue starry sky. The alley is EMPTY: no sleigh, no people. Sleigh-runner tracks in the
snow.
```

**2. `r02_sleigh_side.png`** — `[PANEL_CHAR]`. Эталоны: `prop_nika_sleigh_front.png`, `prop_nika_sleigh_back.png`.
```
Nika's sleigh (see the table) alone, empty, clean side view facing left (the steering wheel on the left), the whole
sleigh from the tip of the front scroll to the back of the runners, standing level on an invisible ground line.
No snow, no shadow.
```

**3. `r03_konditer_pryanya_walk.png`** — `[PANEL_CHAR]` + `{KONDITER}` + `{PRYANYA}`. Эталоны: `konditer_walk_side_sheet.png`, `pryanya_big_sleigh_poses.png`.
```
{KONDITER} and {PRYANYA} walking side by side, 3/4 view toward the viewer and to the left. The Konditer strides
proudly with empty hands, one hand resting on the little gingerbread man's shoulder, a warm fatherly smile.
{PRYANYA} trots beside him on tiptoe, hands clasped at his chest, looking up at the Konditer with huge shining eyes,
unable to believe his luck. Both full body, feet on one ground line.
```

**4. `r04_key_hands.png`** — `[PANEL_CHAR]`. Эталоны: `konditer_body.png`, `pryanya_body_happy.png`, `item_sleigh_key.png`.
```
Extreme close-up of two hands: a big plump human hand in a rolled-up dark green sleeve, flour on the fingers,
solemnly laying the brass sleigh key with its little jingle bell into a small open gingerbread palm with white icing
zigzag trim at the wrist, held up from below. The key shines. Only the two hands and forearms, centered.
```

**5. `r05_boarding.png`** — `[PANEL_CHAR]` + `{KONDITER}` + `{PRYANYA}` + сани. Эталоны: картинка 2, `pryanya_sleigh_sheet.png`, `konditer_body.png`.
```
The same sleigh as image 2 (side view facing left). {PRYANYA} scrambles up onto the seat, one leg kicking in the air,
stretching to reach the steering wheel with one hand; {KONDITER} stands behind the sleigh, bending, giving him a
boost with both hands under his bottom, cheeks puffed with effort, smiling. Full sleigh and both characters visible.
```

**6. `r06_pryanya_key.png`** — `[PANEL_CHAR]` + `{PRYANYA}`. Эталоны: `pryanya_head_happy.png`, `pryanya_sleigh_sheet.png`.
```
Close-up of {PRYANYA} from the chest up, sitting, 3/4 view facing left, both little hands turning the brass key
(with its jingle bell) in a lock just below the steering wheel at the bottom left of the frame. One eye squeezed
tight shut, the other eye peeking open, the icing smile pressed into a nervous excited line.
```

### Кадр 5 — поездка (страница из трёх панелей)

**7. `r07_sleigh_ride.png`** — `[PANEL_CHAR]` + `{PRYANYA}` + сани. Эталоны: картинка 2, `pryanya_sleigh_sheet.png`.
```
The same sleigh, side view facing left, racing at full speed, tilted slightly forward. {PRYANYA} sits on the seat,
having let go of the steering wheel completely, waving at people with BOTH arms high in the air, mouth wide open in a
joyful shout, eyes squeezed into happy arcs. The presents behind the seat bouncing up. No motion lines, no snow spray.
```

**8. `r08_fair_guests.png`** — `[PANEL_CHAR]`, **формат 3:2 горизонтальный, 1536×1024**. Эталоны:
`public/assets/img/characters/fair_guest_1_body.png`, `fair_guest_1_head.png`, `fair_guest_2_body.png`,
`fair_guest_2_head.png`, `docs/refs/nika_assembled.png`.
**Три отдельные фигуры, не касаются друг друга.**
```
Three separate cheerful winter fair guests on a fully transparent background, front view, standing, each waving
happily with a raised mug of cocoa toward something passing in front of them: left and center — the two fair guests
from the reference images (same designs); right — {NIKA}: a young woman with long wavy brown hair, a cream pompom
beanie, a red scarf, a dark green coat with cream fur trim and a beige apron with cocoa-mug patterns, laughing and
waving her red thermos. Feet on one ground line.
```

### Кадры 6–9 — площадь у ёлки

**9. `r09_square_run.png`** — `[PANEL_BG]`. Эталоны: `bg_square_tree_t23.png`, `docs/refs/square_tree_t23_approach.webp`.
```
The same town square with the big decorated Christmas tree on a round stone base as the reference, but seen from a
low camera right behind and slightly beside a racing sleigh (sleigh not drawn), looking along its path: the square
rushes toward the viewer, the big tree on the left of the frame, and straight ahead on the right a tall slim black
street lamp standing on the cobblestones (the lamp is NOT drawn — it is added as a separate layer; leave a clear spot
for it right of center). Snowy houses with warm windows around, deep blue starry sky. No people.
```

**10. `r10_lamp.png`** — `[PANEL_CHAR]`. Эталон: `prop_sleigh_streetlamp.png`.
**Два фонаря на одной картинке, не касаются друг друга.**
```
Two separate drawings of the same tall slim black cast-iron street lamp on a fully transparent background, side by
side: left — standing straight, the glass lantern glowing warm yellow; right — the same lamp after a crash, the post
bent in the middle at an angle, the lantern hanging askew with its glass cracked, the light still flickering weakly.
```

**11. `r11_pryanya_fly_drift.png`** — `[PANEL_CHAR]` + `{PRYANYA}`. Эталоны: `pryanya_body_happy.png`, `pryanya_head_happy.png`.
**Две позы на одной картинке, не касаются друг друга.**
```
Two separate drawings of {PRYANYA} on a fully transparent background:
left — flying through the air after being thrown from a sleigh, tumbling, arms and legs spread wide like a starfish,
mouth open in a surprised "whoa!", a few crumbs flying off;
right — a round mound of fresh snow (a snowdrift) with {PRYANYA} stuck in it head first, upside down: only his
gingerbread legs and bottom stick out of the top of the drift, the legs kicking happily in the air.
```

**12. `r12_tree_final.png`** — `[PANEL_BG]`. Эталоны: `bg_square_tree_t23.png`, `prop_nika_sleigh_wreck.png`, `prop_sleigh_streetlamp.png`.
**Стоп-кадр ролика: та же площадь и тот же ракурс, что фон игры** — после ролика игра продолжается на этом экране.
```
The same town square with the big Christmas tree as the reference, exactly the same composition and camera. To the
right of the tree: the tall black street lamp bent in the middle, its lantern askew and cracked; next to it Nika's
sleigh lying on its side in the snow, a present fallen out; a round snowdrift with a dent in it. {PRYANYA} sits in the
snow in front of the drift, covered in snow crumbs, legs stretched out, a huge happy grin up to his ears, waving.
From the left, {KONDITER} runs toward him, arms out, worried face, chef's hat slipping. Warm windows, starry sky.
```

---

## Как Claude соберёт ролик (для автора)

| Кадр §4 | Картинки |
|---|---|
| 1 Выходят из арки | 1 + 2 у стены справа + 3 (идут из глубины) |
| 2 Ключ | 4 на размытом 1, сердечко — кодом |
| 3 Подсаживает | 1 + 5 |
| 4 Ключ в замке | 6, «ДЗЫНЬ!» и дрожь — кодом |
| 5 Поездка, 3 панели | (а) 7 вылетает из 1, Кондитер из 3 машет вслед; (б) 7 на фоне ярмарки `fair_lights/f07` + гости из 8; (в) 7 наклоном на один полоз |
| 6 Впереди фонарь | 9 + левый фонарь из 10 растёт навстречу, «!» — кодом |
| 7 Удар | 9 → правый фонарь из 10, Пряня из 11 (слева) по дуге, «БУМ!» — кодом |
| 8 Сугроб | правая поза из 11, пауза, ножки дрыгают |
| 9 Стоп-кадр | 12 — совпадает с экраном ёлки в игре |

Изменения раскадровки: «вожжи» → **штурвал** (у саней Ники штурвал); добавлены пустые сани (2), гости ярмарки (8),
фонарь целый и погнутый (10) и финальный кадр экрана ёлки (12) — итого 12 картинок вместо 9.
