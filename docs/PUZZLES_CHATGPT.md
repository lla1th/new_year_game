# Загадки: у каждой свой облик — задание для ChatGPT (25 картинок ★ и 2 ☆)

> 22.12.2026. Статус: **[APPROVED]**, картинки нарисованы и подключены 22.12.2026 (ветка `v0.0.3`). Автор отклонил макет, где все мини-игры сидят в одинаковом бархатном окне
> с латунной рамкой: «дизайн очень одинаковый». Здесь у каждой загадки своя вещь, форма, цвет и точка зрения.
> Старые фоны `close_*.webp` будут заменены. Правила, сложность и тексты загадок не меняются.
> **★ — нужны** (№ 1–23, 26, 27), **☆ — по желанию** (№ 24–25).

## 0. Для ChatGPT: как работать

Репозиторий `lla1th/new_year_game`. Только читать, ничего не менять. Прочитай только этот файл.
**Не читай** `docs/archive/`. Если автор приложил этот файл и схемы к сообщению, бери их из сообщения.

**Эталоны манеры** (открой перед первой картинкой): `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и
`public/assets/img/backgrounds/close_compartment.png`. Бери оттуда контур, мазок и объём, **но не цвет и не рамку**.

**Схемы раскладки** — `docs/prompts/layouts/puzzles/<имя>.png`, по одной на каждый фон. Прикладывай схему к запросу.
Бежевое — пустое игровое поле, оранжевое — предмет или кнопка, голубое — спокойное место под текст, коричневый угол
справа сверху — место для кнопок «?» и «×». Схема задаёт только места: её цвета и прямоугольники на картинку не переносить.

**Порядок.** Рисуй подряд с № 1. **После № 3 остановись и жди автора**: это проба, три самых разных образа.
После слова «дальше» рисуй остальное без остановок, несколько картинок за ответ. После каждой — самопроверка по §5 и строка
`N. <имя файла> — готово` или `N. <имя файла> — готово, но: <что не вышло>`. Не прошла — переделай, не больше двух попыток.
В конце ответа: `Дальше: N. <имя>`. Не открылся эталон или схема — не рисуй наугад, напиши об этом.

**Отдача.** PNG в чате под именем из задания, без уменьшения. Автор сохранит в `docs/chatgpt_out/`.

## 1. Чем загадки отличаются

| Загадка | Что это за вещь | Точка зрения | Цвета |
|---|---|---|---|
| Замок хранителя | механическая сова: шестерёнки в её глазницах | прямо в морду | зелёная патина, лунный голубой |
| Вокзальное табло | станционный щит на цепях под метелью | снизу вверх | чернильно-синий, янтарные лампы |
| Срочные заказы | кухонный стол в муке | строго сверху | светлый: сливки, корица, мята |
| Доска дела | раскрытый саквояж сыщика | чуть сверху | табачная кожа, пробка, изумруд |
| Хронология теней | театр теней | из зала | чёрная бумага, медовый свет |
| Иней на снимке | замёрзшее окно купе снеговика | прямо | белый, ледяной голубой |
| Питание гирлянды | распахнутый электрошкаф в снегу | прямо | бирюзовый, медные провода |
| Завал на складе (вместо «Складской пробы») | склад с рельсом, поддоны и тележка | прямо, как сцена | сизый полумрак, мятная тележка |
| Который из них Пряня? (вместо «Пряток») | пряничная машина с двумя лентами | прямо | розовая карамель, мята |
| Пятнашки | навесной замок между прутьями клетки | снизу, глазами шпица | золото на фиолетовой ночи |
| След Василисы (вместо «Лесного эха») | нетронутый снег на развилке, следы под порошей | с высоты, глазами совы | лунный голубой, тёмные ели, красные ягоды |
| Вопросы пассажиру | блокнот Ксюши поверх купе | из-за блокнота | кремовая бумага, у каждого купе свои |

Тир остаётся как есть: у него уже свой облик.

## 2. Общие блоки промптов

Вставляй блок целиком вместо его имени.

```
[PZ_SCENE]
STYLE: full-screen background for one puzzle of a cozy winter fairy-tale point-and-click adventure. Hand-painted 2D
cartoon, lively dark ink outline of varying weight (thicker on the silhouette), soft painted shading in 2-3 tones, rich hand-made texture. Take the
drawing manner from the attached references, but use ONLY the colors named in SUBJECT.
FORMAT: opaque landscape PNG, 16:9 composition (1920x1080). If only 3:2 is available, keep the whole composition inside
the central 16:9 band and simply continue the scenery above and below it. The scene fills the picture edge to edge.
LAYOUT: follow the attached layout image for POSITIONS only. Every zone listed below stays calm, evenly lit and empty: the
game puts its own pieces and words there. Rich details live only between and around the zones. The top right corner
(x 84-100%, y 0-14%) is calm and empty. Nothing important in the lowest 6%.
AVOID: any letters, numbers or signs, characters, animals, hands, buttons, user interface, grid lines inside the zones,
a rectangular brass frame around the picture, burgundy velvet, corner screws, photorealism, 3D render, flat vector style.
```

```
[PZ_SPRITE]
STYLE: game object of a cozy winter fairy-tale point-and-click adventure. Hand-painted 2D cartoon, lively dark ink
outline of varying weight (thicker on the silhouette), soft painted shading in 2-3 tones, light from the top left.
FORMAT: PNG 1536x1024, fully TRANSPARENT background (real alpha), strict front view, nothing cropped. If several objects
are asked for, place them on an even invisible grid with wide empty gaps, all the same size and the same light.
AVOID: letters, numbers, background, checkerboard, shadow on the ground, glow outside the object, photorealism,
3D render, flat vector style.
```

## 3. Нужные картинки ★

### Проба: № 1–3, потом стоп

#### 1. ★ `pz_gears_bg.png` — механическая сова (Замок хранителя)
```
[PZ_SCENE]
SUBJECT: the face and chest of a huge old mechanical owl built into a tower cabinet door, filling the whole
picture, strict front view and perfectly symmetric. Copper feathers covered with green-teal patina, thin moonlit pale-blue
highlights, deep night teal shadows. Two big round eye sockets are EMPTY dark shallow recesses: two gears will turn there.
Between the eyes and down to the chest a smooth dark plate. A small beak-shaped shelf across the chest. The left wing holds
a real crank handle, the right wing holds a round lock with a keyhole. Mysterious but kind, like a sleepy guardian.
EMPTY ZONES (percent of the 16:9 picture, exactly as in the attached layout image):
- left eye socket, a perfect circle: x 23.25-36.75%, y 26-50%
- right eye socket, a perfect circle, same size: x 63.25-76.75%, y 26-50%
- smooth dark plate for the gears: x 38-62%, y 24-60%
- shelf for four spare gears, no gears on it: x 32-68%, y 64-76%
- the crank handle is drawn here: x 4-17%, y 34-66%
- the lock is drawn here: x 83-96%, y 34-66%
- calm brow plate: x 30-70%, y 3-13%
- calm place: x 22-48%, y 80-92%
- calm place: x 52-78%, y 80-92%
```
Схема: `gears.png`. Шестерёнки ставит игра. Следи: глазницы одного размера, на одной высоте и пустые.

#### 2. ★ `pz_signals_bg.png` — станционный щит (Вокзальное табло)
```
[PZ_SCENE]
SUBJECT: a big old railway signal board hanging on heavy chains from a snowy station roof, seen slightly from below on a
blizzard night. Ink-blue and graphite iron, thick frost and icicles on the upper edge, far amber lights of the tracks, white
steam and slanting snow behind. The left part is one large square iron plate, completely smooth. To the right of it, a
separate narrow iron board with an empty dark window, held by its own chains.
EMPTY ZONES (percent of the 16:9 picture, exactly as in the attached layout image):
- the large smooth iron plate, a perfect square: x 8-50%, y 11-86%
- empty dark window for the time: x 56-90%, y 26-46%
- calm night sky: x 56-82%, y 5-18%
- calm smooth iron: x 56-94%, y 50-64%
- calm smooth iron: x 56-74%, y 70-84%
- calm smooth iron: x 76-94%, y 70-84%
```
Схема: `signals.png`. Лампы — отдельно, № 12.

#### 3. ★ `pz_bake_bg.png` — кухонный стол (Срочные заказы)
```
[PZ_SCENE]
SUBJECT: a baker's wooden table seen STRICTLY FROM ABOVE, bright and warm: pale creamy wood, scattered flour, cinnamon sticks,
star anise, a mint-green linen towel, a rolling pin at the edge. This is the lightest picture of the set. In the middle a
clean floury area for a baking tray and above it a sheet of clean cream paper held by a wooden clothespin. Along the right
side, one under another, three real things seen from above: a small open iron oven with glowing coals, a round copper bowl
of white icing with a brush, an open mint-green gift box lined with paper.
EMPTY ZONES (percent of the 16:9 picture, exactly as in the attached layout image):
- clean floury area: x 26-70%, y 38-76%
- the clean sheet of paper: x 26-70%, y 5-32%
- the oven is drawn here: x 74-97%, y 17-39%
- the icing bowl is drawn here: x 74-97%, y 42-64%
- the gift box is drawn here: x 74-97%, y 67-89%
- clean table: x 4-21%, y 18-40%
- clean table: x 4-21%, y 43-65%
- clean table: x 4-21%, y 68-90%
- clean table: x 4-22%, y 4-14%
- clean table: x 38-58%, y 80-92%
```
Схема: `bake.png`. Противень и печенье — отдельно, № 13–14.

### Фоны: № 4–11

#### 4. ★ `pz_verdict_bg.png` — саквояж сыщика (Доска дела)
```
[PZ_SCENE]
SUBJECT: a wide open vintage detective suitcase lying on a train table, filling the picture. The raised lid is lined with plain
honey-colored cork: it is the pin board. The lower part is divided into three open pockets lined with emerald green cloth.
Tobacco-brown worn leather, stitched edges, old blank luggage stickers without words, a magnifying glass and a ball of red
thread squeezed between the pockets and the edge. Warm lamp light from the left.
EMPTY ZONES (percent of the 16:9 picture, exactly as in the attached layout image):
- empty cork, no pins, no papers: x 8-92%, y 15-68%
- calm leather edge of the lid: x 20-80%, y 3-11%
- empty pocket: x 8-34%, y 77-91%
- empty pocket: x 37-63%, y 77-91%
- empty pocket: x 66-92%, y 77-91%
```
Схема: `verdict.png`. Карточки — № 22. Пробка должна быть ровной: поле под ней прокручивается.

#### 5. ★ `pz_deduce_bg.png` — театр теней (Хронология двух теней)
```
[PZ_SCENE]
SUBJECT: a homemade paper shadow theater seen from the audience in a dark room. Layers of black and dark-indigo cut paper form the
stage: snowy fir trees, town roofs and stars around the edges. In the middle one wide screen of thin paper glows with soft
honey light from behind, brighter in the center, no shadows on it. In front of the screen a long plain wooden ledge.
Only black, indigo and honey light, strong contrast.
EMPTY ZONES (percent of the 16:9 picture, exactly as in the attached layout image):
- the glowing paper screen, completely empty: x 8-92%, y 16-50%
- the plain ledge, empty: x 6-94%, y 54-78%
- calm dark paper: x 25-75%, y 3-12%
- calm dark paper: x 6-33%, y 81-93%
- calm dark paper: x 36-64%, y 81-93%
```
Схема: `deduce.png`. Следи: на экране **нет никаких силуэтов** — это выдало бы разгадку.

#### 6. ★ `pz_frost_bg.png` — замёрзшее окно (Иней на снимке)
```
[PZ_SCENE]
SUBJECT: a frozen train window seen straight on from inside a snowman's cabin. White, ice-blue and a little silver. Lacy frost
ferns grow from the edges to the middle. On the right a clean square sheet of clear dark-blue ice, and only the white paper
corners of an instant photo stick out from under it. Frozen into the frost at the edges: a small straw sun hat, a paper
cocktail umbrella, a wooden ice-cream stick. Icicles on the brass window frame, cold night light. The photo picture itself is
hidden by the ice.
EMPTY ZONES (percent of the 16:9 picture, exactly as in the attached layout image):
- the square sheet of dark-blue ice, perfectly flat: x 50-92%, y 16-91%
- even pale frost: x 5-45%, y 8-34%
- even pale frost: x 5-17%, y 42-60%
- even pale frost: x 19-31%, y 42-60%
- even pale frost: x 33-45%, y 42-60%
- even pale frost: x 12-38%, y 72-86%
```
Схема: `frost.png`. Фигурки, лёд и инструменты — № 15–17.

#### 7. ★ `pz_wires_bg.png` — электрошкаф (Питание гирлянды)
```
[PZ_SCENE]
SUBJECT: an old electric cabinet standing in deep snow behind a winter fair, both doors wide open to the left and to the right.
Chipped turquoise paint, copper wires and porcelain insulators, snow caps on top, dim unlit garlands in the dark blue night
around. The inside is one large square panel of dark slate. On the inner side of the left door a clean sheet of paper under
a clip. On the inner side of the right door three empty round porcelain sockets, one under another.
EMPTY ZONES (percent of the 16:9 picture, exactly as in the attached layout image):
- the slate panel, a perfect square, no wires on it: x 30-72%, y 12-87%
- the clean paper: x 4-25%, y 14-72%
- empty round socket: x 81-90%, y 20-36%
- empty round socket: x 81-90%, y 40-56%
- empty round socket: x 81-90%, y 60-76%
- calm turquoise metal: x 77-95%, y 80-92%
```
Схема: `wires.png`. Лампочки — № 18.

#### 8. ★ `pz_sacks_bg.png` — склад с лебёдкой (Завал на складе)
```
[PZ_SCENE]
SUBJECT: a tall old warehouse loft of a gingerbread factory, straight front view like a small stage. Dusky grey-blue stone and dark
wood, moonlight from a small open window high above, one warm orange lantern at the left edge. A thick iron rail runs across
the whole width in the upper part, y 15-20%. Under it, on the floor in one row: THREE low wooden pallets, all the same, and on
the right ONE mint-green iron cart on wheels with low sides. The tall space above each pallet and above the cart is empty wall.
On the front of each pallet hangs one blank wooden tag. A little flour is spilled on the floor.
EMPTY ZONES (percent of the 16:9 picture, exactly as in the attached layout image):
- empty wall above the first pallet: x 4-23%, y 24-79%
- empty wall above the second pallet: x 27-46%, y 24-79%
- empty wall above the third pallet: x 50-69%, y 24-79%
- empty wall above the cart floor: x 75-96%, y 24-79%
- blank wooden tag: x 5-22%, y 83-92%
- blank wooden tag: x 28-45%, y 83-92%
- blank wooden tag: x 51-68%, y 83-92%
- calm dark beams: x 4-60%, y 2-13%
- calm dark beams: x 64-82%, y 2-14%
```
Схема: `sacks.png`. Низ каждой зоны — верх поддона или дно тележки. Мешков, крюка и верёвки на фоне нет: они — № 19.

#### 9. ★ `pz_hide_bg.png` — пряничная машина (Который из них Пряня?)
```
[PZ_SCENE]
SUBJECT: a whimsical candy machine shaped like a gingerbread house, filling the whole picture, strict front view. It has TWO long
conveyor belts one above the other, like two shelves: the top of the upper belt is at y 53%, the top of the lower belt is at
y 89%. Behind both belts a calm caramel-pink wall. Mint-green pipes, white icing swirls, glass tubes with candy balls and
candy-cane columns only at the far left edge, at the right side and between the zones. Soft evening light. Colors: caramel
pink, mint, cream, a little chocolate brown.
EMPTY ZONES (percent of the 16:9 picture, exactly as in the attached layout image):
- even pink wall above the upper belt, empty: x 4-76%, y 24-52%
- even pink wall above the lower belt, empty: x 4-76%, y 60-88%
- calm darker pink wall: x 4-76%, y 3-20%
- calm mint metal: x 79-97%, y 24-40%
- one blank sheet of cream paper stuck to the machine: x 79-97%, y 46-92%
```
Схема: `hide.png`. Пряников не рисуй: они — № 26 и 27.

#### 10. ★ `pz_lock_bg.png` — клетка глазами шпица (Пятнашки)
```
[PZ_SCENE]
SUBJECT: a low view from the floor, as a small dog sees it: enormous golden cage bars rise up and lean together far above, thick and
shiny, with a round golden base ring at the bottom. Behind the bars a violet night inside a clock tower, a big round
moonlit window and blurred gears. The space between the two middle bars is wide and dark. Colors: gold and deep violet.
EMPTY ZONES (percent of the 16:9 picture, exactly as in the attached layout image):
- wide dark empty space for a big padlock: x 30-70%, y 17-88%
- calm violet darkness: x 4-26%, y 17-60%
- calm violet darkness: x 75-96%, y 42-56%
- calm violet darkness: x 75-96%, y 61-75%
```
Схема: `lock.png`. Следи: ни Ксюши, ни шпица, ни лап. Сам замок — № 20.

#### 11. ★ `pz_tracks_bg.png` — заснеженная развилка (След Василисы)
```
[PZ_SCENE]
SUBJECT: a snowy clearing in a deep winter forest at night, seen from high above, as an owl on a branch sees it (steep view, about 65
degrees down). THREE equally wide snowy paths leave the bottom center: one goes up-left, one straight up, one up-right, and
each disappears between dark firs. The snow on the paths is smooth, fresh and untouched, pale blue in the moonlight. Between
the paths: round snowy fir tops, stumps with snow caps, bushes with frozen red berries. In the lower left corner a large flat
snow-covered stone with an even top. Colors: pale moonlit blue, deep blue-green firs, tiny red accents.
EMPTY ZONES (percent of the 16:9 picture, exactly as in the attached layout image):
- left path, a straight even band about 14% wide: from (50%, 84%) to (10%, 27%)
- middle path, a straight even band about 14% wide: from (50%, 72%) to (50%, 16%)
- right path, a straight even band about 14% wide: from (50%, 84%) to (90%, 27%)
- the even top of the stone: x 3-22%, y 62-93%
- calm dark firs: x 4-32%, y 3-13%
- calm dark firs: x 74-97%, y 76-92%
```
Схема: `tracks.png`, бежевые полосы — тропы. Эталон места: `public/assets/img/backgrounds/bg_forest_t23.webp`.
Следи: **на снегу нет ни одного следа**, их ставит игра. Тропы одинаковы: ни одна не светлее и не шире.

### Предметы: № 12–23 и 26–27

#### 12. ★ `pz_signals_lamp.png` — лампа щита, два состояния
```
[PZ_SPRITE]
SUBJECT: two identical round railway signal lamps side by side. Each has a thick black iron ring with a small visor on top and a
ribbed glass lens. LEFT lamp is off: dark blue-grey glass. RIGHT lamp is on: bright amber glass with a cream center. Shape,
size and angle are exactly the same.
```

#### 13. ★ `pz_bake_tray.png` — противень
```
[PZ_SPRITE]
SUBJECT: one empty dark steel baking tray seen strictly from above, wide rectangle with rounded corners and two small handles,
about 1400x800 px, with three equal round shallow hollows in one row, evenly spaced. Nothing on the tray.
```

#### 14. ★ `pz_bake_cookies.png` — печенье, 3 формы × 3 состояния
```
[PZ_SPRITE]
SUBJECT: nine cookies seen strictly from above on a grid of 3 columns and 3 rows. Columns: a bell, a five-pointed star, a fir tree.
Row 1: raw pale dough. Row 2: baked golden brown. Row 3: baked with smooth white icing and a few mint and pink dots. In every
column the outline stays exactly the same from row to row.
```

#### 15. ★ `pz_frost_pieces.png` — пять стеклянных игрушек
```
[PZ_SPRITE]
SUBJECT: five small blown-glass Christmas ornaments on a grid of 3 columns and 2 rows, the last cell is empty: a red ball, a golden
star, a green fir tree, a violet gift box with a bow, an ice-blue faceted diamond. Glossy glass, one soft highlight. Each
silhouette is very different, bold and readable at 40x40 px on dark-blue ice.
```

#### 16. ★ `pz_frost_ice.png` — ледяная корка, два слоя
```
[PZ_SPRITE]
SUBJECT: two square ice tiles side by side, each about 640x640 px with slightly rounded corners. LEFT: a thin transparent ice crust with
light frost only along the edges and a clear center. RIGHT: a thick crust, wider white frost edges, two cracks, the center is
still transparent enough to see an object through it. Semi-transparent alpha inside, very pale blue.
```

#### 17. ★ `pz_frost_tools.png` — три инструмента
```
[PZ_SPRITE]
SUBJECT: three objects in one row, equal size: a small silver ice hammer with a wooden handle; a glass snow globe with a white
whirlwind inside; two knitted mittens, one red and one blue, placed crosswise as if swapping places. Bold shapes, readable at
64x64 px on pale frost.
```

#### 18. ★ `pz_wires_bulbs.png` — лампочки гирлянды, выключены и горят
```
[PZ_SPRITE]
SUBJECT: six round old-fashioned light bulbs with porcelain bases on a grid of 3 columns and 2 rows. Columns: red, yellow, blue glass.
Top row is off: dark muted glass. Bottom row is on: bright glass with a light center. Same shape and angle in all six. The
front of every bulb is smooth: a small symbol will be placed there.
```

#### 19. ★ `pz_sacks_set.png` — мешки и крюк
```
[PZ_SPRITE]
SUBJECT: five objects on a grid of 3 columns and 2 rows, the last cell is empty. Cells 1-4: FOUR fat burlap sacks of exactly the same shape,
size and light, low and wide (about 440x330 px) so that they can stand on top of each other, tied with a rope. Cell 1: warm
cream sack, a big embroidered red-and-white candy cane on the front. Cell 2: blue-grey sack, a big embroidered dark-blue salt
shaker. Cell 3: ochre sack, a big embroidered golden wheat ear with a green ribbon. Cell 4: plain brown sack completely
covered with white flour dust, NO picture on it. Cell 5: an iron lifting hook on a short piece of rope. The embroidery is
bold and readable at 60x60 px.
```

#### 20. ★ `pz_lock_plate.png` — навесной замок
```
[PZ_SPRITE]
SUBJECT: one enormous golden padlock, front view, on a SQUARE 1024x1024 canvas. The body is a plump rounded square with small paw-print
ornaments in its four corners and a thick shackle visible above it. In the middle of the body a recessed empty dark square,
perfectly even, about 700x700 px, with straight sides: sliding tiles will be placed there. No keyhole.
```
Плашки остаются прежние (`lock15_tile.webp`).

#### 21. ★ `pz_tracks_prints.png` — следы на снегу
```
[PZ_SPRITE]
SUBJECT: six kinds of tracks pressed into snow, seen strictly from above, on a grid of 3 columns and 2 rows, every track points UP. Each
is a soft dent: deep blue-violet inside, a thin light rim at the lower edge, no snow around it, no outline. Cell 1: ONE cat
paw print, round, a wide pad and four round toes, NO claw marks. Cell 2: ONE fox paw print, narrow and long, four toes, sharp
claw marks. Cell 3: ONE small fluffy dog paw print, round, four toes, short claw marks. Cell 4: one hare group, two long hind
prints side by side in front and two small round prints one behind the other below them. Cell 5: one crow print, three thin
toes forward and one back. Cell 6: a straight vertical shallow groove left by a dragged sack, same width at the top and at
the bottom. All six are readable at 60x60 px and clearly different from each other.
```
Главное: у кошки **нет когтей**, у лисы и собаки они есть. На этом держится загадка.

#### 22. ★ `pz_verdict_cards.png` — бумажки сыщика
```
[PZ_SPRITE]
SUBJECT: four empty paper pieces on a grid of 2 columns and 2 rows, each about 640x420 px, all different: a torn notebook page with faint
lines, a photo card with a white border and a plain sepia middle, a cream railway ticket with notched edges, a white napkin
with a wavy edge. Their centers are plain and light, dark words will be written there. No pins.
```
Кнопку и красную нить рисует игра.

#### 23. ★ `pz_ask_notebook.png` — блокнот Ксюши (Вопросы пассажиру)
```
[PZ_SPRITE]
SUBJECT: one open page of a cozy handmade notebook, front view, almost square, about 1120x1000 px: cream paper with soft edges, a spiral on
the LEFT side, a ribbon bookmark, a tiny pressed fir twig in the lower right corner, a pencil lying along the bottom edge.
The page is plain and light from x 15% to 95% and from y 6% to 84%: questions will be written there.
```
Фоны не нужны: за блокнотом будет купе самого пассажира (`train_fifa.webp` и другие), поэтому пять разговоров тоже разные.

#### 26. ★ `pz_hide_cookies.png` — двенадцать пряников
Приложи к запросу `public/assets/img/props/hide_cookie.webp`: поза, глаза и пропорции отсюда.
```
[PZ_SPRITE]
SUBJECT: twelve gingerbread men on an even grid of 6 columns and 2 rows, all with the same body, pose, size and calm face as in the
attached cookie, each about 220x400 px. They differ ONLY in four details, exactly as listed:
HAIR: "curl" = one big white icing curl on top; "zigzag" = a flat white icing zigzag across the forehead.
SLEEVES: "iced" = white wavy icing on the wrists; "plain" = no icing on the wrists.
BUTTONS: two or three white icing buttons in a vertical line.
BOW: a red bow tie, or no bow tie.
Row 1: (1) curl, iced, 2 buttons, no bow. (2) zigzag, iced, 3 buttons, no bow. (3) zigzag, plain, 2 buttons, bow. (4) curl,
plain, 3 buttons, no bow. (5) curl, iced, 2 buttons, bow. (6) zigzag, iced, 2 buttons, no bow.
Row 2: (7) zigzag, iced, 3 buttons, bow. (8) curl, plain, 2 buttons, no bow. (9) curl, plain, 3 buttons, bow. (10) curl, iced,
3 buttons, no bow. (11) zigzag, plain, 2 buttons, no bow. (12) zigzag, iced, 2 buttons, bow.
```
Следи: сверь каждого по списку. Одна ошибка в завитке, рукаве, пуговицах или бабочке — и загадка не решается.

#### 27. ★ `pz_hide_pryanya.png` — Пряня выдал себя
Приложи `public/assets/img/props/hide_cookie.webp` и `public/assets/img/portraits/portrait_pryanya.png`.
```
[PZ_SPRITE]
SUBJECT: the same gingerbread man in three poses in one row, equal size, about 440x800 px each. He always has one white icing curl on top,
white wavy icing on the wrists, exactly TWO white buttons and no bow tie. Pose 1: stands still, but one eye peeks to the side
and the cheeks are puffed. Pose 2: outraged, mouth open, both hands pointing at his two buttons. Pose 3: gives up, arms
down, a shy crooked smile.
```

## 4. По желанию ☆

#### 24. ☆ `pz_bake_cutters.png` — формочки
```
[PZ_SPRITE]
SUBJECT: three tin cookie cutters seen strictly from above in one row, equal size: a bell, a five-pointed star, a fir tree. The same
outlines as the cookies in the attached pz_bake_cookies image. Thin shiny metal edge, empty inside.
```

#### 25. ☆ `pz_gallery_posters.png` — афиши трёх курсов тира
```
[PZ_SPRITE]
SUBJECT: three vertical carnival posters side by side, each about 440x900 px, worn paper with a decorative edge, no words. Poster 1: a
parade of glowing paper lanterns, warm yellow. Poster 2: flying sleighs over snowy roofs, red and blue. Poster 3: a midnight
blizzard with a moon, violet and white. The lower third of every poster is plain and light.
```

## 5. Самопроверка перед отдачей

- Положи рядом все готовые фоны: ни один нельзя спутать с другим по форме, цвету и точке зрения.
- Нет общей латунной рамки, винного бархата и винтов по углам.
- Нет букв, цифр, персонажей и нарисованных кнопок.
- Поля и места под текст стоят там, где на схеме, и пустые. Квадрат — действительно квадрат.
- Правый верхний угол спокойный и пустой.
- У предметов настоящая прозрачность. В парах «выключено / горит» форма совпадает.

## 6. Что рисовать не нужно

- **Тир** (кроме афиш), **холодильник** — у них уже свой облик.
- **«Защёлка клетки»** (`P-LATCH`) — в игре больше не используется.
- **Цифры, тексты, провода, нить, подсветку, кольца второго шага у совы, особые фигурки «Инея»** — рисует игра.

## 7. Для Claude: как подключать

- Фоны — `public/assets/img/backgrounds/`, 1920×1080 webp, мобильные копии обычным путём. Предметы — `props/`, нарезать по сетке.
- Загадка рисуется **на весь экран**, общего окна больше нет. Раскладка берётся из процентов этого файла и одна для ПК
  и телефона: кнопка не ниже 12 % высоты, на iPhone 844×390 это 47 точек.
- После получения сверить настоящие места глазниц, квадратов и гнёзд с картинкой и подвинуть поле под неё.
- Сначала показать автору № 1–3 в макете, потом менять код.
