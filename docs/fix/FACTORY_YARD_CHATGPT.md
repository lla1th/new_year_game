# Двор фабрики и новый цех: 12 картинок для ChatGPT

> 23.12.2026. Репозиторий `lla1th/new_year_game`, **ветка `v0.0.3`**. Только читай, ничего не меняй.
> Если файлы приложены к сообщению, бери их оттуда.

## Как работать
1. Иди от 48.1 до 48.12, вопросов не задавай, «ок» не жди. За один ответ сделай столько картинок, сколько сможешь.
2. Одна генерация — одна картинка. Проверь её по строке «Следи». Не вышло — переделай, не больше двух раз.
3. После каждой: `48.N <имя файла> — готово` или `— готово, но: <что не вышло>`. В конце ответа: `Дальше: 48.N <имя>`.
4. Отдавай PNG в чате под именем из задания, без уменьшения. Не открылся образец — не рисуй наугад, напиши путь.

**Схемы** (`docs/prompts/layouts/factory/`) задают только места. Оранжевое — предмет, голубое — оставить пустым и спокойным,
лиловое — пол. Цвета, рамки и подписи схемы на картинку не переносить.

## Общий блок — вставляй в каждый промпт вместо `[STYLE]`
```
STYLE: hand-painted 2D cartoon background for a cozy winter fairy-tale point-and-click adventure, 1930s cartoon charm. Lively
dark-brown ink outline of varying weight, soft painted shading in 2-3 tones, warm lantern light against blue night.
Match the manner of the attached references exactly.
AVOID: letters, numbers, characters, animals, faces, hands, user interface, photorealism, 3D render.
```
Фоны: непрозрачный PNG, композиция 16:9, самый широкий доступный размер. Предметы: настоящая прозрачность, без тени на полу.

## 48.1 `bg_factory_hall_a.png` — левая половина цеха
**Приложи:** `docs/prompts/layouts/factory/hall_a.png`, `public/assets/img/backgrounds/bg_factory_hall_t23.webp`, `docs/cutscenes/intro/i04_factory.png`.
```
[STYLE]
SUBJECT: left half of a grand gingerbread factory workshop, straight front view, wall meets floor at 68% of the height.
Follow the layout image for positions. The room itself is built of gingerbread: big baked-brown wall blocks with white icing
seams, thick candy-cane striped columns, icing dripping from the wooden beams. Left to right: stone arch opening into a dark
blue storage room; two huge gingerbread ovens with icing roofs and brick chimneys, unlit, dark inside; a small messy desk
with papers and a glowing lamp; a big round window with night snow; a tall copper dough mixer with a teal hopper. Glass pipes,
empty, run along the ceiling from the mixer to the right edge. The strip marked KEEP EMPTY is plain wall and floor. The right
edge is plain wall. The machines are switched off. Purple cobblestone floor, calm and empty, with a few flour marks.
```
**Следи:** пол начинается ровно на 68% высоты; вентилей, ленты и пряников нет; трубы стеклянные и пустые, у правого края на высоте 12%.

## 48.2 `bg_factory_hall_b.png` — правая половина цеха
**Приложи:** `docs/prompts/layouts/factory/hall_b.png` и **готовую 48.1**.
```
[STYLE]
SUBJECT: the right half of the SAME room as the attached picture, continuing it to the right: same wall blocks, icing seams,
beams, floor stones, light and the same floor line at 68% of the height. Follow the layout image for positions. Main hero:
one GIANT glaze vat of copper, cream and teal enamel, rising to the ceiling and wider than any other machine, with a round
glass window showing it is empty, and one round brass socket low on its front where a valve wheel is missing. Glass pipes,
empty, enter from the left edge and go into the vat. Then a red-and-white candy spiral slide coming down to a packing table
with ribbon rolls and open gift boxes, then big blue double doors with a pine garland. The strip marked KEEP EMPTY is plain wall
and floor. The left edge is plain wall. The machines are switched off.
```
**Следи:** рядом с 48.1 это одна комната; бак — самый большой предмет цеха; круглое гнездо пустое, без вентиля; ворота закрыты.

## 48.3 `prop_factory_belt.png` — секция ленты
Прозрачный фон, пропорции 3:1. **Приложи:** `public/assets/img/backgrounds/bg_factory_hall_t23.webp` (там старая лента).
```
[STYLE]
SUBJECT: one straight middle section of a factory conveyor belt, exact front view, transparent background. Dark ribbed rubber
top, riveted brass rails, teal side panel with a white icing wave, two brass legs. The section is cut flat on the left and right
and fills the full width, so copies placed side by side join without a visible seam. Nothing on the belt.
```
**Следи:** левый и правый срез совпадают; рельсы строго горизонтальные; роликов и закруглений на концах нет.

## 48.4 `prop_factory_column.png` — колонна на переднем плане
Прозрачный фон, вертикальная, пропорции 1:4.
```
[STYLE]
SUBJECT: one tall foreground column of the same factory, front view, transparent background, cut flat at the top and bottom.
Thick red-and-white candy-cane column, brass rings, white icing drips, a pine garland with a red bow at two thirds of the
height, a stone base. Slightly darker than the room, because it stands close to the viewer.
```
**Следи:** колонна прямая и непрозрачная по всей ширине; верх и низ доходят до краёв кадра.

## 48.5 `prop_factory_oven_fire.png` — огонь в печи
Прозрачный фон, 3 равные клетки в ряд. **Приложи:** готовую 48.1.
```
[STYLE]
SUBJECT: three animation frames of the same cozy fire for an arched oven mouth, side by side in three equal cells, transparent
background. Orange and golden flames on glowing coals, wide and low, flat bottom. Same width and bottom line in every frame.
```
**Следи:** низ огня на одной линии; три кадра отличаются только языками пламени; кирпича вокруг нет.

