# Замок-пятнашки на клетке: картинки. Задание для ChatGPT

> 12.12.2026. Статус: **[PROPOSED]**. В башне Часовни шпиц освобождает Ксюшу из золотой клетки, собирая
> кодовый замок-пятнашки внизу дверцы (`P-LOCK15`, правило — `docs/GAMEPLAY.md` §12б). Пока картинок нет, игра
> рисует пластину и плашки кодом. Код готов принять картинки из этого задания без правок: достаточно положить
> файлы и добавить их в манифест (§4).

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`**. Только читать, ничего не менять.

**Эталоны манеры (открой перед первой картинкой и держи в голове):**
`docs/refs/PREVIEW_SCREENSHOT7_493907.png`, `docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.
Стиль игры: мультфильм 1930-х в диснеевской подаче, тёплая покраска, мягкая тёмно-коричневая контурная линия,
лёгкая фактура. Не пиксель-арт, не 3D, не аниме.

**Эталоны этой сцены:**
- башня, где стоит клетка: `public/assets/img/backgrounds/bg_tower_mechanism_t23.webp`;
- золотая клетка: `public/assets/img/props/prop_tower_cage_front.webp`, `public/assets/img/props/prop_tower_cage_back.webp`;
- медь и латунь механизма крупно: `public/assets/img/backgrounds/close_gears.webp`;
- стопор (шестерёнка), которым близнецы заклинили дверцу: `public/assets/img/props/prop_cage_stopper.png`.

**Общие правила для всех картинок:**
- **никаких букв и цифр** — цифры на плашках рисует игра;
- предметы — на **прозрачном фоне** (или ровном зелёном `#00FF00`, если прозрачность не выходит), без шахматки;
- одна картинка за ответ → самопроверка по строке «Следи» → короткий отчёт → ждёшь «ок» автора;
- отдавай PNG без уменьшения, под именем из задания. Записывать в репозиторий не нужно — автор сохранит сам.

**Как устроена игра (чтобы понимать, что рисуешь):** крупный план низа дверцы клетки. На дверце — медная пластина
замка с квадратным углублением. В углублении сетка 4×4: 15 одинаковых медных плашек и одно пустое окно. Игрок
двигает плашки, чтобы выстроить цифры 1–15 по порядку. Игра сама ставит плашки в сетку, пишет на них цифры,
подсвечивает плашки «на месте» и рисует прорезь стопора в правом нижнем углу. Поэтому нужны **три отдельные
картинки**: одна пустая плашка, пустая пластина и фон.

## 1. `lock15_tile.png` — одна медная плашка (рисовать первой)

- **Размер:** 512×512, прозрачный фон. Плашка занимает весь кадр с полями **8 px** со всех сторон.
- **Что:** квадратная плашка из тёплой полированной латуни со скруглёнными углами (радиус ≈ 60 px), лёгкий скос по
  краю (светлая кромка сверху-слева, тёмная снизу-справа), четыре маленькие заклёпки в углах (≈ 40 px от краёв).
  Центр — **ровное гладкое поле** без гравировки: туда игра напишет крупную тёмно-коричневую цифру.
- **Цвет:** середина плашки — светлая медово-золотая латунь (около `#c99446`), чтобы тёмная цифра читалась.
- **Следи:** нет цифр, букв, узоров в центре; плашка строго квадратная и вид строго спереди; без тени под плашкой.

Промпт (английский):
`Game UI sprite on transparent background, 512x512, 1930s cartoon style with soft dark-brown outlines and warm
painted shading. A single square sliding-puzzle tile made of polished warm brass, rounded corners, a gentle bevel
(light upper-left edge, darker lower-right edge), four tiny rivets in the corners. The centre is a smooth plain
honey-gold field, completely empty. Straight front view, tile fills the frame with an 8 px margin.
No numbers, no letters, no engraving, no shadow, no text.`

## 2. `lock15_plate.png` — пластина замка с пустым углублением ✎

- **Размер:** 1024×1024, прозрачный фон вокруг пластины.
- **Что:** квадратная медная пластина кодового замка, прикрученная к золотой клетке. Рамка шириной **≈ 82 px**
  по периметру: тёмная старая медь, по углам четыре крупные заклёпки, по рамке — тонкий гравированный орнамент
  в духе циферблата Часовни (риски, завитки, без цифр). Сверху по центру рамки — маленькая шестерёнка-эмблема,
  как у стопора.
- **Углубление (важно, по нему игра ставит плашки):** ровный квадрат **860×860 px строго по центру**
  (от 82 до 942 px по обеим осям), с тёмным, почти чёрно-коричневым плоским дном (около `#3a2216`) и мягкой
  внутренней тенью по краю. Дно **пустое**: без плашек, без сетки, без прорези, без замочной скважины.
