# Ролик «Подарки Брюзгину» — задание для ChatGPT (все картинки)

> 10.12.2026. Статус: **[APPROVED]** сюжет (автор: «пиши задание на ролик „Подарки Брюзгину“»), картинки — в работе.
> Раскадровка — `CUTSCENES.md` §5. Правила, блоки промптов и самопроверка — часть A файла `PILOT_PROMPTS.md`;
> здесь они не повторяются. Файл ролика — `public/assets/video/bryuzgin_gifts.mp4` (≈40 с).

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`** (не `master`: там этих файлов нет). Только читать, ничего не менять.

**Прочитай целиком, по порядку:**
1. этот файл;
2. `docs/cutscenes/PILOT_PROMPTS.md` — **только часть A** (правила, блоки `[PANEL_BG]`/`[PANEL_CHAR]`, `{KSYUSHA}`,
   `{SPITZ}`, самопроверка, формат отчёта). Картинки части B уже нарисованы, их не повторяй;
3. `docs/cutscenes/CUTSCENES.md` — §0 (общие правила) и §5 (раскадровка этого ролика).

**Не читай** `docs/archive/` (устарело) и не бери задания на картинки из других документов.

**Как работать.** Строго по части A `PILOT_PROMPTS.md`: одна картинка за ответ → самопроверка → отчёт → ждёшь «ок».
Порядок — по номерам, 1 → 11. Каждый эталон из строки «Эталоны» **открой из репозитория и используй как образ**, а не
только упоминай. Ко всем картинкам дополнительно — эталоны манеры: `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и
`docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.

**Куда класть.** Если можешь записывать в репозиторий — в `docs/cutscenes/bryuzgin_gifts/` под именем из задания.
Если нет — отдай PNG в чате с этим именем, автор сохранит сам.

**Сюжет одной фразой.** В новогоднем экспрессе одинокого ворчуна Брюзгина сочли «убитым» (на самом деле он просто
замёрз, когда остановилось время, а «кровь» на рубашке — пятно кетчупа). Ксюша и Лёха раскрыли дело: каждый пассажир
собирался сделать ему мелкую пакость, а теперь каждый дарит ему подарок. Тёплое какао оттаивает Брюзгина, и он
впервые за много лет улыбается. Это самая трогательная сцена середины игры: тихо, тепло, с комичными деталями, без
пафоса.

**Главное правило ролика: замёрзший Брюзгин нарисован обычными, живыми цветами.** Иней на нём, его таяние, капли,
пар от какао (в том числе сердечко из пара), нотки из клюва Белопера и пар из макушки Самоваровой Claude делает кодом —
**не рисуй их**, если не сказано.

**Персонажи из игры** (дизайн менять нельзя, ракурс и поза — новые). В игре у пассажиров тело и голова — отдельные
файлы: **открывай оба** и собирай персонажа целиком.

| Метка | Эталоны | Описание для промпта |
|---|---|---|
| `{KSYUSHA}` | `docs/refs/ref_ksyusha_sheet.webp`, `docs/refs/ksyusha_side_assembled.png` | см. `PILOT_PROMPTS.md` §A.4 |
| `{SPITZ}` | `docs/refs/ref_spitz_sheet.png`, `docs/refs/spitz_assembled.png` | см. `PILOT_PROMPTS.md` §A.4 |
| `{BRYUZGIN}` | `public/assets/img/characters/bryuzgin_head.png`, `bryuzgin_body.png`, `bryuzgin_frozen.png`, `bryuzgin_lying.webp`, `bryuzgin_body_gifts.png` | `Bryuzgin, a lonely grumpy old gentleman: wild wavy grey hair, huge bushy grey eyebrows, a big droopy grey moustache, a big red nose, a deep frown; a brown tweed three-piece suit with elbow patches, a white shirt with a big red KETCHUP STAIN on the chest, a gold pocket-watch chain on the waistcoat, little foam earplugs in his ears, brown shoes` |
| `{SAMOVAROVA}` | `public/assets/img/characters/samovarova_head.png`, `samovarova_body.png`, `samovarova_walk_side_sheet.png` | `Madam Samovarova, a living polished brass samovar as a fussy train conductor lady: a round ornate brass body with a tap on the front, curly brass handles, a small claret conductor's cap on her brass lid, a face on the upper part — big eyes with lashes, rosy cheeks, a little round nose; thin brass arms with white gloves, short curved brass legs` |
| `{FIFA}` | `public/assets/img/characters/fifa_head.png`, `fifa_stand.png`, `fifa_sorry_sheet.png` | `Fifa, a small slim mischievous orange monkey with a cream face and belly, big sly amber eyes, a long curled tail, a tiny teal pillbox hat hung with shiny golden trinkets and beads` |
| `{BELOPER}` | `public/assets/img/characters/beloper_head.png`, `beloper_body.png`, `beloper_sing_sheet.png`, `beloper_body_fanned.png` | `Marquis Beloper, an arrogant, graceful white peacock aristocrat: snow-white feathers, a white crest, a gold monocle on a chain, a teal silk cravat, a long white tail (folded or fanned), head always held high` |
| `{PLOMBIR}` | `public/assets/img/characters/plombir_head.png`, `plombir_body.png` | `Plombir, a friendly round snowman tourist slightly melting at the edges from excitement: a straw panama hat with a teal band, coal eyes, a carrot nose, rosy cheeks, thin twig-brown arms, a brown camera on a strap round his neck` |
| `{LEDENCHIK}` | `public/assets/img/characters/ledenchik_head.png`, `ledenchik_body.png` | `Ledenchik, a naughty boy made of candy: a round flat red-and-white swirl lollipop for a head with a cheeky face (one eye often half-closed), a thin red-and-white striped candy-cane body, arms and legs, sticky fingers dripping a little syrup` |
| `{LEKHA}` | `docs/cutscenes/home_party/h07_friends_toast.png` (справа), `docs/cutscenes/midnight/m09_friends_run.png` (в центре) | `Lekha, a young woman detective: a wavy chin-length blonde bob, a brown felt fedora hat with a dark band, a long brown double-breasted trench coat with a belt and a brass buckle, a cream shirt collar, dark green trousers, brown lace-up boots` |

