# ART BIBLE — рисовка и задание на графику для ChatGPT

> Версия 2.1 (28.11.2026). Заменяет `docs/archive/ART_BIBLE.md` и `docs/archive/ASSET_REQUIREMENTS.md`.
> Статусы: **[APPROVED]** — решил автор; **[PROPOSED]** — предложение Claude.
> Картинки делает ChatGPT по этому файлу [APPROVED]. Анимирует **код игры** (§3, §4) [PROPOSED].
> Файл целиком загружается в ChatGPT как техническое задание: часть 0 — инструкция для него.

---

## Часть 0. Инструкция для ChatGPT (прочитай первой)

Ты — художник браузерной point-and-click игры «Операция: Новый год». Это подарок на Новый год.
Твоя задача — нарисовать всю графику по задачам **T01–T16** (часть 5), **строго по порядку**.

**Правила работы:**
1. Делай **одну задачу за раз**. Внутри задачи рисуй картинки по одной, каждую по её промпту (общий блок стиля §1.4 +
   описание картинки).
2. После каждой картинки коротко проверь себя по пункту «Проверка» задачи. Если что-то не так, переделай сам.
3. Когда задача готова, напиши: **«Задача Txx готова: [список файлов]. Перехожу к Tyy»** и сразу начинай следующую.
   Если автор пишет «переделай …», сначала исправь это.
4. **Эталоны.** Картинки, помеченные «ЭТАЛОН», — образец стиля и персонажа. Во всех следующих картинках точно повторяй
   их стиль, цвета, пропорции и одежду. Если эталон приложен в чате, смотри на него перед каждой картинкой.
5. **Никакого текста** в картинках: ни букв, ни цифр (кроме циферблатов, где сказано), ни подписей, ни водяных знаков.
6. Персонажи и детали кукол — **на прозрачном фоне**. Если прозрачность недоступна, используй ровный однотонный светло-серый
   фон без теней и градиентов, чтобы его легко было вырезать.
7. Если умеешь работать с файлами (Python), **нарезай листы деталей на отдельные PNG** с прозрачным фоном и отдавай их
   с именами из задачи. Не умеешь — отдай лист целиком, автор нарежет сам.
8. Называй файлы **точно** как в задаче (латиница, `snake_case`).

**Для автора:** у ChatGPT есть лимиты на число картинок, поэтому работа займёт несколько чатов. В новом чате загрузи этот
файл и все готовые ЭТАЛОНЫ и напиши: «Продолжай с задачи Txx». Отмечай готовое в чек-листе (часть 6).

---

## Часть 1. Стиль

### 1.1 Суть [APPROVED: мультфильмы 1930-х в мягкой диснеевской подаче]
- **Линия:** толстый тёмный контур тушью, чуть неровный, «от руки».
- **Формы:** округлые, мягкие. У зверей и жителей «резиновые» руки и ноги, у некоторых белые перчатки, глаза-«пирожки»
  (чёрный зрачок с вырезом).
- **Ксюша и подруги** — люди с пропорциями диснеевских героинь (голова ≈ 1/5 роста), большие выразительные глаза,
  узнаваемые черты. Без «резиновых» конечностей. [PROPOSED]
- **Фоны:** акварель и гуашь на тёплой кремовой бумаге, лёгкое зерно плёнки, мягкая виньетка.
- **Персонажи ярче и контрастнее фона**, чтобы их было сразу видно.
- **Свет:** зимняя ночь, холодные синие тени, тёплые янтарные окна, фонари, гирлянды.
- **Настроение:** уютно, смешно, сказочно. Не жутко, даже лес и пещера. [APPROVED]

### 1.2 Палитра [PROPOSED]
Тёплый крем `#F3E9D2` · ночной синий `#1E2A4A` · тени `#3B5378` · янтарь огней `#F2A541` · клюква `#B8323C` ·
хвоя `#2F6B4F` · старое золото `#D4A537` · тушь `#1A1414` · иней `#BFE3F2`.

### 1.3 Камера и композиция [PROPOSED]
- **Вид сбоку с лёгкой перспективой**, как в Deponia и Darkestville Castle (не изометрия).
- Пол, по которому ходит Ксюша, — нижние ~40% кадра; здания и горизонт — середина; небо — верх.
- Нижние ~15% кадра — без важных деталей (там интерфейс).
- На фоне **нет персонажей** и **нет предметов, которые берут или которые двигаются**: их рисуем отдельно (часть 4).

