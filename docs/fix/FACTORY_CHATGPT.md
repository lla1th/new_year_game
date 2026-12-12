# Пряничный цех: каких картинок не хватает. Задание для ChatGPT

> 12.12.2026. Статус: **[PROPOSED]**. Сцена цеха переписана: Кондитер при входе объясняет три беды
> (солёное тесто, пропавший вентиль, пропавший Пряня), Пряня прячется на конвейере среди пряников,
> его находят в мини-игре «Прятки на конвейере» (`P-HIDE`), и только потом он знакомится с Ксюшей.
> Пока картинок нет, игра рисует мини-игру кодом (простые пряники-заглушки). Код готов принять картинки
> из этого задания без правок: достаточно положить файлы и добавить их в манифест (§4).

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`**. Только читать, ничего не менять.

**Эталоны манеры (открой перед первой картинкой и держи в голове):**
`docs/refs/PREVIEW_SCREENSHOT7_493907.png`, `docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.
Стиль игры: мультфильм 1930-х в диснеевской подаче, тёплая покраска, мягкая тёмно-коричневая контурная линия,
лёгкая фактура. Не пиксель-арт, не 3D, не аниме.

**Персонажи (дизайн менять нельзя, поза — новая):**

| Метка | Эталоны | Описание для промпта |
|---|---|---|
| `{PRYANYA}` | `public/assets/img/characters/pryanya_strike_sheet.png`, `public/assets/img/portraits/pryanya_happy.webp`, `public/assets/img/portraits/portrait_pryanya.png` | `Pryanya, a living gingerbread man: warm orange-brown baked dough with tiny freckle dots, a big round head with a cream icing curl on the forehead, cream wavy icing cuffs on wrists and ankles, rosy cheeks, expressive brown eyes with thick icing eyebrows, short rounded arms and legs` |
| `{KONDITER}` | `public/assets/img/characters/konditer_papers_sheet.png`, `public/assets/img/characters/konditer_walk_side_sheet.png`, `public/assets/img/portraits/portrait_konditer.png` | `the Confectioner, a stout middle-aged baker: tall white chef's hat, curly brown hair, big brown moustache, pink round nose, olive-green shirt with rolled sleeves, cream apron dusted with flour, baggy dark-olive trousers, brown lace-up boots` |

**Общие правила для всех картинок:**
- никаких букв, цифр, надписей, пузырей и звуковых слов;
- персонажи и предметы — на **прозрачном фоне** (или ровном зелёном `#00FF00`, если прозрачность не выходит),
  без шахматки, без тени-пятна под ногами, если не сказано иначе;
- одна картинка за ответ → самопроверка по строке «Следи» → короткий отчёт → ждёшь «ок» автора;
- отдавай PNG без уменьшения, под именем из задания. Записывать в репозиторий не нужно — автор сохранит сам.

## 1. Мини-игра «Прятки на конвейере» — нужно в первую очередь

Как устроена игра (чтобы понимать, что рисуешь): крупный план ленты конвейера. На ленте в ряд стоят 5–7 одинаковых
пряничных человечков. Один из них — живой Пряня, который замер и притворяется печеньем. В покое его **нельзя**
отличить от остальных. Он выдаёт себя на долю секунды: моргает (раунд 1), косится в сторону (раунд 2), вздрагивает
(раунд 3). Игрок кликает по нему. Код показывает одну и ту же картинку для всех пряников и подменяет её у Пряни
кадрами «моргнул» и «покосился».

### 1.1 `close_hide.png` — фон крупного плана

- **Размер:** 1536×1024, без прозрачности.
- **Что:** крупный план той же ленты конвейера, что на фоне цеха `public/assets/img/backgrounds/bg_factory_hall_t23.png`
  (латунная рама, заклёпки, сине-зелёные боковины, тёмная прорезиненная лента). Вид спереди и чуть сверху.
  Лента идёт горизонтально **через всю ширину** кадра. Сзади — размытая стена цеха: кирпич, медный бак с глазурью,
  тёплый свет фонарей, гирлянда с красным бантом.
- **Разметка (важно, иначе интерфейс ляжет на детали):** верхняя поверхность ленты — полоса по высоте **670–720 px**;
  над ней, на высоте **330–680 px**, — пустой воздух, там будут стоять пряники; верхние **300 px** и нижняя полоса
  **820–920 px** — спокойные, тёмные, без мелких деталей (туда ляжет текст).
- **Не рисуй** пряников, людей, предметов на ленте.
- **Эталоны:** `public/assets/img/backgrounds/bg_factory_hall_t23.png`, `public/assets/img/backgrounds/close_bake.png`.
- **Следи:** лента ровная и горизонтальная; пустой воздух над лентой; цвета совпадают с цехом.

