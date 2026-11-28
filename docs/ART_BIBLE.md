# ART BIBLE — рисовка, промпты для ChatGPT, список картинок

> Версия 2 (28.11.2026). Заменяет `docs/archive/ART_BIBLE.md` и `docs/archive/ASSET_REQUIREMENTS.md`.
> Статусы: **[APPROVED]** — решил автор; **[PROPOSED]** — предложение Claude.
> Картинки и анимации автор делает **через ChatGPT**. [APPROVED]

---

## 0. Коротко: как работать

1. **Сначала тест стиля** (§4.1): одна картинка площади. Если стиль понравился, сохрани её как **эталон стиля** `style_ref.png`.
2. **Потом листы персонажей** (§4.2): Ксюша, шпиц, Василиса, Мудрая улитка. Каждый сохрани как эталон.
3. **Дальше всё остальное**, и к каждой генерации прикладывай эталоны: `style_ref.png` всегда, плюс лист персонажа,
   если он в кадре. Без эталонов ChatGPT каждый раз рисует немного по-другому, и игра «поплывёт».
4. Готовые файлы кладёшь по путям из §6. Пока файла нет, игра рисует цветную заглушку, так что можно подменять по одному.

---

## 1. Стиль

**Мультфильмы 1930-х в мягкой диснеевской подаче.** [APPROVED: ориентир — Cuphead + Disney]

- **Линия:** толстый тёмный контур тушью, чуть неровный, «от руки».
- **Формы:** округлые, мягкие, «резиновые» руки и ноги у зверей и жителей, белые перчатки у некоторых персонажей,
  большие глаза-«пирожки» (чёрный зрачок с вырезом) у зверей.
- **Ксюша и подруги** — люди, а не «резиновые» зверушки: пропорции диснеевских героинь (голова ≈ 1/5 роста), большие
  выразительные глаза, но узнаваемые черты. [PROPOSED]
- **Цвет:** приглушённые акварельно-гуашевые фоны, тёплая желтоватая бумага, лёгкое **зерно плёнки** и **виньетка**.
  Персонажи ярче и контрастнее фона, чтобы их было видно.
- **Свет:** зимняя ночь, холодные синие тени и тёплые янтарные окна, фонари, гирлянды.
- **Настроение:** уютно, смешно, сказочно. Не жутко, даже тёмный лес и пещера. [APPROVED]

> **Важно про промпты:** в промптах ниже стиль описан словами («1930s rubber hose cartoon…»), без названий чужих игр и
> студий. ChatGPT так лучше держит стиль и не копирует конкретную игру. [PROPOSED]

### 1.1 Палитра [PROPOSED]

| Роль | Цвет | HEX |
|---|---|---|
| Бумага, снег на свету | тёплый крем | `#F3E9D2` |
| Ночное небо | глубокий синий | `#1E2A4A` |
| Тени | холодный синий | `#3B5378` |
| Огни, окна | янтарь | `#F2A541` |
| Праздничный красный | клюква | `#B8323C` |
| Хвоя | ёлочный зелёный | `#2F6B4F` |
| Украшения | старое золото | `#D4A537` |
| Контур | тушь | `#1A1414` |
| **Иней** (замёрзшие) | ледяной голубой | `#BFE3F2` |

### 1.2 Замёрзшие персонажи — без отдельных картинок [PROPOSED]

Замёрзшего персонажа **не рисуем отдельно**: игра накладывает на обычный спрайт голубой оттенок `#BFE3F2`, иней
и неподвижность. Так экономим половину картинок, а игрок сразу отличает замёрзших от живых.
Исключение: Василиса в пещере (своя поза, §4.2).

### 1.3 Камера и композиция [PROPOSED — важное изменение]

- **Вид сбоку с лёгкой перспективой**, как в Deponia и Darkestville Castle, а **не изометрия**, как было в v1.
  Причины: так рисуют квесты, которые вы любите; ChatGPT куда стабильнее рисует фронтальные сцены, чем изометрию;
  персонажам хватит ходьбы влево-вправо (левая — зеркало правой), а это вдвое меньше кадров.
- **Пол** (где ходит Ксюша) — нижние ~40% кадра. Горизонт и здания — середина. Небо — верх.
- **Нижние 180 px** — без важных объектов: там инвентарь и диалоги.
- **Фон без персонажей** и без предметов, которые можно взять или которые меняются (ключ, звезда, лампочка).
  Их рисуем отдельно на прозрачном фоне и кладём поверх.

---

## 2. Технические требования (для кода)