### 1.4 Общий блок стиля (вставлять в начало КАЖДОГО промпта)
Стиль описан словами, без названий чужих игр и студий: так модель лучше держит стиль. [PROPOSED]

```
STYLE: 1930s rubber hose cartoon combined with the warmth of classic hand-drawn animated feature films.
Thick slightly wobbly black ink outlines, soft rounded shapes, expressive big eyes, watercolor-and-gouache painted
backgrounds on warm cream paper, subtle film grain and soft vignette. Cozy, funny, fairy-tale winter night mood.
Palette: deep night blue, cold blue shadows, warm amber window light, cranberry red, pine green, old gold, cream snow.
Not scary, not gritty. No text, no letters, no watermark. Match the attached reference images exactly if provided.
```

---

## Часть 2. Технические требования

| Тип | Размер | Формат | Правило |
|---|---|---|---|
| Фон, слой переднего плана | 1920×1080 | PNG (фон можно WebP) | Передний план — прозрачный PNG того же размера |
| Детали куклы персонажа | по детали | PNG, прозрачность | Правила рисования деталей — §3.3 |
| Анимированный предмет / часть предмета | по месту | PNG, прозрачность | Отдельно от фона, §4.2 |
| Портрет для диалога | 256×256 | PNG | Голова и плечи |
| Иконка предмета | 128×128 | PNG, прозрачность | Читается мелко |

**Размер у ChatGPT** (насколько я знаю, проверь у себя): картинки выходят 3:2 (1536×1024), а не 16:9. Для фона:
обрезать по высоте до 1536×864 и увеличить до 1920×1080. Поэтому важное держим по центру, сверху и снизу оставляем запас.
Слой переднего плана режем **точно так же**, как фон, чтобы совпали.

---

## Часть 3. Как сделать плавную ходьбу «как в Deponia и Darkestville»

### 3.1 Почему не кадры от ChatGPT
В Deponia и Darkestville ходьба — это 12–24 нарисованных вручную кадра, которые точно совпадают друг с другом.
ChatGPT так не умеет: каждый кадр выходит чуть другим (меняются лицо, шарф, длина ног), и персонаж «дрожит». [PROPOSED]

### 3.2 Решение: персонаж-кукла [PROPOSED]
ChatGPT рисует персонажа **по деталям**: голова, туловище, руки, ноги, волосы, шарф — каждая отдельной картинкой.
Код игры собирает из них куклу и двигает детали каждый кадр, 60 раз в секунду:
- **ходьба:** бёдра и голени качаются по кругу, тело пружинит вверх-вниз на каждом шаге, руки идут навстречу ногам.
  Скорость шага привязана к скорости движения, поэтому ноги не «скользят» по полу;
- **дыхание** на месте, **моргание** раз в несколько секунд, **рот открывается** во время реплик;
- **волосы, шарф и хвост шпица** запаздывают за движением и колышутся (это даёт ощущение «живой» анимации);
- на шаге и остановке лёгкое «сжатие-растяжение», как в мультиках 30-х.

Так ходьба получается **плавнее, чем кадрами**, персонаж всегда одинаковый, а рисовать ChatGPT нужно в 10 раз меньше.
Движок это поддерживает (Phaser 4: контейнеры, точка вращения у каждой детали, плавные переходы, проверено по документации).

### 3.3 Правила рисования деталей (для ChatGPT)
1. Вид **3/4 справа**, все детали одного персонажа в **одном масштабе**.
2. Каждая деталь — **отдельно, с большим промежутком** от других, на прозрачном фоне.
3. **Конечности рисуются висящими строго вертикально вниз**, сустав-крепление — **сверху по центру**
   (плечо у плеча, локоть у предплечья, бедро у бедра, колено у голени). Голова — шея **снизу по центру**.
4. **Концы у суставов скруглённые и с запасом**: верх голени заходит под низ бедра, чтобы при сгибе не было щели.
5. Руку и ногу рисуем **по одной**: вторая (дальняя) — та же картинка, код сделает её чуть темнее.
6. Рядом с деталями — **собранный персонаж** в нейтральной позе (эталон сборки, по нему код выставит детали).

### 3.4 Кто какой куклой

