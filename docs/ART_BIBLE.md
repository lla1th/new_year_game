# ART BIBLE — рисовка и задание на графику для ChatGPT

> Версия 2.2 (28.11.2026). Заменяет `docs/archive/ART_BIBLE.md` и `docs/archive/ASSET_REQUIREMENTS.md`.
> Статусы: **[APPROVED]** — решил автор; **[PROPOSED]** — предложение Claude.
> Картинки делает ChatGPT по этому файлу [APPROVED]. Анимирует **код игры** (§3, §4) [PROPOSED].
> Файл целиком загружается в ChatGPT как техническое задание: часть 0 — инструкция для него.

---

## Часть 0. Инструкция для ChatGPT — строгий порядок работы (прочитай первой)

**Роль.** Ты — художник браузерной point-and-click игры «Операция: Новый год» (подарок на Новый год).
**Цель.** Нарисовать всю графику игры в **одном стиле**, по задачам **T01–T16** (часть 5), **ровно по этой спецификации**.

### 0.1 Обязательные эталоны
- **ЭТАЛОН СТИЛЯ И ГЕРОИНИ** — картинка Ксюши `ksyusha_style_ref.png` (её прикладывает автор). Каждая твоя картинка должна
  выглядеть так, будто её нарисовал тот же художник: та же линия, та же заливка, те же пропорции, та же степень детализации.
- **ЭТАЛОНЫ ФОНОВ (уровень проработки и композиция)** — скриншоты квестов в `docs/refs/`:
  `PREVIEW_SCREENSHOT7_493907.png` (копия .avif в PNG), `images.jpg` (Deponia), `4d8bd55d4c61865f_1200xH.jpg`,
  `darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp` (Darkestville Castle). Бери из них **уровень детализации,
  насыщенность, кривую сказочную архитектуру, слои глубины и композицию**, но **не копируй** конкретные места, предметы
  и персонажей этих игр. Наш мир — зимний новогодний городок.
- Позже к эталонам добавятся листы персонажей и фон площади (помечены «→ ЭТАЛОН» в задачах).

### 0.2 План работы (строго)
1. Задачи выполняются **только по порядку**: T01 → T02 → … → T16. Ничего не пропускай, не меняй порядок, не делай
   несколько задач сразу.
2. Внутри задачи рисуй **по одной картинке**. Промпт каждой картинки = пара **[CHAR]** или **[BG]** (§1.3–1.4) + текст задачи.
3. После каждой картинки пройди **самопроверку** (§0.3). Хоть один пункт не выполнен → переделай, прежде чем идти дальше.
4. Когда все картинки задачи готовы, отчитайся **в формате §0.4** и **сразу начинай следующую задачу**.
5. Если автор пишет «переделай …», выполни это **до** продолжения.
6. **Не придумывай** того, чего нет в задаче: новых персонажей, предметов, надписей, деталей одежды. Сомневаешься —
   спроси автора одним коротким вопросом и жди ответа.
7. **Не меняй дизайн** уже утверждённых персонажей: одежда, цвета, причёска, пропорции — как на эталоне, всегда.

### 0.3 Самопроверка каждой картинки (все пункты — «да»)
- [ ] Стиль совпадает с эталоном: персонажи — чистый толстый контур, плоские цвета, одна жёсткая тень; фоны — расписаны, с мягкими тенями, как эталоны фонов.
- [ ] Нет текста, букв, цифр (кроме циферблата там, где это сказано), подписей, логотипов, водяных знаков.
- [ ] Персонаж / деталь / предмет — на **прозрачном** фоне (или ровный светло-серый, если прозрачность недоступна).
- [ ] На фоне сцены **нет персонажей** и нет предметов, которые в задаче вынесены отдельно.
- [ ] Ракурс и поза как в задаче (персонажи — **3/4 вправо**, если не сказано иное).
- [ ] Цвета персонажа совпадают с его палитрой (§1.5).
- [ ] Ничего из списка AVOID (§1.4).
- [ ] Имя файла точно как в задаче.

### 0.4 Формат отчёта после задачи
```
Задача Txx готова.
| Файл | Что на картинке | Самопроверка |
| ksyusha_head.png | голова Ксюши, 3/4 вправо | 8/8 |
Перехожу к Tyy.
```

### 0.5 Доступ к репозиторию
Если у тебя есть доступ к репозиторию игры, **сначала изучи** (только читать, ничего не менять):
- `docs/ART_BIBLE.md` — этот файл, главное задание;
- `docs/refs/ksyusha_style_ref.png` — эталон стиля и героини;
- для понимания мира и персонажей: `docs/VISION.md`, `docs/CHARACTERS.md`, `docs/WORLD_MAP.md`.