**Предметы из игры:** карманные часы Брюзгина в футляре — `public/assets/img/props/train_watch_case.webp`; тёплые
тапки — `public/assets/img/props/train_slippers.webp`; кресло вагона-ресторана — `public/assets/img/props/express_dining_chair.webp`;
красный термос Ники — `public/assets/img/characters/nika_frozen.png`. **Место:** коридор `public/assets/img/backgrounds/bg_train_corridor_t23.webp`,
вагон-ресторан `public/assets/img/backgrounds/bg_train_dining_t23.webp`.

---

## Картинки 1–11

Звуковые слова, пузыри, нотки, пар, иней и капли Claude делает кодом — **не рисуй их**. Букв нет.

### Кадр 1 — коридор

**1. `e01_corridor.png`** — `[PANEL_BG]`. Эталон: `bg_train_corridor_t23.png` — **тот же коридор, тот же ракурс**.
```
The same corridor of the old luxurious New Year express train as the reference: polished mahogany walls with brass
trim, compartment doors, windows with green curtains and a snowy night station outside, warm brass lamps, a red
patterned carpet. Remove the open compartment doors (all doors closed) and the footprints on the carpet. No people.
```

**2. `e02_trolley.png`** — `[PANEL_CHAR]` + `{SAMOVAROVA}` + `{BRYUZGIN}`. Эталоны: `samovarova_walk_side_sheet.png`, `bryuzgin_lying.webp`.
```
Side view facing right: {SAMOVAROVA} pushing an old brass-and-wood railway luggage trolley with two big spoked wheels
and a long handle, leaning into it with effort, cheeks puffed, a determined, caring face. On the trolley lies
{BRYUZGIN}, frozen stiff in his lying pose exactly as in the reference — flat on his back, arms at his sides, like a
statue carried on a plinth, eyes open, frowning. Drawn in normal living colors (no frost — added in code).
```

**3. `e03_passengers_wall.png`** — `[PANEL_CHAR]`, **формат 3:2 горизонтальный, 1536×1024**. Эталоны: `fifa_stand.png`, `plombir_body.png`, `ledenchik_body.png` (+ головы).
**Три отдельные фигуры на одной картинке, не касаются друг друга**, прозрачный промежуток не меньше 60 px.
```
Three separate characters on a fully transparent background, each pressed flat with their back against an invisible
wall (front view), making way for something passing in front of them, watching it with guilty, sheepish faces:
left — {FIFA}, hiding something small behind her back, eyes darting; center — {PLOMBIR}, holding his panama hat to
his chest, sucking in his round belly; right — {LEDENCHIK}, standing on tiptoe, hands behind his back, whistling
innocently. Their feet on one common ground line.
```

### Кадр 2–3 — вагон-ресторан и подарки

**4. `e04_dining_table.png`** — `[PANEL_BG]`. Эталоны: `bg_train_dining_t23.png`, `express_dining_chair.webp`.
```
A closer view inside the dining car of the same express train as the reference: a cozy corner by a window with a
snowy night town outside, a small round table with a cream tablecloth and a brass table lamp in the center of the
frame, an empty space beside the table where an armchair will stand (no chair drawn), the red carpet, mahogany walls,
garlands. Warm lamp light. No people, nothing on the table yet.
```