| Кто | Детали | Головы-эмоции |
|---|---|---|
| **Ксюша** | голова (без волос сзади), волосы сзади, туловище в шубе, конец шарфа, плечо, предплечье с кистью, бедро, голень со стопой | нейтральная, моргает (глаза закрыты), говорит (рот открыт), «хихик», удивлена |
| **Шпиц** | туловище-шар, голова, хвост, лапа (одна, используется 4 раза) | нейтральная, моргает, паника, счастье, чихает |
| **Подруги** (Ника, Лёха, Света) | туловище с ногами (стоят), голова, рука | нейтральная, моргает, говорит |
| **Жители и пассажиры** | тело без головы + голова | нейтральная, моргает, говорит |
| **Василиса** | цельная картинка в каждой позе (в кадре мало, анимации не нужно) | — |

Шаги вглубь кадра: кукла идёт боком, а код уменьшает её по мере удаления. Вид со спины — одна статичная поза у дверей. [PROPOSED]

---

## Часть 4. Живой мир: из чего собирается каждая сцена

### 4.1 Слои сцены [PROPOSED]
Каждый экран — не одна картинка, а несколько слоёв:

| Слой | Что | Кто делает |
|---|---|---|
| 1. Фон | Здания, небо, пол | ChatGPT |
| 2. Анимированные предметы | Флажки, карусель, маятник, вывеска, фонарь, дым — **отдельными PNG** | ChatGPT |
| 3. Персонажи | Куклы | ChatGPT (детали) + код |
| 4. Передний план | То, что ближе Ксюши: столб, край прилавка, ветки, сугроб — прозрачный PNG 1920×1080, Ксюша проходит **за** ним | ChatGPT |
| 5. Эффекты | Снег, искры, свечение окон и гирлянд, пар, лучи света, зерно плёнки | **Код** (картинки не нужны) |

### 4.2 Что оживляет код, а что рисует ChatGPT
- **Код без картинок:** снежинки, мерцание гирлянд и окон (светящиеся точки поверх фона), дым и пар, светлячки-искры
  у Часовни, покачивание вывесок и фонарей, глубина при ходьбе Ксюши (передний план чуть смещается — параллакс).
- **ChatGPT рисует, код двигает:** предметы, которые меняют форму или вращаются: карусель (лошадка отдельно),
  маятник, шестерёнки, конвейер (лента и пряники отдельно), флажки, флюгер, колёса паровоза.
- **Жители:** кукла «тело + голова», дышат, моргают, оглядываются, болтают между собой.

### 4.3 Правило «остановленного времени» для анимации [PROPOSED]
- **Замёрзшее** (люди-статуи, снег, дым, гирлянды до разморозки) — неподвижно, но слегка **искрится инеем**: мир красивый, а не мёртвый.
- **Незамёрзшие** жители двигаются, болтают, шутят: от них и идёт «жизнь».
- **После разморозки района** туда возвращается движение: на ярмарке зажигаются огни, крутится карусель, гуляют гости;
  на фабрике едет конвейер. Игрок видит результат своей помощи.
- **В полночь** движение возвращается везде: снег падает, дым идёт, гирлянды мерцают, салют.
- **Замёрзших отдельно не рисуем:** код накладывает голубой оттенок инея `#BFE3F2` на обычную куклу и останавливает её.

---

## Часть 5. Задачи для ChatGPT (по порядку)

Шаблоны промптов:
- **Фон:** `[STYLE] Side-view point-and-click adventure game background, slight perspective, landscape 3:2, no characters, walkable floor in the lower 40%, important details in the vertical middle. Time has stopped at 23:59 on New Year's Eve: snowflakes hang still in the air. {SCENE}`
- **Передний план:** `[STYLE] The foreground layer for the attached background, same composition and size, transparent background. Only these near objects, drawn exactly in place: {OBJECTS}.`
- **Анимированный предмет:** `[STYLE] A single object for animation, transparent background, same style as the attached background, drawn separately: {OBJECT}.`
- **Персонаж-кукла:** `[STYLE] Cutout animation rig sheet of {CHARACTER}, 3/4 view facing right, transparent background. Separate body parts laid out apart with generous spacing, all in the same scale: {PARTS}. Limbs hang straight down with the joint at the top center; rounded overlapping joint ends; the head has the neck at the bottom center. Next to the parts, the fully assembled character in a neutral standing pose for reference.`
- **Головы-эмоции:** `[STYLE] The head of {CHARACTER} from the attached rig sheet, identical design and size, 3/4 right, transparent background, neck at the bottom center, separate images: {EMOTIONS}.`