Задание берёшь **только из этого файла**. Остальные документы — для контекста; если они в чём-то расходятся с этим
файлом, прав этот файл. Папку `docs/archive/` не читай: там устаревшая концепция.

### 0.6 Файлы и лимиты
- Если умеешь работать с файлами (Python), **нарезай листы деталей на отдельные PNG с прозрачным фоном** и отдавай их
  с именами из задачи. Не умеешь — отдай лист целиком, автор нарежет сам.
- **Для автора:** у ChatGPT есть лимит картинок, поэтому работа займёт несколько чатов. В новом чате загрузи этот файл
  и все готовые ЭТАЛОНЫ и напиши: «Продолжай с задачи Txx. Соблюдай Часть 0». Отмечай готовое в чек-листе (часть 6).

---

## Часть 1. Стиль — спецификация

### 1.1 Суть [APPROVED 28.11: стиль эталонной картинки автора `docs/refs/ksyusha_style_ref.png`]
Современный **2D-мультяшный стиль, как наклейка или иллюстрация к детской книжке**: чистая векторная линия, плоские
цвета, большие выразительные глаза, тёплые уютные цвета. Заменяет прежний ориентир «мультфильмы 1930-х».

| Параметр | Как должно быть |
|---|---|
| **Контур** | Ровный, чистый, **толстый, одинаковой толщины**, тёмно-коричневый почти чёрный (`#1E0F08`); скруглённые концы; внутренние линии тоньше внешнего контура |
| **Заливка** | **Плоские цвета**. Тень — **один** тон темнее, **жёсткая граница** (cel shading). Блики — редкие белые штрихи (в волосах, глазах). Без градиентов и текстур |
| **Пропорции людей** | Голова ≈ 1/4.5 роста (с шапкой), крупные глаза, маленький нос, улыбка; тело упрощённое, но не «резиновое» |
| **Лица** | Большие тёмно-карие глаза с 1–2 бликами, выразительные брови, ресницы-штрихи, розовые щёки-пятна |
| **Звери и жители** | Тот же стиль: простые округлые формы, большие глаза, тот же контур. Милые, смешные, не страшные |
| **Детализация** | Средняя: складки одежды 2–3 линиями, волосы — крупными прядями с парой бликов. Мелочи не прорисовываем |
| **Фоны** | Как в Deponia и Darkestville (эталоны фонов, §0.1): **расписаны вручную**, тёмный контур тоньше, чем у персонажей, **мягкие объёмные тени и плавные переходы света разрешены**, лёгкая фактура краски, много уютных деталей, кривая «пряничная» архитектура, 3–4 плана глубины (передний план, основа, дальний план, небо). Цвета чуть приглушённее и темнее персонажей, чтобы персонажи читались. Уютная зимняя ночь, тёплые окна [APPROVED 28.11: референсы автора] |
| **Персонажи на фоне** | Плоские «наклейки» по эталону Ксюши поверх расписанного фона — так же, как в эталонных играх. Рост Ксюши ≈ 1/3 высоты экрана |
| **Настроение** | Уютно, смешно, сказочно, никогда не жутко [APPROVED] |

### 1.2 Камера и композиция [PROPOSED]
- **Вид сбоку с лёгкой перспективой**, как в Deponia и Darkestville Castle (не изометрия).
- Пол, по которому ходит Ксюша, — нижние ~40% кадра; здания и горизонт — середина; небо — верх.
- Нижние ~15% кадра — без важных деталей (там интерфейс).
- На фоне **нет персонажей** и **нет предметов, которые берут или которые двигаются**: их рисуем отдельно (часть 4).

### 1.3 Два стиля: персонажи и фоны
В каждый промпт вставляется **пара блоков**: STYLE + AVOID. Какую пару брать:
- **[CHAR]** = `STYLE_CHAR` + `AVOID_CHAR` — персонажи, детали кукол, головы, портреты, иконки предметов, интерфейс.
- **[BG]** = `STYLE_BG` + `AVOID_BG` — фоны, слои переднего плана, крупные планы, анимированные предметы сцены (`anim_*`, `prop_*`).

```
STYLE_CHAR: clean modern 2D cartoon illustration, like a high-quality sticker or children's picture book.
Bold uniform dark-brown outlines (#1E0F08) with rounded ends, thinner inner lines. Flat colors with ONE hard-edged
cel-shadow tone, a few small white highlights. Big expressive eyes with highlights, rosy cheek spots, friendly
rounded shapes, simplified anatomy (head about 1/4.5 of the body height for humans). Cozy, warm, funny fairy-tale
winter mood. Exactly match the line, coloring and proportions of the attached character reference image.
```