**5. `e05_bryuzgin_sit_frozen.png`** — `[PANEL_CHAR]` + `{BRYUZGIN}`. Эталоны: `bryuzgin_frozen.png`, `bryuzgin_body.png`, `bryuzgin_head.png`, `express_dining_chair.webp`.
```
{BRYUZGIN}, full body, 3/4 view facing left, sitting stiffly upright in the red velvet dining-car chair from the
reference (the chair is drawn with him), frozen like a statue: back straight, knees together, both hands held in
front of his chest with palms up and cupped together, as if waiting to receive a cup. Eyes open, glassy, staring
ahead, the usual deep frown. Normal living colors, no frost.
```

**6. `e06_gifts_samovarova_fifa.png`** — `[PANEL_CHAR]`, **формат 3:2 горизонтальный, 1536×1024**. Эталоны:
`samovarova_body.png` + голова, `fifa_sorry_sheet.png`, `fifa_head.png`, `train_watch_case.webp`.
**Две отдельные фигуры, не касаются друг друга.**
```
Two separate characters on a fully transparent background, both 3/4 view facing left, each offering a gift to
someone sitting on the left (not drawn):
left — {SAMOVAROVA} holding out a steaming glass of tea in a brass glass holder on a saucer with one gloved hand and,
with the other, ceremoniously dropping a sugar cube into it, two more sugar cubes in her glove, a strict but caring
face ("I'll see to the sugar myself");
right — {FIFA}, head bowed, guilty, eyes looking up shyly, holding out with both hands a small red pocket-watch case
tied up with a shiny golden ribbon bow like a present.
```

**7. `e07_gifts_beloper_plombir_ledenchik.png`** — `[PANEL_CHAR]`, **формат 3:2 горизонтальный, 1536×1024**.
Эталоны: `beloper_sing_sheet.png`, `beloper_head.png`, `plombir_body.png` + голова, `train_slippers.webp`,
`ledenchik_body.png` + голова.
**Три отдельные фигуры, не касаются друг друга.**
```
Three separate characters on a fully transparent background, all 3/4 view facing left, toward someone sitting on the
left (not drawn):
left — {BELOPER} bending his long neck down low and close, as if singing softly into someone's ear, beak slightly
open, eyes gently closed, the monocle dangling, tail folded humbly (not fanned) — for the first time not arrogant;
center — {PLOMBIR} bending down and carefully placing a pair of fluffy grey felt slippers on a round brass tray on the
floor, a warm smile;
right — {LEDENCHIK} tiptoeing away backwards with an exaggerated sneaky step, having just put down a red-and-gold
Christmas cracker (draw the cracker separately on the floor in front of him), a cheeky, pleased grin.
```

### Кадр 4 — какао

**8. `e08_ksyusha_cocoa.png`** — `[PANEL_CHAR]` + `{KSYUSHA}`. Эталоны: `ref_ksyusha_sheet.webp`, `ksyusha_side_assembled.png`, `nika_frozen.png` (термос).
```
{KSYUSHA}, from the knees up, 3/4 view facing left, pouring hot cocoa from Nika's red thermos into a big cream mug
held in her other hand, a soft warm smile, eyes on the mug. A thin stream of brown cocoa between the thermos and the
mug. No steam (added in code).
```

### Кадр 5–6 — лицо Брюзгина

**9. `e09_bryuzgin_face.png`** — `[PANEL_CHAR]` + `{BRYUZGIN}`. Эталоны: `bryuzgin_head.png`, `bryuzgin_frozen.png`.
```
Extreme close-up of {BRYUZGIN}'s face, head and shoulders, 3/4 view facing left, filling the frame. Frozen: eyes open
and glassy, staring at nothing, eyebrows bunched in the usual deep grumpy frown, moustache drooping, mouth a hard
line. The earplugs visible, the collar and the top of the ketchup stain at the bottom edge. Normal living colors, no
frost, no tear.
```

**10. `e10_bryuzgin_tear.png`** — `[PANEL_CHAR]` + `{BRYUZGIN}`. **Сделай её правкой картинки 9:** тот же ракурс и
кадр до пикселя, меняется только выражение лица.
```
Edit the previous image: keep the framing, head, hair, clothes exactly the same; change only the expression — the
eyes are alive now, wet and shining, looking down at something in his hands, the bushy eyebrows lifted and softened,
one big tear rolling down the cheek, and one corner of the mouth under the moustache creeping up into a shy, unsure,
first smile in years.
```

### Кадр 7 — общий план