### T01. Тест стиля — площадь → ЭТАЛОН СТИЛЯ
- **Файл:** `bg_square.png`
- **Промпт:** фон + `{SCENE}` = `A small fairy-tale winter town square: a huge decorated Christmas tree in the center WITHOUT a star on top, cozy crooked little shops with warm glowing windows, unlit garlands, a clock tower in the background with the clock showing 11:59, snowy cobblestone floor.`
- **Проверка:** уютно, не мрачно; на ёлке нет звезды; пол свободен; стиль 30-х, бумага, контур.
- Автор утверждает → это **ЭТАЛОН СТИЛЯ** для всех следующих картинок.

### T02. Ксюша — лист персонажа → ЭТАЛОН
- **Файл:** `ref_ksyusha_sheet.png`. Автор может приложить фото Ксюши как референс лица и волос (в репозиторий не кладём).
- **Промпт:** `[STYLE] Character model sheet of a young woman, the heroine, full body, three views: front, 3/4 right, right profile. Long straight copper-red hair below the shoulders with a center part, warm brown eyes, expressive dark eyebrows, fair skin, soft features, slight mischievous smile. Black knitted beanie with little cat ears, pink scarf, pearl choker peeking out, short black fluffy fur coat, wide grey-blue jeans, white sneakers. Classic animated-feature heroine proportions, human limbs. Kind, ironic, loves animals.` [APPROVED: внешность 23.11]
- **Проверка:** одинаковая во всех ракурсах; шапка с ушками, розовый шарф, рыжие волосы.

### T03. Ксюша — детали куклы
- **Файлы:** `ksyusha_rig_sheet.png` (лист) → нарезка: `ksyusha_head.png`, `ksyusha_hair_back.png`, `ksyusha_torso.png`,
  `ksyusha_scarf_tail.png`, `ksyusha_upper_arm.png`, `ksyusha_forearm.png`, `ksyusha_thigh.png`, `ksyusha_shin.png`,
  `ksyusha_assembled.png`
- **Промпт:** шаблон «кукла», `{CHARACTER}` = `the heroine from the attached model sheet`, `{PARTS}` = `head with hat and face (without the back hair), back hair, torso in the fur coat with the scarf knot, the loose scarf tail, upper arm in a coat sleeve, forearm with hand, thigh in jeans, shin with white sneaker`.
- **Проверка:** §3.3, все пункты; собранная похожа на эталон T02.

### T04. Ксюша — головы-эмоции и позы
- **Файлы:** `ksyusha_head_blink.png`, `ksyusha_head_talk.png`, `ksyusha_head_hihik.png`, `ksyusha_head_surprised.png`;
  позы целиком: `ksyusha_pose_back.png` (со спины, у дверей), `ksyusha_pose_use.png` (тянется рукой взять предмет).
- **Промпт:** шаблон «головы»: `eyes closed (blink)`, `mouth open mid-word (talking)`, `giggling with eyes squinted (hihik)`, `surprised, eyebrows up`. Позы: `[STYLE] The heroine from the attached sheet, full body, transparent background, feet at the bottom center: {seen from behind, 3/4 back view | reaching forward with one hand to pick something up}`.
- **Портрет:** `portrait_ksyusha.png` 256×256, голова и плечи, лёгкая улыбка.

### T05. Шпиц → ЭТАЛОН + кукла
- **Файлы:** `ref_spitz_sheet.png`; `spitz_body.png`, `spitz_head.png`, `spitz_tail.png`, `spitz_leg.png`, `spitz_assembled.png`;
  головы `spitz_head_blink.png`, `spitz_head_panic.png`, `spitz_head_happy.png`, `spitz_head_sneeze.png`;
  поза `spitz_pose_hiding.png` (из-под дивана видны только нос и глаза); `portrait_spitz.png`.
- **Описание:** `a small fluffy orange Pomeranian spitz, round like a fluffy ball on tiny legs, curled tail, big pie-cut cartoon eyes, a tiny red keeper's cap with a small golden bell, panicky, loyal, a bit naive`. Шапочка с бубенчиком — знак хранителя Часов. [PROPOSED]