| Тип | Размер | Формат | Примечание |
|---|---|---|---|
| Фон экрана | 1920×1080 | WebP q85 (или PNG) | Без персонажей и меняющихся предметов |
| Крупный план (головоломка) | 1920×1080 | WebP / PNG | |
| Спрайт персонажа | высота ≈ 360 px (Ксюша), остальные — по росту | PNG с прозрачностью | **Ноги — нижний край, по центру** |
| Предмет на сцене | по месту | PNG с прозрачностью | |
| Портрет для диалога | 256×256 | PNG | Голова и плечи, нейтральное лицо + 1 эмоция |
| Иконка предмета | 128×128 | PNG с прозрачностью | |
| Курсоры | 32×32 | PNG | |
| Кадры анимации | все кадры одного размера | PNG-лист или Aseprite | `public/assets/README.md` → «Анимации» |

**Про размеры у ChatGPT** (насколько я знаю; проверь у себя): он отдаёт картинки 1536×1024 (3:2), 1024×1024 или
1024×1536, а не 16:9. Для фона: генерируй 1536×1024 → обрежь по высоте до 1536×864 → увеличь до 1920×1080
(Photopea / любой редактор). Поэтому важное в кадре держи **по центру по вертикали**, а сверху и снизу оставляй запас.

**Прозрачный фон:** проси в промпте `transparent background`. Если ChatGPT не даст прозрачность, генерируй на ровном
однотонном фоне (`plain flat light-grey background`) и вырезай фон (Photopea → Magic Wand, или remove.bg).

**Имена файлов:** `snake_case`, латиница, как в §6.

---

## 3. Анимация: что реально сделать через ChatGPT

Честно: я не уверен, что ChatGPT стабильно нарисует ровный цикл ходьбы, где все кадры одного персонажа совпадают.
Обычно кадры немного «плывут». Поэтому план такой: [PROPOSED]

| Кто | Как анимируем |
|---|---|
| **Ксюша** | Попробовать лист ходьбы вправо из 6 кадров (§4.2, промпт K3). Не вышло ровно → 2–3 кадра (шаг-шаг) + «пружинистое» покачивание в коде, как в мультиках 30-х. Это смотрится стильно |
| **Шпиц** | То же: лист бега из 4 кадров или 2 кадра + подпрыгивание |
| **Жители и подруги** | 2 кадра «дыхания» (поза A / поза B, слегка присели) + покачивание в коде. Отдельная поза для разговора — по желанию |
| **Предметы, гирлянды, огни** | Анимирует код: мерцание, подпрыгивание, свечение |

Сначала **проверь лист ходьбы Ксюши** (это первый риск). Если ChatGPT не справится, сразу берём запасной вариант.

---

## 4. Промпты

Промпт = **общий блок стиля** + **описание конкретной картинки**. Общий блок копируй в начало каждого запроса.
Промпты на английском: так модель точнее понимает детали. Писать ChatGPT по-русски вокруг промпта можно.

### Общий блок стиля (вставлять всегда)

```
STYLE: 1930s rubber hose cartoon combined with the warmth of classic hand-drawn animated feature films.
Thick slightly wobbly black ink outlines, soft rounded shapes, expressive big eyes, watercolor-and-gouache painted
backgrounds on warm cream paper, subtle film grain and soft vignette. Cozy, funny, fairy-tale winter night mood.
Palette: deep night blue, cold blue shadows, warm amber window light, cranberry red, pine green, old gold, cream snow.
Not scary, not gritty. No text, no letters, no watermark.
```

Если приложил эталон стиля, добавь: `Match the style of the attached reference image exactly.`

### 4.1 Тест стиля — площадь (сделать первым)

```
[STYLE BLOCK]
Side-view point-and-click adventure game background, slight perspective, landscape 3:2.
A small fairy-tale winter town square at 23:59 on New Year's Eve, time has stopped: snowflakes hang motionless in the air,
chimney smoke frozen as solid columns. A huge decorated Christmas tree in the center WITHOUT a star on top.
Cozy crooked little shops with warm glowing windows, garlands, a clock tower in the background showing 11:59.
Snowy cobblestone floor occupying the lower 40% of the image, empty and walkable. No characters.
Keep important details in the vertical middle; leave calm space at the top and bottom.
```

Понравилось → сохрани как `style_ref.png` (в репозиторий не обязательно, это рабочий эталон).

### 4.2 Листы персонажей (эталоны, в игру не входят)