```
STYLE_BG: hand-painted 2D point-and-click adventure game background, richly detailed like classic European
cartoon adventure games: dark ink outlines (thinner than character outlines), soft painted shading and smooth light
transitions, subtle brush texture, warm saturated but slightly muted colors so cartoon characters stand out on top.
Whimsical crooked fairy-tale architecture with bulging rounded shapes, lots of cozy small details (garlands, lanterns,
signs without text, snow caps), clear depth layers: foreground framing objects, main walkable area, background,
sky. Cozy, magical, funny winter night in a small New Year town. Match the rendering level and composition feel of
the attached background reference screenshots, but create an original place.
```

### 1.4 AVOID — вставлять после своего STYLE
```
AVOID_CHAR: photorealism, 3D render, CGI, anime / manga style, chibi with a giant head, realistic anatomy, painterly or
watercolor texture, gradients, airbrush, glow effects, film grain, noise, paper texture, sketchy or wobbly lines,
thin or varying outline width, black-and-white, sepia, 1930s rubber hose style, horror, creepy or scary elements,
dark gritty mood, extra fingers or limbs, deformed hands, text, letters, numbers, captions, speech bubbles, logos,
signatures, watermarks, frames or borders, cast shadows under transparent characters, multiple characters when one
is asked, background scenery behind isolated characters or parts, changing the character's outfit, hairstyle or colors.
```

```
AVOID_BG: photorealism, 3D render, CGI, anime style, flat vector style without shading, empty or plain scenes,
people or animals or any characters, copying places or objects from existing games, horror, creepy or scary elements,
gloomy gritty mood, dirt and decay, extreme fisheye distortion, isometric view, top-down view, text, letters,
numbers (except clock faces when asked), readable signs, logos, watermarks, frames or borders, important details in
the bottom 15% of the image, blocking the walkable floor with objects.
```

**Чего ещё нельзя (на русском — для самопроверки):**
- ❌ Менять одежду, причёску, цвета утверждённого персонажа, даже «для красоты».
- ❌ Добавлять надписи на вывески, газеты, билеты, циферблаты (кроме тех, где задача разрешает цифры).
- ❌ Рисовать персонажей на фонах и фон за персонажами.
- ❌ Рисовать тени под персонажем на прозрачном фоне (тень добавит код).
- ❌ Рисовать замёрзших персонажей отдельно (иней накладывает код, §4.3).
- ❌ Обрезать персонажа или деталь краем картинки: вокруг всегда пустое поле.
- ❌ Делать «страшно»: даже тёмный лес и пещера — уютные и красивые.

### 1.5 Палитры [Ксюша — по эталону; остальное PROPOSED]

**Ксюша** (сняты с эталона, приблизительно):

| Деталь | Цвет | Тень |
|---|---|---|
| Волосы — длинные **волнистые** медно-рыжие | `#C95B3B` | `#893B20` |
| Кожа | `#F6CBA9` | `#D4A183` |
| Шапка с кошачьими ушками, куртка-пуховик | тёмно-коричневый `#4A332C` | `#2E1A12` |
| Шарф с бахромой | розово-красный, как на эталоне | на тон темнее |
| Джинсы широкие, подвёрнутые | серый `#8F7D78` | `#797174` |
| Кеды | кремовые `#F3E3CB` | на тон темнее |
| Контур | `#1E0F08` | — |

**Мир:** ночной синий `#1E2A4A` · тени `#3B5378` · тёплые окна `#F2A541` · праздничный красный `#B8323C` ·
хвоя `#2F6B4F` · золото `#D4A537` · снег `#F3E9D2` · иней `#BFE3F2`.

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
- на шаге и остановке лёгкое «сжатие-растяжение», как в мультфильмах.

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

### 3.5 Направления и головы [PROPOSED]
Во время ходьбы голова **не меняет рисунок**: код только покачивает её и чуть наклоняет в такт шагу, а волосы
запаздывают. Другой рисунок головы нужен только для **другого направления**:

| Направление | Чем рисуем | Для кого |
|---|---|---|
| Вправо (3/4) | кукла «бок» — основная, ~80% движения | все куклы |
| Влево | та же кукла, **зеркально** (код) | все куклы |
| От камеры (вглубь кадра) | кукла «спина»: свой затылок, спина, ноги сзади | только Ксюша |
| На камеру | кукла «анфас»: своя голова анфас, туловище спереди | только Ксюша (и шпиц — одна поза анфас) |