### T06. Пролог: квартира
- **Фон** `bg_apartment.png`: `A cozy small apartment living room: decorated Christmas tree, a wall clock showing 11:59, a sofa, a small kitchen table, a fridge, an empty glass terrarium on a shelf, a window with snow hanging motionless outside, warm lamp light, a front door.`
- **Передний план** `fg_apartment.png`: `the near armrest of the sofa and a houseplant in the corner`.
- **Предметы:** `prop_tangerine.png` (мандарин на столе), `prop_sausage.png` (колбаса), `prop_fridge_open.png` (открытый холодильник, крупно, полки с колбасой, 1920×1080).
- **Анимированное:** `anim_clock_pendulum.png` (маятник настенных часов).

### T07. Улица у дома, Часовня, Мудрая улитка
- **Фоны:** `bg_street_home.png`: `A narrow snowy street outside a cozy apartment house door, crooked lanterns, a path toward a clock tower in the distance.` · `bg_chapel.png`: `Inside a small clockmaker's chapel at the foot of a clock tower: workbenches with gears and springs, a gigantic stopped clock face on the back wall, brass pipes, warm candle light, cozy and magical.`
- **Передний план:** `fg_street_home.png` (`a lamp post and a snowdrift`), `fg_chapel.png` (`the edge of a workbench with tools`).
- **Анимированное:** `anim_chapel_gear_big.png`, `anim_chapel_gear_small.png` (крутятся от руки Улитки), `anim_lantern.png`.
- **Мудрая улитка** (кукла «тело + голова»): `snail_body.png`, `snail_head.png`, `snail_head_blink.png`, `snail_head_talk.png`, `portrait_snail.png`.
  Описание: `a wise old snail clockmaker, her shell looks like a brass clock face, a watchmaker's loupe over one eye, calm half-closed wise eyes, gentle smile, a tiny screwdriver`.
- **Тик, Так и Маятник**, каждый одной картинкой + голова-«говорит»: `two small living gears with faces (twins) and a tall living pendulum with a face`.

### T08. Площадь (полностью) и её жители
- **Передний план** `fg_square.png`: `a street lamp post on the left and the edge of a snowy bench on the right`.
- **Предметы:** `prop_tree_star_lit.png` (горящая звезда точно для верхушки ёлки из T01), `prop_garland_lights.png` (гирлянды ёлки
  включены — прозрачный слой поверх фона, совпадает с T01).
- **Жители** (тело + головы neutral/blink/talk): снеговик Морковкин (`a snowman with a glowing golden light bulb instead of a carrot nose, a bit embarrassed`), пингвин Сплетников (`a gossipy penguin mailman with a mailbag, wide shocked eyes`), ворона-газетчица (`a crow newspaper seller with a bundle of newspapers, no readable text`).

### T09. Ярмарка (2 экрана) и её жители
- **Фоны:** `bg_fair_entrance.png` (`a winter fair at night with ALL lights OFF: stalls, a cocoa bar stall, a shooting gallery, an empty carousel platform, abandoned in a hurry`) и `bg_fair_entrance_lit.png` (то же, **все огни включены**, тёплый праздничный вечер — сделай правкой той же картинки, композиция не должна сдвинуться); `bg_fair_backyard.png` (`a wooden shed with a generator and a big lever switch, a storage tent with an open empty wooden chest, a small stage with a painted backdrop of a funny cartoon ghost`).
- **Передний план:** `fg_fair_entrance.png` (`the corner of a stall and hanging flags`), `fg_fair_backyard.png` (`stacked crates`).
- **Анимированное:** `anim_carousel_horse.png` (лошадка карусели), `anim_flags.png`, `anim_generator.png` (генератор отдельно, код трясёт его при запуске), `prop_lever_up.png` / `prop_lever_down.png`.
- **Персонажи:** Ника (кукла-подруга: `young woman who runs the winter fair, cozy apron with cocoa-cup patterns over a warm coat, mittens, a thermos of cocoa, slightly worried eyebrows`), продавец тира (`cheerful barker, striped vest, straw boater, handlebar moustache`), шар Блеск (`a boastful living glass Christmas ornament ball with a face, smug grin`), гости ярмарки (2–3 простых жителя для «жизни» после разморозки).