**K1. Ксюша — лист персонажа.** Можно приложить своё фото Ксюши как референс лица и волос (фото в репозиторий не кладём). [APPROVED: внешность из DECISIONS 23.11]

```
[STYLE BLOCK]
Character model sheet of a young woman, the heroine of a cartoon adventure game, full body, three views side by side:
front, 3/4 right, right side profile. Same character in every view, consistent proportions, plain light background.
Appearance: long straight copper-red hair below the shoulders with a center part, warm brown eyes, expressive dark eyebrows,
fair skin, soft features, a slight mischievous smile. Black knitted beanie with little cat ears, pink scarf, pearl choker
peeking out, short black fluffy fur coat, wide grey-blue jeans, white sneakers. Classic animated-feature heroine
proportions (head about 1/5 of height), human, not rubber hose limbs. Kind, ironic, loves animals.
```

**K2. Ксюша — позы для игры** (каждую отдельной картинкой, на прозрачном фоне, ноги внизу по центру, вправо):

```
[STYLE BLOCK]
The same young woman as in the attached character sheet, full body, facing right (3/4 view), transparent background,
feet at the bottom center of the image. Pose: {POSE}.
```
Подставь в `{POSE}`:
- `idle` — `standing relaxed, hands in coat pockets`
- `use` — `reaching forward with one hand to pick something up`
- `talk` — `talking, one hand gesturing, friendly expression`
- `hihik` — `giggling with a hand over her mouth, eyes squinted with laughter`
- `back` — `seen from behind, facing away (3/4 back view)` — для походки вглубь

**K3. Ксюша — лист ходьбы** (эксперимент, §3):

```
[STYLE BLOCK]
Sprite sheet: the same young woman as in the attached character sheet, walking cycle to the right, 6 frames in one row,
equal spacing, identical size and proportions in every frame, side view, bouncy 1930s cartoon walk,
transparent background, feet aligned on the same baseline.
```

**S1. Шпиц — лист персонажа:**

```
[STYLE BLOCK]
Character model sheet: a small fluffy orange Pomeranian spitz dog, round like a fluffy ball on tiny legs, curled tail,
big pie-cut cartoon eyes, tiny red keeper's cap with a small golden bell. Easily panicking, loyal, a bit naive.
Views: front, 3/4 right, right side profile, plus expressions: panic, happy with a sausage, sneezing at a tangerine.
Plain light background.
```
Красная шапочка с бубенчиком — знак хранителя Часов. [PROPOSED]

**V1. Василиса — лист персонажа:**

```
[STYLE BLOCK]
Character model sheet: a small grey-brown striped tabby cat, yellow-green eyes, a judging sarcastic look, elegant but
vulnerable. Views: front, 3/4 right, side profile. Extra poses: (a) wearing a child-size "evil spirit" costume —
a ragged black hooded cloak with black tinsel fringe and a cardboard mask with a frowning face and icicle horns,
carrying a sack; (b) curled up asleep, sad, with a single tear. Plain light background.
```
Поза (b) — для пещеры: игра наложит на неё иней. [PROPOSED]

**U1. Мудрая улитка:**

```
[STYLE BLOCK]
Character model sheet: a wise old snail, the town's clockmaker. Her shell looks like a brass clock face with tiny numerals
as decoration (no readable text), a watchmaker's loupe over one eye, calm half-closed wise eyes, a gentle smile,
holding a tiny screwdriver. Views: front and 3/4 right. Plain light background.
```

### 4.3 Подруги

Автор не знает внешности подруг точно, поэтому описание по роли. Если есть фото, приложи его как референс лица
и волос. [PROPOSED; уточнить у автора]

```
[STYLE BLOCK]
Full body character, facing right 3/4, transparent background, feet at the bottom center, classic animated-feature
human proportions. {FRIEND}
```
- **Ника:** `Young woman who runs the winter fair: cozy apron with cocoa-cup patterns over a warm coat, mittens, holding a thermos of cocoa, slightly worried eyebrows (an anxious but caring person).`
- **Лёха:** `Young woman, head baker at a gingerbread factory: rolled-up sleeves, flour on her cheeks and apron, a bandana, energetic confident pose, holding a rolling pin.`
- **Света:** `Young woman who loves decorating: a scarf made of tinsel, a bag full of Christmas ornaments, a ribbon bow on her wrist, stylish, creative, perfectionist look.`

Для каждой: поза `idle` + портрет 256×256 (`head and shoulders portrait, neutral friendly expression`). Замёрзшую не рисуем (§1.2).

### 4.4 Жители и пассажиры (по одной картинке, прозрачный фон, вправо)