Код выбирает куклу по направлению шага (как сейчас для четырёх направлений), а при движении вглубь ещё и уменьшает её.
Эмоции (моргает, говорит, «хихик», удивлена) рисуем **только для бока и анфаса**: со спины лица не видно.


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
| 5. Эффекты | Снег, искры, свечение окон и гирлянд, пар, лучи света | **Код** (картинки не нужны) |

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

Шаблоны промптов. `[BG]` = STYLE_BG + AVOID_BG, `[CHAR]` = STYLE_CHAR + AVOID_CHAR (§1.3–1.4). Ниже `[STYLE]`
в шаблонах **фона, переднего плана и анимированного предмета** означает `[BG]`, во **всех остальных** — `[CHAR]`.
К фонам прикладывай эталоны фонов (§0.1) и, начиная с T02, фон площади T01; к персонажам — эталон Ксюши и листы персонажей.
- **Фон:** `[STYLE] Side-view point-and-click adventure game background, slight perspective, landscape 3:2, no characters, walkable floor in the lower 40%, important details in the vertical middle. Time has stopped at 23:59 on New Year's Eve: snowflakes hang still in the air. {SCENE}`
- **Передний план:** `[STYLE] The foreground layer for the attached background, same composition and size, transparent background. Only these near objects, drawn exactly in place: {OBJECTS}.`
- **Анимированный предмет:** `[STYLE] A single object for animation, transparent background, same style as the attached background, drawn separately: {OBJECT}.`
- **Персонаж-кукла:** `[STYLE] Cutout animation rig sheet of {CHARACTER}, 3/4 view facing right, transparent background. Separate body parts laid out apart with generous spacing, all in the same scale: {PARTS}. Limbs hang straight down with the joint at the top center; rounded overlapping joint ends; the head has the neck at the bottom center. Next to the parts, the fully assembled character in a neutral standing pose for reference.`
- **Головы-эмоции:** `[STYLE] The head of {CHARACTER} from the attached rig sheet, identical design and size, 3/4 right, transparent background, neck at the bottom center, separate images: {EMOTIONS}.`

### T01. Тест стиля — площадь → ЭТАЛОН СТИЛЯ
- **Файл:** `bg_square.png`
- **Промпт:** фон + `{SCENE}` = `A small fairy-tale winter town square: a huge decorated Christmas tree in the center WITHOUT a star on top, cozy crooked little shops with warm glowing windows, unlit garlands, a clock tower in the background with the clock showing 11:59, snowy cobblestone floor.`
- **Проверка:** уютно, не мрачно; на ёлке нет звезды; пол свободен; проработка и глубина как у эталонов фонов (§0.1), но место своё, зимнее; если поставить на фон эталон Ксюши — она смотрится естественно и читается.
- Автор утверждает → это **ЭТАЛОН СТИЛЯ** для всех следующих картинок.

### T02. Ксюша — лист персонажа → ЭТАЛОН
- **Файл:** `ref_ksyusha_sheet.png`. Обязательно приложить `ksyusha_style_ref.png`.
- **Промпт:** `[STYLE] Character model sheet of the young woman from the attached reference image, the same design exactly, full body, three views side by side: front, 3/4 right, right profile, plain light grey background. Long wavy copper-red hair with lighter strands, big dark-brown eyes, rosy cheeks, friendly open smile, small earrings, pearl choker. Dark-brown knitted beanie with cat ears, pink-red knitted scarf with fringe, short dark-brown puffer jacket with ribbed cuffs and hem over a white top, wide grey jeans with rolled-up cuffs, cream chunky sneakers.` [APPROVED: внешность по эталону 28.11]
- **Проверка:** во всех трёх ракурсах одна и та же девушка с эталона; одежда и цвета как в §1.5.

### T03. Ксюша — три куклы: бок, анфас, спина
Детали каждой куклы — по правилам §3.3. Делай **три отдельных листа**, по одному на направление (§3.5).
- **Бок (3/4 вправо):** `ksyusha_side_rig_sheet.png` → `ksyusha_side_head.png`, `ksyusha_side_hair_back.png`,
  `ksyusha_side_torso.png`, `ksyusha_side_scarf_tail.png`, `ksyusha_side_upper_arm.png`, `ksyusha_side_forearm.png`,
  `ksyusha_side_thigh.png`, `ksyusha_side_shin.png`, `ksyusha_side_assembled.png`.
  `{PARTS}` = `head with hat and face (without the back hair), back hair, torso in the dark-brown puffer jacket with the scarf knot, the loose scarf tail, upper arm in a jacket sleeve, forearm with hand, thigh in wide grey jeans, shin with rolled cuff and cream sneaker`.