Промпт (английский):
`Close-up background for a point-and-click game, 1536x1024, 1930s cartoon style. Front view, slightly from above,
of a brass-framed factory conveyor belt with rivets and teal side panels running horizontally across the whole width.
The belt top surface is a dark rubber strip at the lower middle. Behind it, a softly blurred cosy gingerbread factory
wall: red brick, a copper glaze vat with pipes, warm lantern light, a pine garland with a red bow. Empty belt, nothing
on it. Calm dark areas at the top and bottom of the frame. No characters, no text.`

### 1.2 `hide_cookie.png` — пряничный человечек на ленте

- **Размер:** 512×712, прозрачный фон. Фигура стоит, ноги внизу кадра (поля по 16 px), смотрит прямо на нас.
- **Что:** `{PRYANYA}`, который **притворяется печеньем**: стоит навытяжку, руки прижаты к бокам, ноги вместе,
  лицо застывшее, глаза открыты и смотрят строго вперёд, рот — ровная полоска глазури. Румянец бледный.
  Вентиль спрятан за спиной — **его не видно**. Значка-пуговицы с грустным лицом нет: только две белые пуговки глазури.
- **Почему так:** этой же картинкой рисуются **все** пряники на ленте, поэтому она должна выглядеть как обычное
  печенье из той же формы, что и Пряня.
- **Эталоны:** `public/assets/img/characters/pryanya_strike_sheet.png`, `public/assets/img/portraits/pryanya_happy.webp`.
- **Следи:** фигура симметрична и неподвижна; завиток глазури на лбу как у Пряни; вентиля и рук за спиной не видно.

Промпт:
`Game sprite on transparent background, 512x712, 1930s cartoon style. {PRYANYA} standing stiffly at attention,
pretending to be an ordinary baked gingerbread cookie: arms pressed to his sides, feet together, frozen face,
eyes open looking straight at the viewer, mouth a straight line of icing, two white icing buttons on the chest.
Front view, full body, symmetric. Nothing in his hands. No shadow, no text.`

### 1.3 `hide_pryanya_blink.png` — Пряня моргнул ✎

- **Правка картинки 1.2:** открой готовую `hide_cookie.png` и **редактируй её**. Всё остаётся на месте до пикселя,
  меняются только глаза: они **закрыты** (две дуги глазури, ресницы-чёрточки). Размер тот же, 512×712.
- **Следи:** силуэт, руки, ноги, пуговки, положение фигуры — идентичны 1.2. Иначе кадр «прыгнет».

### 1.4 `hide_pryanya_peek.png` — Пряня покосился ✎

- **Правка картинки 1.2:** всё до пикселя как в `hide_cookie.png`, меняются только зрачки — оба **скошены вправо**
  (от зрителя), брови чуть приподняты, как будто он украдкой подглядывает. Влево код отразит кадр сам.
- **Следи:** то же, что в 1.3; голова не поворачивается, двигаются только зрачки и брови.

## 2. Цех: чтобы сцена читалась без слов — вторая очередь

### 2.1 `prop_factory_cookie_rows.png` — пряники на ленте в цехе

- **Размер:** 900×200, прозрачный фон.
- **Что:** ряд из 10–12 маленьких пряничных человечков (как 1.2, но мелко), стоят на ленте конвейера
  плечом к плечу, чуть вразнобой по наклону. Это место, где прячется Пряня: игрок должен видеть, что на ленте
  стоят пряники. Отдельно стоящий обломок звезды с крупинками соли — у правого края.
- **Куда ляжет:** на ленту конвейера в `bg_factory_hall_t23.png` (лента там пустая, x ≈ 1260–2120, верх ленты y ≈ 600).
- **Эталоны:** `docs/refs/factory_hall_t23_scale.webp`, `public/assets/img/backgrounds/bg_factory_hall_t23.png`.
- **Следи:** масштаб пряников соответствует ленте на фоне; низ фигур — по одной линии.

### 2.2 `konditer_panic_sheet.png` — Кондитер в панике

- **Размер:** 1536×768, лист 4×2 кадра по 384×384, прозрачный фон — **так же, как** `konditer_papers_sheet.png`
  (тот же масштаб фигуры, ноги на той же линии в каждом кадре).
- **Что:** `{KONDITER}` мечется: кадры 1–4 — хватается за колпак одной рукой, в другой мнёт бумаги; кадры 5–8 —
  бумаги разлетаются из рук, он пытается их поймать. Рот открыт, брови домиком. Смотрит вправо-вниз (на зрителя),
  как на эталоне.
