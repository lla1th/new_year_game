# Живая площадь: 7 картинок для ChatGPT

> 23.12.2026. Репозиторий `lla1th/new_year_game`, **ветка `v0.0.3`**. Только читай, ничего не меняй.
> Если файлы приложены к сообщению, бери их оттуда.

## Как работать
1. Иди от 50.1 до 50.7, вопросов не задавай, «ок» не жди. За один ответ сделай столько картинок, сколько сможешь.
2. Одна генерация — одна картинка. Проверь её по строке «Следи». Не вышло — переделай, не больше двух раз.
3. После каждой: `50.N <имя файла> — готово` или `— готово, но: <что не вышло>`. В конце ответа: `Дальше: 50.N <имя>`.
4. Отдавай PNG в чате под именем из задания, без уменьшения. Не открылся образец — не рисуй наугад, напиши путь.
5. Готовые файлы кладём в `docs/chatgpt_out/`. Анимаций, гифок и архивов с кадрами не нужно.

## Общий блок — вставляй в каждый промпт вместо `[STYLE]`
```
STYLE: hand-painted 2D cartoon art for a cozy winter fairy-tale point-and-click adventure, 1930s cartoon charm. Lively dark-brown
ink outline of varying weight, soft painted shading in 2-3 tones, warm lantern light against blue night.
Match the manner of the attached references exactly.
AVOID: letters, numbers, user interface, photorealism, 3D render.
```
50.1 — непрозрачный PNG того же размера и кадра, что исходник. Остальные: настоящая прозрачность, без тени на полу, без свечения
вокруг, ничего не обрезано краем.

## 50.1 `bg_square_dark.png` — площадь до починок (правка)
**Приложи:** `public/assets/img/backgrounds/bg_square_t23.webp` (4320×1080).
```
Edit the attached picture. Keep everything pixel-for-pixel the same: size, framing, outlines, colors, houses, tree, sky, pavement.
Change only three things:
1) The distant fair on the far right, seen between the big gate tower and the last house: all its lights are OFF. Market tents, stalls,
the far house and the string of bulbs above them are dark blue and cold, like a closed market at night. The street lamp near it stays lit.
2) The distant gingerbread factory on the left, between the big house and the small stone house: its windows and door are DARK, no warm
light on its walls, and there is NO smoke above its chimney, only clean night sky with stars.
3) The bulbs on the garlands hanging in the air ACROSS the streets are OFF: the one between the houses left of the big tree, and the one
from the gate tower to the last house on the right. The green garland and red bows stay in place, bulbs are dull grey.
All other windows, lamps, and garlands on the houses keep glowing exactly as before.
```
**Следи:** размер 4320×1080; дома, ёлка и мостовая не сдвинулись; дыма нет; окна жилых домов по-прежнему горят. Если такая ширина не выходит
целиком, правь куски отдельно и вставь их в исходник на те же места.

## 50.2 `square_cocoa_cart.png` — тележка с какао
Прозрачный фон, квадрат. **Приложи:** `public/assets/img/backgrounds/bg_fair_entrance_empty.webp` (какао-бар слева).
```
[STYLE]
SUBJECT: a small wooden cocoa cart on two big wheels, front view slightly from the left, no people. Red-and-cream striped awning, a big copper
cocoa pot with a tap and a curl of steam, a row of white mugs with a snowflake, a jar of marshmallows, a small lantern hanging from the
awning, a pine garland on the front. Blank wooden sign without any text. A little snow on the awning. Transparent background.
```
**Следи:** людей и букв нет; оба колеса и фонарик целиком в кадре.

## 50.3 `square_gift_sled.png` — санки с пряниками
Прозрачный фон, пропорции 3:2. **Приложи:** `public/assets/img/props/prop_factory_boxes.webp`, `public/assets/img/props/prop_factory_cookies.webp`.
```
[STYLE]
SUBJECT: a low wooden hand sled with curved runners, side view, loaded with a neat pile of the gift boxes from the attached picture and an open
crate of the attached glazed gingerbread cookies. A thick rope tied to the front lies on the ground. Transparent background.
```
**Следи:** коробки и пряники те же, что в образцах; полозья и верёвка целиком в кадре.

## 50.4 `square_travellers.png` — приезжие
Прозрачный фон, квадрат. **Приложи:** `public/assets/img/characters/orange_seller_idle.webp`, `docs/refs/nika_assembled.png`.
```
[STYLE]
SUBJECT: two travellers who have just arrived by train, full body, standing side by side: a plump badger gentleman in a green travelling coat and
bowler hat with a big old leather suitcase, and a thin tall heron lady in a violet coat and a hat with a feather, holding a small round
hatbox. Both look around in delight, three-quarter view facing RIGHT. Same proportions, outline and face manner as the attached
characters. Transparent background.
```
**Следи:** двое, оба в полный рост; чемодан и шляпная коробка целиком в кадре; надписей на багаже нет.

## 50.5 `square_crowd_back.png` — жители ждут полночь
Прозрачный фон, пропорции 2:1. **Приложи:** `public/assets/img/backgrounds/bg_square_t23.webp`, `docs/chatgpt_out/fair_kids_back.png`.
```
[STYLE]
SUBJECT: a cheerful group of seven townsfolk standing close together, seen from BEHIND, looking up at something high in front of them. Mix of
adults, two children and a bear in a scarf, winter coats, hats and mufflers in red, green, mustard and blue. Three of them hold lit
sparklers up. Warm rim light from the front. No faces visible, full bodies with feet. Transparent background.
```
**Следи:** все спиной к нам, видны ноги; бенгальских огней ровно три.

## 50.6 `snowman_snowball.png` — Морковкин кидает снежок
Прозрачный фон, пропорции 4:1. **Приложи:** `public/assets/img/characters/snowman_cork_idle_sheet.webp`.
```
[STYLE]
SUBJECT: sprite sheet, one row, four equal cells, transparent background. The SAME snowman from the attached sheet, with a champagne cork for a nose,
same hat, scarf, size and colors, throwing a snowball to the RIGHT. Cell 1: bends and scoops snow. Cell 2: holds a round snowball, sly
smile. Cell 3: arm swung far back with the snowball. Cell 4: arm stretched forward to the right, the hand is EMPTY, he laughs. Same height in all
cells, base on one line, wide empty gaps between cells.
```
**Следи:** снеговик тот же, нос — пробка; в ячейке 4 рука пустая: летящий снежок нарисует игра.

## 50.7 `square_window_shadows.png` — силуэты для окон
Прозрачный фон, пропорции 3:1. Образцов нет.
```
SUBJECT: sprite sheet, one row, three equal cells, transparent background. Flat single-color silhouettes, solid dark brown #3a1c10, crisp clean edges, no
outline, no inner details, no background. Cell 1: an elderly couple waltzing, side view. Cell 2: a fluffy cat walking to the RIGHT, tail up. Cell 3: a
plump grandmother walking to the RIGHT, carrying a tall cake on a plate. All feet on one line, wide empty gaps between cells.
```
**Следи:** сплошной один цвет; фигуры понятны даже размером с ноготь.