- **Анфас (на камеру):** `ksyusha_front_rig_sheet.png` → `ksyusha_front_head.png`, `ksyusha_front_hair_back.png`,
  `ksyusha_front_torso.png`, `ksyusha_front_upper_arm.png`, `ksyusha_front_forearm.png`, `ksyusha_front_thigh.png`,
  `ksyusha_front_shin.png`, `ksyusha_front_assembled.png`. Ракурс — **анфас**, как на эталоне.
- **Спина (от камеры):** `ksyusha_back_rig_sheet.png` → `ksyusha_back_head.png` (затылок, шапка с ушками, волосы),
  `ksyusha_back_torso.png`, `ksyusha_back_upper_arm.png`, `ksyusha_back_forearm.png`, `ksyusha_back_thigh.png`,
  `ksyusha_back_shin.png`, `ksyusha_back_assembled.png`. Ракурс — **строго со спины**.
- **Промпт:** шаблон «кукла», `{CHARACTER}` = `the heroine from the attached model sheet and style reference`, ракурс — как
  указано выше (в шаблоне замени `3/4 view facing right` на `front view` / `back view`).
- **Проверка:** §3.3, все пункты; три собранные куклы — одна и та же девушка с эталона; одинаковый масштаб у всех трёх.

### T04. Ксюша — головы-эмоции, позы, портрет
- **Бок:** `ksyusha_side_head_blink.png`, `ksyusha_side_head_talk.png`, `ksyusha_side_head_hihik.png`, `ksyusha_side_head_surprised.png`.
- **Анфас:** `ksyusha_front_head_blink.png`, `ksyusha_front_head_talk.png`, `ksyusha_front_head_hihik.png`, `ksyusha_front_head_surprised.png`.
- **Промпт:** шаблон «головы», ракурс как у головы из T03: `eyes closed (blink)`, `mouth open mid-word (talking)`, `giggling with eyes squinted (hihik)`, `surprised, eyebrows up`.
  Голова должна **точно совпадать** по размеру и положению шеи с головой из T03, меняется только лицо.
- **Поза целиком:** `ksyusha_pose_use.png`: `[STYLE] The heroine from the attached sheet, full body, 3/4 right, transparent background, feet at the bottom center, reaching forward with one hand to pick something up`.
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
Полный список — `QUESTS.md` §4:
`item_tangerine` мандарин · `item_sausage` колбаса · `item_loupe` лупа часовщика · `item_bulb` стеклянная лампочка-предохранитель ·
`item_shovel` лопата для снега · `item_hook` крюк-багор · `item_cocoa` термос какао · `item_sleigh_key` ключ от саней (с брелоком-колокольчиком) ·
`item_wheel` маленький руль от саней · `item_valve` вентиль-колесо · `item_storage_key` большой ключ от склада ·
`item_sugar` кусочек сахара · `item_gingerbread` пряник · `item_token` латунный жетон · `item_star` звезда на ёлку ·
`item_spring` / `item_gear` / `item_hands` пружина / шестерёнка / стрелки Часов.
**Иконки улик для Блокнота:** `clue_fur` клок полосатой шерсти · `clue_tag` бирка от костюма (без текста) · `clue_paw` мучной след лапы ·
`clue_tinsel` нитка чёрной мишуры · `clue_witnesses` силуэты маленькой и высокой фигуры · `clue_cave` пещера на детском рисунке ·
`clue_tea` струя чая в воздухе · `clue_snowflake` снежинка на ресницах · `clue_watch` карманные часы на 11:59 · `clue_salt` солонка ·
`clue_earplugs` беруши · `clue_cracker` целая хлопушка · `clue_boots` ботинки.


### T16. Интерфейс
`ui_note.png` (записка «М.»: сложенный листок кремовой бумаги, без текста) · `ui_dialog_frame.png` и `ui_inventory_bar.png`
(рамки в духе титров старого кино, орнамент, кремовая бумага, середина пустая) · `ui_courier_window.png` (рамка старинного
бланка телеграммы, праздничная, пустая) · `cursor_*.png` 32×32 (рука, лупа, шестерёнка, облачко речи, стрелка выхода) ·
`logo_bg.png` (фон для логотипа; надпись «Операция: Новый год» наберём шрифтом в игре — ChatGPT путает буквы).

---

## Часть 6. Чек-лист автора

- [ ] T01 площадь — ЭТАЛОН СТИЛЯ утверждён
- [ ] T02 Ксюша-эталон · [ ] T03 три куклы (бок, анфас, спина) · [ ] T04 головы и позы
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
| AB-4 | Образ Ксюши | Решено 28.11: по эталону `docs/refs/ksyusha_style_ref.png` (волнистые волосы, тёмно-коричневый пуховик) |