- **Эталоны:** `public/assets/img/props/prop_cage_stopper.png`, `public/assets/img/backgrounds/close_gears.webp`,
  готовая `lock15_tile.png` (та же латунь, но пластина темнее и старше).
- **Следи:** углубление квадратное, по центру и пустое; рамка одинаковой ширины со всех сторон; нет цифр.

Промпт:
`Game prop on transparent background, 1024x1024, 1930s cartoon style with soft dark-brown outlines, same brass
look as the previous tile but older and darker. A square brass combination-lock plate bolted to a golden bird cage.
An even frame about 82 px wide all around: dark aged copper-brass with four large rivets in the corners and a thin
engraved clock-face ornament (tick marks and swirls, no numbers), a small gear emblem at the top centre of the frame.
Inside the frame, a perfectly square recessed well exactly centred, 860x860 px, with a flat, plain, very dark brown
floor and a soft inner shadow along its edges. The well is completely empty. Straight front view.
No tiles, no grid, no keyhole, no numbers, no letters, no text.`

## 3. `close_lock15.png` — фон крупного плана

- **Размер:** 1536×1024, без прозрачности.
- **Что:** вид совсем близко, с высоты шпица, на низ дверцы золотой клетки в полутёмной башне. Вертикальные золотые
  прутья клетки, нижняя перекладина дверцы, деревянный пол башни. За прутьями внутри клетки — мягкая тень и тёплый
  отсвет (там сидит Ксюша, но **её не видно**). Сзади размыто — медный механизм башни и тёплый свет фонаря.
- **Разметка (важно, иначе интерфейс ляжет на детали):**
  - игра кладёт пластину замка в квадрат **x 240–990, y 215–965**: здесь — спокойная поверхность дверцы и прутья,
    без мелких деталей и ярких бликов (пластина ляжет сверху);
  - **верх 0–200 px** — тёмный и спокойный: там заголовок и правило;
  - **правая треть, x 1080–1490, y 300–660** — спокойная и тёмная: там счётчик ходов и две кнопки.
- **Не рисуй:** пластину замка, плашки, персонажей, лапы, руки.
- **Эталоны:** `public/assets/img/backgrounds/bg_tower_mechanism_t23.webp`, `public/assets/img/props/prop_tower_cage_front.webp`.
- **Следи:** прутья того же золота, что у клетки в башне; общий тон тёмный и тёплый, чтобы медная пластина
  и плашки выделялись; верх и правая треть без деталей.

Промпт:
`Close-up background for a point-and-click game, 1536x1024, 1930s cartoon style with soft dark-brown outlines and
warm painted shading. A very low, dog's-eye view of the bottom of a golden bird-cage door inside a dim old clock tower:
vertical golden cage bars, the lower crossbar of the door, worn wooden floorboards. Inside the cage, behind the bars,
only soft shadow and a warm glow, nobody visible. Behind, a softly blurred copper clock mechanism and warm lantern
light. The left two thirds of the frame is calm door surface and bars without small details; the top strip and the
right third are calm and dark. Overall dark warm tone. No lock, no tiles, no characters, no paws, no hands, no text.`

## 4. Для автора: куда положить и как включить

| Файл | Куда | Запись в `public/data/assets.json` → `entries` |
|---|---|---|
| `close_lock15.png` | `public/assets/img/backgrounds/` | `{ "key": "close_lock15", "path": "img/backgrounds/close_lock15.png", "kind": "image", "levels": ["CHAPEL"] }` |
| `lock15_plate.png` | `public/assets/img/props/` | `{ "key": "lock15_plate", "path": "img/props/lock15_plate.png", "kind": "image", "levels": ["CHAPEL"] }` |
| `lock15_tile.png` | `public/assets/img/props/` | `{ "key": "lock15_tile", "path": "img/props/lock15_tile.png", "kind": "image", "levels": ["CHAPEL"] }` |

Порядок: положить PNG, добавить записи в манифест (путь `.png`), затем `python3 tools/assets/png_to_webp.py` —
скрипт перегонит тяжёлые PNG в WebP и сам поправит пути. Запись без файла роняет тест
`tests/assets/manifestFiles.test.ts`, поэтому добавлять записи только вместе с картинками. Можно просто прислать картинки Claude — он положит и подключит.

Что подхватится само (`src/puzzles/screens/FifteenScreen.ts`, `LevelScene.ts → CLOSEUP_BG`):
- `close_lock15` — фон под экраном замка;
- `lock15_plate` — вместо нарисованной кодом рамки; углубление 860×860 в картинке 1024×1024 совмещается с сеткой;
- `lock15_tile` — вместо нарисованных плашек; цифры, подсветка «на месте» и подсказки рисуются поверх.
Любую из трёх можно прислать отдельно: недостающие игра продолжит рисовать кодом.