- **Зачем:** вступительный разговор при входе в цех — «Соль! Опять соль!». Сейчас он стоит спокойно с бумагами,
  и паника не читается.
- **Эталоны:** `public/assets/img/characters/konditer_papers_sheet.png`, `public/assets/img/characters/konditer_walk_side_sheet.png`.
- **Следи:** размер и положение ног как на `konditer_papers_sheet.png`; 8 кадров — плавная петля.

### 2.3 `prop_factory_valve_on.png` и `prop_factory_glaze_flow.png` — бак ожил

- `prop_factory_valve_on.png`, 160×160, прозрачный: тот же вентиль, что в руках Пряни на
  `pryanya_strike_sheet.png` (тёмно-зелёный чугун, ржавчинки), вид спереди — встанет в пустое гнездо бака.
- `prop_factory_glaze_flow.png`, 120×320, прозрачный: струя белой ванильной глазури из трубы вниз, густая,
  с блеском, без брызг вокруг.
- **Зачем:** после того как Ксюша ставит вентиль, бак сейчас не меняется. Игрок должен увидеть, что глазурь пошла.
- **Эталоны:** `public/assets/img/characters/pryanya_strike_sheet.png`, `public/assets/img/backgrounds/bg_factory_hall_t23.png`
  (гнездо — круглое отверстие на боку бака).

## 3. Портреты-эмоции в диалогах — третья очередь

Новые реплики цеха помечены эмоциями, а нарисованных эмоций у Кондитера нет совсем, у Пряни — только «рад».
Сейчас вместо них показывается обычный портрет. Формат — как `public/assets/img/portraits/pryanya_happy.webp`:
**576×384**, прозрачный фон, персонаж по пояс, крупно, занимает правые две трети кадра.

| Файл | Кто | Эмоция и поза |
|---|---|---|
| `konditer_scared.webp` | `{KONDITER}` | паника: глаза-блюдца, колпак съехал, прижимает к груди мятые бумаги |
| `konditer_surprised.webp` | `{KONDITER}` | удивлён: брови вверх, усы топорщатся, замер с поднятой рукой |
| `konditer_sad.webp` | `{KONDITER}` | растерян и грустен: опустил плечи, смотрит в сторону, бумаги повисли |
| `konditer_happy.webp` | `{KONDITER}` | тепло улыбается, снял колпак и прижал к груди |
| `pryanya_embarrassed.webp` | `{PRYANYA}` | пойман: смущённо улыбается, чешет затылок, другой рукой прячет за спиной вентиль |
| `pryanya_sad.webp` | `{PRYANYA}` | обижен: обнимает вентиль, смотрит исподлобья, уголки рта вниз |
| `pryanya_angry.webp` | `{PRYANYA}` | упрямится: прижимает вентиль к груди обеими руками, нахмурился |
| `pryanya_surprised.webp` | `{PRYANYA}` | изумлён: глаза круглые, брови-глазурь подскочили |

**Следи:** дизайн как на эталонах из §0; у Пряни в «обижен» и «упрямится» вентиль тот же, что на `pryanya_strike_sheet.png`.

## 4. Для автора: куда положить и как включить

> **12.12.2026: всё из §1–§3 пришло и подключено** (манифест, `src/scenes/factory/hall.ts`: `cookie_rows`, `valve_on`,
> `glaze_flow`, `konditer_panic`; эмоции — `characters.json → moods`).

| Файл | Куда | Запись в `public/data/assets.json` |
|---|---|---|
| `close_hide.png` | `public/assets/img/backgrounds/` | `{ "key": "close_hide", "path": "img/backgrounds/close_hide.png", "kind": "image", "levels": ["FACTORY"] }` |
| `hide_cookie.png`, `hide_pryanya_blink.png`, `hide_pryanya_peek.png` | `public/assets/img/props/` | ключи `hide_cookie`, `hide_pryanya_blink`, `hide_pryanya_peek`, так же `"kind": "image"`, `"levels": ["FACTORY"]` |
| §2 | `public/assets/img/props/` и `public/assets/img/characters/` | Claude встроит в сцену (точки на фоне и лист анимации) |
| §3 | `public/assets/img/portraits/` | добавить в `public/data/characters.json` → `moods` |

Мини-игра подхватит картинки §1 сама: если `hide_cookie` есть, вместо заглушки рисуются картинки; если есть
`close_hide`, нарисованная кодом лента скрывается. Картинки больше 200 КБ перегнать в WebP скриптом
`tools/assets/png_to_webp.py`.