### T10. Пряничная фабрика (2 экрана) и работники
- **Фоны:** `bg_factory_hall.png` (`a gingerbread factory hall: conveyor belt, big ovens, a glaze tank with pipes, flour sacks, everything stopped`), `bg_factory_storage.png` (`a flour storage room with a big freezer door, flour spilled on the floor with small paw prints leading to a small window`).
- **Передний план:** `fg_factory_hall.png` (`a pipe and a stack of trays`), `fg_factory_storage.png` (`flour sacks`).
- **Анимированное:** `anim_conveyor_belt.png` (полоса ленты, бесшовная по горизонтали), `anim_gingerbread_cookie.png`, `anim_oven_fire.png`.
- **Персонажи:** Лёха (`young woman, head baker, rolled-up sleeves, flour on her cheeks and apron, a bandana, energetic, a rolling pin`), Коржик (`gingerbread man worker playing with a big valve wheel like a steering wheel`), курица Клава (`bossy hen worker in an apron and headscarf, holding a wrench`), Мармеладыч (`wobbly translucent green jelly-candy man in overalls, trembling`).

### T11. Вокзал и Новогодний экспресс (3 экрана) + пассажиры
- **Фоны:** `bg_station.png` (`a small fairy-tale railway station platform at night: a turnstile, a steam locomotive with its steam frozen in the air, a decorated passenger train`), `bg_train_corridor.png` (`a cozy vintage sleeper car corridor with compartment doors, warm lamps, red carpet, frozen snowflakes outside the windows`), `bg_train_dining.png` (`a vintage dining car with small tables, lamps, an empty cork board on the wall`).
- **Крупные планы** (1920×1080): `close_compartment.png` (купе Брюзгина: столик, чашка и **струя чая, застывшая в воздухе**, подушка), `close_clue_board.png` (пустая пробковая доска с булавками и красными нитками).
- **Анимированное:** `anim_loco_wheel.png` (колесо паровоза, для финала), `anim_steam_puff.png`.
- **Персонажи (тело + головы):** Брюзгин (`grumpy old gentleman, bushy eyebrows, tweed suit, earplugs, pocket watch chain`), Мадам Самоварова (`a living brass samovar as a fussy conductor lady, little cap, puffing steam, tiny arms with white gloves`), Фифа (`a small mischievous monkey in a tiny hat decorated with shiny trinkets`), Гортензия (`a dramatic opera diva goose, feather boa, pearl necklace`), Пломбир (`a friendly snowman tourist in a panama hat with a camera`), Имбирчик (`a naughty gingerbread boy pretending to sleep standing, one eye peeking`), контролёр (`a walrus ticket inspector in uniform and cap`).

### T12. Света, ворота, сова
- **Света** (кукла-подруга): `young woman who loves decorating: a tinsel scarf, a bag of Christmas ornaments, a ribbon bow on her wrist, stylish perfectionist`.
- **Ворота:** `prop_town_gate_closed.png` / `prop_town_gate_open.png` (ставятся на край площади; рисуй в масштабе фона T01).
- **Сова-сторож:** `a sleepy grumpy owl guard in a little guard's cap and a scarf, sitting on a gate post` + головы neutral/blink/talk/asleep.

### T13. Лес, пещера, Василиса
- **Василиса — ЭТАЛОН:** `ref_vasilisa_sheet.png`: `a small grey-brown striped tabby cat, yellow-green eyes, a judging sarcastic look, elegant but vulnerable`, виды спереди, 3/4, профиль.
- **Позы Василисы** (цельные, прозрачный фон): `vasilisa_costume.png` (`in a child-size "evil spirit" costume: ragged black hooded cloak with black tinsel fringe, a cardboard mask with a frowning face and icicle horns, carrying a sack`), `vasilisa_curled_sad.png` (`curled up beside a sack, sad, a single tear`), `vasilisa_crying_happy.png` (`sitting, crying with relief and smiling`), `vasilisa_proud.png` (`standing proudly next to the spitz, for the finale`); `portrait_vasilisa.png`.
- **Фоны:** `bg_forest.png` (`a dark snowy forest path at night, tall pines, a faint golden star glow lighting the path, calm and beautiful, not scary`), `bg_cave.png` (`a small cozy hidden cave: a blanket nest, scattered cat toys, a sack in the corner, an empty board on the rock, soft blue icy light`).
- **Предметы пещеры:** `prop_plan_board.png` (доска с планом: 5 рисунков лапкой — костюм, ярмарка во тьме, мешок, кошка прогоняет духа, кошка в короне — **без букв**), `prop_drawing_keeper.png` (детский рисунок: кошка у часов с медалью).
- **Передний план:** `fg_forest.png` (`dark pine branches at the edges`).