Шаблон: `[STYLE BLOCK] Full body cartoon character, 1930s rubber hose style, facing right 3/4, transparent background, feet at the bottom center. {DESCRIPTION}`

| Персонаж | `{DESCRIPTION}` |
|---|---|
| Брюзгин | `A grumpy old gentleman passenger, bushy eyebrows, sour face, tweed suit, wearing earplugs, pocket watch chain` |
| Мадам Самоварова | `A living brass samovar as a fussy train conductor lady, little conductor cap, puffing steam from the top, tiny arms with white gloves` |
| Фифа | `A small mischievous monkey in a tiny hat decorated with shiny trinkets, greedy sparkling eyes` |
| Гортензия | `A dramatic opera diva goose, feather boa, pearl necklace, theatrical pose, beak open as if singing` |
| Пломбир | `A friendly snowman tourist wearing a panama hat and a camera on a strap, slightly melting nervously` |
| Имбирчик | `A naughty gingerbread boy with icing details, pretending to sleep while standing, one eye peeking` |
| Морковкин | `A snowman with a glowing golden light bulb instead of a carrot nose, a bit embarrassed` |
| Сова-сторож | `A sleepy grumpy owl guard in a little guard's cap, wrapped in a scarf, sitting on a gate post` |
| Коржик | `A gingerbread man factory worker, playing with a big valve wheel like a steering wheel` |
| Курица Клава | `A bossy hen factory worker in an apron and headscarf, holding a wrench` |
| Мармеладыч | `A wobbly jelly-candy man, translucent green, trembling nervously, factory overalls` |
| Тик, Так, Маятник | `Three living clock parts: two small gears with faces (twins) and a tall pendulum with a face, comedic trio` |
| Продавец тира | `A cheerful fairground shooting-gallery barker, striped vest, straw boater hat, handlebar moustache` |
| Пингвин Сплетников | `A gossipy penguin mailman with a mailbag, wide shocked eyes, whispering behind his flipper` |
| Ворона-газетчица | `A crow newspaper seller with a bundle of newspapers under her wing, shouting headlines (no readable text)` |
| Шар Блеск | `A boastful living glass Christmas ornament ball with a face, shiny, smug grin` |
| Контролёр | `A train station ticket inspector walrus in uniform and cap` |

### 4.5 Фоны (14 экранов)

Шаблон: `[STYLE BLOCK] Side-view point-and-click adventure game background, slight perspective, landscape 3:2, no characters, walkable floor in the lower 40%, keep important details in the vertical middle. Time has stopped at 23:59 on New Year's Eve: snowflakes hang still in the air. {SCENE}`

| Файл | `{SCENE}` |
|---|---|
| `bg_apartment` | `A cozy small apartment living room: decorated Christmas tree, wall clock showing 11:59, a sofa, a small kitchen table with tangerines, a fridge, an empty glass terrarium on a shelf, a window with snow hanging motionless outside, warm lamp light` |
| `bg_street_home` | `A narrow snowy street outside a cozy apartment house door, crooked lanterns, a path leading toward a clock tower in the distance` |
| `bg_chapel` | `Inside a small clockmaker's chapel at the foot of a clock tower: workbenches with gears and springs, a gigantic stopped clock face on the back wall, brass pipes, warm candle light, cozy and magical` |
| `bg_square` | Сцена из теста §4.1 (ёлка **без звезды**) |
| `bg_fair_entrance` | `The entrance of a winter fair at night with all the lights OFF and dark garlands: stalls, a cocoa bar stall, a shooting gallery, a carousel, empty, abandoned in a hurry` |
| `bg_fair_entrance_lit` | То же, но `all garlands and lights ON, warm and festive` — после запуска генератора |
| `bg_fair_backyard` | `The backyard of a winter fair: a wooden shed with a generator and a big lever switch, a storage tent with an open empty wooden chest, a small stage with a painted backdrop of a funny cartoon ghost` |
| `bg_factory_hall` | `Inside a gingerbread factory hall: conveyor belt, big ovens, a glaze tank with pipes, flour sacks, trays of gingerbread cookies, everything stopped` |
| `bg_factory_storage` | `A gingerbread factory flour storage room with a big freezer door, flour spilled on the floor, a small window` |
| `bg_station` | `A small fairy-tale railway station platform at night: a turnstile, a steam locomotive with its steam frozen in the air, a decorated train named for New Year (no readable text), lanterns` |
| `bg_train_corridor` | `Inside a cozy vintage sleeper train car corridor with compartment doors, warm lamps, red carpet, windows with frozen snowflakes outside` |
| `bg_train_dining` | `A vintage train dining car with small tables, lamps, a cork board on the wall for pinning clues, festive decorations` |
| `bg_forest` | `A dark snowy forest path at night, tall pines, a faint golden star glow lighting the snow on the path, mysterious but calm and beautiful, not scary` |
| `bg_cave` | `A small cozy hidden cave behind a forest: a blanket nest, scattered cat toys, an old drawing pinned to the rock, a chalk plan scribbled on a board (no readable text), a sack in the corner, soft blue icy light` |