## 48.6 `prop_factory_boxes.png` — готовые подарки
Прозрачный фон.
```
[STYLE]
SUBJECT: a cheerful pile of finished gift boxes, front view, transparent background: red, teal and cream boxes with gold ribbons,
one open box full of iced gingerbread stars and hearts on top. Flat bottom line.
```
**Следи:** пряники без лиц; надписей на коробках нет.

## 48.7 `bg_factory_yard.png` — двор фабрики
**Приложи:** `docs/prompts/layouts/factory/yard.png`, `public/assets/img/backgrounds/bg_square_sleigh_t23.webp` (фабрика видна вдали, это то же здание) и готовую 48.1.
```
[STYLE]
SUBJECT: snowy courtyard in front of a gingerbread factory at night. It is the red-brick factory with an arch and a tall chimney seen
far away in the attached street, now close up: a storybook building that fills most of the picture. Red brick mixed with baked
gingerbread blocks, thick white icing dripping from the snowy roof, candy-cane striped chimneys WITHOUT smoke, gumdrop
lamps along the roof edge, a big gingerbread-shaped sign board left blank, a wide open arch in the middle with the dim workshop
inside, two large windows with only a faint amber light. Stacked wrapped gift boxes on the right. On the left a cobbled road
leads back to the town. Straight front view, building base at 65% of the height, calm empty snowy cobblestones below. The top 15% of the picture is only night sky, and both
chimney tops are fully visible below it.
```
**Следи:** здание узнаётся по силуэту; из труб нет дыма, верх обеих труб виден целиком, над ними пустое небо; окна тусклые, не горят ярко; саней нет; вывеска пустая.

## 48.8 `bg_factory_storage_cold.png` — холодный склад (правка)
**Это правка** `public/assets/img/backgrounds/bg_factory_storage_t23.webp`, а не новый рисунок.
```
Edit the attached picture. Keep every object, outline and position exactly in place: the freezer door, window, footprints in the
flour, shelves, sacks, barrel and doorway. Change only the light and surfaces: cold blue moonlight from the window becomes the main
light, frost on the beams and shelves, small icicles, snow on the sill. The lantern keeps only a small warm circle. Remove garlands.
```
**Следи:** следы лапок и следы ботинок на тех же местах и хорошо видны; мешки, морозилка и окно не сдвинулись.

# Спрятанные вещи: 48.9–48.12
Четыре правки: на готовый фон кладём **одну** маленькую вещь. Игра покажет чистый фон, поверх — вырезанную отсюда вещь, а по клику её уберёт.
Поэтому главное — **всё, кроме вещи, остаётся точно таким же**: тот же размер, кадр, линии и свет, ничего не сдвинуто.
Вещь должна казаться нарисованной вместе с фоном: тот же контур, свет от тех же фонарей, своя тень, часть закрыта соседними предметами.
Её видно, если присмотреться: не светится, не висит в воздухе, без рамки и круга.

**Общий блок `[HIDE]`:**
```
Edit the attached background. Keep the whole picture pixel-for-pixel the same: same size, framing, outlines, colors and light. Add exactly
ONE small object, the one from the attached item picture. Paint it as part of the scene: same dark-brown ink outline and brushwork, lit
by the nearby lamps, with a soft contact shadow, slightly covered by what is next to it. No glow, no frame, no medallion, no sparkles,
no letters. Change nothing else.
```

## 48.9 `bg_factory_yard_star.png` — звёздочка во дворе
**Приложи:** готовую 48.7 и `public/assets/img/items/inventory/item_gift_star.webp`.
```
[HIDE]
OBJECT: a small golden Christmas star, about 4% of the picture width. It has fallen into the snow next to the gift boxes on the right
and leans against the lowest box, its bottom point sunk into the snow.
```
**Следи:** звезда стоит в снегу у коробок, на ленты коробок не похожа.

## 48.10 `bg_factory_hall_a_hat.png` — колпак на столе Кондитера
**Приложи:** готовую 48.1 и `public/assets/img/items/inventory/item_gift_hat.png`.
```
[HIDE]
OBJECT: a small red festive hat with white fur trim and a gold star, about 5% of the picture width. It lies on the messy desk, half
buried under the stack of papers: the pom-pom and the red tip hang over the front edge of the desk.
```
**Следи:** колпак узнаётся; бумаги лежат на нём сверху; лампа не сдвинулась.

## 48.11 `bg_factory_storage_wheel.png` — руль на складе
**Приложи:** готовую 48.8 и `public/assets/img/items/ITEM_WHEEL.png`.
```
[HIDE]
OBJECT: a small toy steering wheel of dark wood with brass spokes, about 5% of the picture width. It hangs on an iron nail on the wooden
post between the freezer door and the window, at the middle of the picture height.
```
**Следи:** руль висит на гвозде на столбе; следы на полу и мешки не изменились.

## 48.12 `bg_square_sleigh_bell.png` — колокольчик в переулке
Остальных картинок не ждёт. **Приложи:** `public/assets/img/backgrounds/bg_square_sleigh_t23.webp` и `public/assets/img/items/inventory/item_gift_bell.webp`.
```
[HIDE]
OBJECT: a small golden bell with a red bow, about 3% of the picture width. It hangs on a branch of the little snowy tree in the wooden
barrel pot to the right of the green bakery door, among the red berries.
```
**Следи:** колокольчик на ёлочке справа от двери; дорога и фабрика вдали не изменились.