### T14. Финал
- `bg_square_midnight.png`: площадь T01, `the star on the tree shines, garlands lit, fireworks in the sky, snow falling` — правкой T01, композиция та же.
- `bg_apartment_end.png`: квартира T06 ночью, **персонажи прямо на картинке**: под ёлкой спят шпиц и Василиса, в террариуме Мудрая улитка (статичный последний кадр).
- `prop_gift_box_empty.png` (открытая пустая коробка, бант), `prop_gift_box_closed.png`.

### T15. Предметы и улики (иконки 128×128)
Шаблон: `[STYLE] A single game inventory icon, centered, transparent background, thick ink outline, readable at small size: {ITEM}`.
`item_sausage` колбаса · `item_tangerine` мандарин · `item_cocoa` термос какао · `item_token` латунный жетон ·
`item_star` звезда на ёлку · `item_spring` / `item_gear` / `item_hands` пружина / шестерёнка / стрелки Часов ·
`item_pocket_watch` карманные часы на 11:59 · `item_salt` солонка · `item_earplugs` беруши ·
`clue_fur` клок полосатой шерсти · `clue_tag` бирка от костюма · `clue_paw` мучной след лапы · `clue_tinsel` нитка чёрной мишуры.
Остальные предметы добавятся после `QUESTS.md`.

### T16. Интерфейс
`ui_note.png` (записка «М.»: сложенный листок кремовой бумаги, без текста) · `ui_dialog_frame.png` и `ui_inventory_bar.png`
(рамки в духе титров старого кино, орнамент, кремовая бумага, середина пустая) · `ui_courier_window.png` (рамка старинного
бланка телеграммы, праздничная, пустая) · `cursor_*.png` 32×32 (рука, лупа, шестерёнка, облачко речи, стрелка выхода) ·
`logo_bg.png` (фон для логотипа; надпись «Операция: Новый год» наберём шрифтом в игре — ChatGPT путает буквы).

---

## Часть 6. Чек-лист автора

- [ ] T01 площадь — ЭТАЛОН СТИЛЯ утверждён
- [ ] T02 Ксюша-эталон · [ ] T03 детали · [ ] T04 головы и позы
- [ ] T05 шпиц
- [ ] T06 квартира · [ ] T07 улица, Часовня, Улитка
- [ ] T08 площадь · [ ] T09 ярмарка · [ ] T10 фабрика · [ ] T11 экспресс
- [ ] T12 Света, ворота · [ ] T13 лес, пещера, Василиса · [ ] T14 финал
- [ ] T15 предметы · [ ] T16 интерфейс

**Первым делом проверить T03:** соберётся ли кукла из деталей. Как только детали Ксюши готовы, присылай их, я соберу
куклу в игре и покажу ходьбу. Если детали не стыкуются, поправим правила §3.3 до того, как рисовать остальных.

---

## Приложение. Куда класть файлы (для автора и кода)

```
public/assets/img/
  backgrounds/   bg_*.png, fg_*.png, close_*.png
  characters/    <персонаж>_*.png   (детали кукол, головы, позы)
  props/         prop_*.png, anim_*.png
  portraits/     portrait_*.png     (256×256)
  items/         item_*.png, clue_*.png (128×128)
  ui/            ui_*.png, cursor_*.png, logo_bg.png
refs/ (не в игру)  ref_*_sheet.png, *_rig_sheet.png, *_assembled.png — эталоны
```
Ключи в `public/data/assets.json` код подключит при переходе на v2.

## Открытые вопросы

| ID | Вопрос | Предложение Claude |
|---|---|---|
| AB-1 | Вид сбоку вместо изометрии | Да (§1.3) |
| AB-2 | Анимация куклой из деталей вместо кадров | Да (§3) — проверить на Ксюше первой |
| AB-3 | Внешность подруг | По роли; если есть фото — по фото |
| AB-4 | Образ Ксюши 23.11 (шапка с ушками, чёрная шуба, розовый шарф) | Оставить |