**Финальные фоны:**
- `bg_square_midnight`: площадь, `the star on top of the tree is shining, fireworks in the sky, snow falling again, everyone celebrating (no characters)`.
- `bg_apartment_end`: квартира, `night, the tree glowing; under the tree a sleeping orange spitz and a tabby cat; a snail in the terrarium` (персонажи прямо на фоне, это статичный кадр).

### 4.6 Предметы и UI

Шаблон предмета: `[STYLE BLOCK] A single game inventory item icon, centered, transparent background, thick ink outline, readable at small size: {ITEM}`

Известные предметы (полный список — после `QUESTS.md`):

| Файл | `{ITEM}` |
|---|---|
| `item_sausage` | `a fat sausage` |
| `item_tangerine` | `a tangerine` |
| `item_star` | `a golden Christmas tree top star` |
| `item_token` | `a brass train station token coin` |
| `item_spring` / `item_gear` / `item_hands` | `a magical brass mainspring` / `a magical brass gear` / `a pair of ornate golden clock hands` |
| `item_pocket_watch` | `an old silver pocket watch stopped at 11:59` |
| `item_salt` | `a salt shaker` |
| `item_cocoa` | `a thermos of hot cocoa` |
| `clue_fur` / `clue_tag` / `clue_paw` / `clue_tinsel` | `a tuft of grey-brown striped fur` / `a costume tag "child size" (no text, just a tag)` / `a floury paw print` / `a strand of black tinsel` |

UI (рисуем после основной графики):
- `ui_note`: записка «М.» — `a small folded paper note, slightly crumpled, falling, warm cream paper`.
- `ui_clue_board`: доска улик — `a cork board with pins and red string, empty`.
- `ui_courier_window`: окно Курьера — `a vintage telegram-style form frame, empty, festive border`.
- `ui_dialog_frame`, `ui_inventory_bar`: рамки в стиле старых титров кино (орнамент, кремовая бумага).
- `logo`: название «Операция: Новый год». Текст в логотипе лучше набрать шрифтом поверх картинки, ChatGPT путает буквы.

---

## 5. Порядок генерации (приоритет)

| # | Что | Зачем первым |
|---|---|---|
| 1 | Тест стиля (площадь) | Утвердить рисовку |
| 2 | Лист Ксюши + позы + **лист ходьбы** | Главный риск — анимация |
| 3 | Шпиц | Он на экране всю игру |
| 4 | Квартира, улица, Часовня, Мудрая улитка | Пролог — первое, что увидит Ксюша |
| 5 | Ярмарка + Ника, жители ярмарки | Акт 2 |
| 6 | Фабрика + Лёха, работники | Акт 3 |
| 7 | Вокзал, экспресс, пассажиры, доска улик | Акт 4 |
| 8 | Света, лес, пещера, Василиса | Акты 5–6 |
| 9 | Финальные фоны, предметы, UI, логотип | В конце |

---

## 6. Куда класть файлы [PROPOSED]

```
public/assets/img/
  backgrounds/   bg_*.webp
  characters/    ksyusha_*.png, spitz_*.png, vasilisa_*.png, snail_*.png, nika_*.png, …
  portraits/     <персонаж>.png        (256×256)
  items/         item_*.png, clue_*.png (128×128)
  ui/            ui_*.png, cursor_*.png
```
Пути и ключи подключит код (`public/data/assets.json`) при переходе на v2. До тех пор складывай файлы сюда с этими именами.

---

## 7. Открытые вопросы

| ID | Вопрос | Предложение Claude |
|---|---|---|
| AB-1 | Вид сбоку вместо изометрии | Да (§1.3) |
| AB-2 | Внешность подруг | По роли (§4.3); если есть фото — по фото |
| AB-3 | Образ Ксюши из 23.11 (шапка с ушками, чёрная шуба, розовый шарф) остаётся? | Да |
| AB-4 | Замёрзших — оттенком в коде, без отдельных картинок | Да (§1.2) |