**11. `e11_dining_all.png`** — `[PANEL_BG]`, **формат 8:3, 2880×1080** (как фон игры). Эталоны: `bg_train_dining_t23.png`, все персонажи выше.
```
The same dining car as the reference, wide shot, same composition. By the round table on the right sits {BRYUZGIN}
in the red velvet chair, thawed, holding a big mug of cocoa in both hands, a shy happy smile, around him his gifts:
the glass of tea on the table, the red watch case with the golden bow on his knee, the fluffy slippers at his feet,
the red-and-gold cracker on the table. Around the table: {SAMOVAROVA}, {FIFA}, {BELOPER}, {PLOMBIR}, {LEDENCHIK},
all smiling warmly at him; {KSYUSHA} standing next to him; {SPITZ} at his feet wagging his tail; {LEKHA} a little
apart by a cork clue board with pinned notes and red strings on the wall, arms crossed, satisfied. Warm golden light,
snowy night town in the windows. Calm, cozy.
```

**11.1. Переделка (12.12.2026): `e11_dining_all_v2.png`** — Лёха теперь детектив, а не пекарь.

На готовой `e11_dining_all.png` справа у доски стоит Лёха в старом облике: бандана, фартук, связка ключей. Автор решил,
что Лёха — **детектив** (облик — как на `home_party/h07_friends_toast.png` справа и `midnight/m09_friends_run.png` в
центре). Нужна та же картинка, где заменена только Лёха.

**Сделай её правкой** `docs/cutscenes/bryuzgin_gifts/e11_dining_all.png`, а не новой картинкой. Размер тот же —
**2880×1080**. Вагон, окна, лампы, кресла, столики, доска с записками, ковёр и все остальные персонажи остаются на своих
местах до пикселя. По этой картинке Claude уже выставил камеру и кружку Брюзгина, и любой сдвиг будет виден в ролике.

**Что меняется — только Лёха** (справа, x ≈ 2480–2620, у доски с записками):
- на том же месте и того же роста: ноги на ковре там же, где сейчас (y ≈ 870), макушка шляпы — примерно на высоте
  головы Ксюши;
- поза: стоит вполоборота к столику Брюзгина, руки скрещены на груди, довольная полуулыбка «дело закрыто». Одной
  рукой можно касаться полей шляпы;
- на месте пекарского облика — детективный: светлое каре, коричневая фетровая шляпа, длинный двубортный тренч с поясом,
  тёмно-зелёные брюки, коричневые ботинки. Без банданы, фартука, ключей и муки на щеках;
- там, где был фартук и ключи, — та же стена вагона, что вокруг. Ничего лишнего не оставляй.

Эталоны: `e11_dining_all.png` (что править), `h07_friends_toast.png`, `m09_friends_run.png` (облик Лёхи).
```
Edit the reference image. Keep everything exactly the same — the dining car, windows, lamps, red chairs, tables,
the cork clue board, the carpet, and every other character in exactly the same place, size and pose. Change only
the young woman standing on the far right by the cork clue board: replace her with {LEKHA}, in the same spot and at
the same height (feet on the carpet in the same place, the top of the hat about as high as Ksyusha's head). She
stands half-turned towards the old gentleman's table, arms crossed, a satisfied half-smile — case closed. No bandana,
no apron, no keys, no flour. Where the apron used to be, continue the same wooden wall of the car. Same lighting,
same style. No text, no letters.
```

**Самопроверка (кроме общей из части A):** наложи картинку на `e11_dining_all.png` — всё, кроме Лёхи, совпадает;
Лёха не стала выше или ниже остальных; на ней нет фартука, банданы и ключей.

**Что сделает Claude, когда картинка придёт:** кадр 7 ролика (`render_bryuzgin.py`) возьмёт `e11_dining_all_v2.png`
и ролик пересоберётся. Игровые спрайты Лёхи (`lekha_*`) пока остаются пекарскими, поэтому после ролика в игре она
будет в старом облике, пока не будут готовы новые листы.

---

## Как Claude соберёт ролик (для автора)

| Кадр §5 | Картинки |
|---|---|
| 1 Коридор, тележка | 1 (камера едет) + 2 (катится) + фигуры из 3 у стен; иней на Брюзгине, пар — кодом |
| 2 Пересадка в кресло | 4 + 5 опускается сверху; Самоварова из 2 и Белопер из 7 по краям |
| 3 Подарки, 5 панелей | 4 + 5 в каждой панели; (а) Самоварова и (б) Фифа из 6; (в) Белопер, (г) Пломбир, (д) Леденчик из 7; нотки — кодом |
| 4 Какао | 8, затем кружка из 8 в ладонях 5; сердечко из пара — кодом |
| 5 Лицо, иней тает | 9, таяние и капли — кодом |
| 6 Слеза, улыбка | 9 → 10 плавным переходом, блеск слезы — кодом |
| 7 Общий план | 11, стоп-кадр; затем переход в игру, где герои стоят на своих местах |

Изменения раскадровки: добавлена картинка 3 (пассажиры жмутся к стенам), поэтому картинок 11, а не 10. Последний
кадр — нарисованный общий план, а не точная копия расстановки в игре: после стоп-кадра идёт короткая склейка в игру.
