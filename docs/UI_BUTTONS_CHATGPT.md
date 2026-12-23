# Кнопки и мелочи нового интерфейса — задание для ChatGPT (11 картинок)

> 22.12.2026. Статус: **[APPROVED]**, картинки нарисованы и подключены 22.12.2026 (ветка `v0.0.3`). (макет ещё правится, но эти элементы в нём уже есть).
> **★ — нужны** (№ 1–6), **☆ — по желанию** (№ 7–11): без них интерфейс работает, Claude нарисует замену кодом.
> Сейчас кнопки сделаны градиентами в коде и рядом с нарисованной латунной рамкой выглядят плоско.

## 0. Для ChatGPT: как работать

Репозиторий `lla1th/new_year_game`. Только читать, ничего не менять. Прочитай только этот файл.
Эталоны лежат в ветке `master`. **Не читай** `docs/archive/`.

**Эталоны (открой перед первой картинкой и держи перед глазами):**
- `public/assets/img/ui/ui_inventory_bar.png` — **главный эталон материала**: винный бархат, латунная рамка,
  срезанные углы, заклёпки по бокам.
- `public/assets/img/ui/ui_dialog_frame.png` — та же латунь рядом с кремовой бумагой.
- `public/assets/img/ui/hud_highlight.png`, `hud_notebook.png`, `hud_pause.png` (та же папка) — готовые значки набора:
  толщина контура, объём, блик.

**Порядок.** Рисуй подряд с № 1, «ок» не жди: несколько картинок за ответ, после каждой — самопроверка по §4 и строка
`N. <имя файла> — готово` или `N. <имя файла> — готово, но: <что не вышло>`. Не прошла проверку — переделай, не больше
двух попыток. В конце ответа напиши `Дальше: N. <имя>`. № 2 — правка № 1, поэтому сначала № 1.
Не открылся эталон — не рисуй наугад, напиши об этом.

**Отдача.** PNG в чате под именем из задания, без уменьшения. Автор сохранит в `docs/chatgpt_out/`.

## 1. Общие блоки промптов

Вставляй блок целиком вместо его имени.

```
[UI_STYLE]
STYLE: game UI element from the same set as the attached references (wine-red velvet inventory bar with a polished
brass frame): hand-painted 2D cartoon style, bold dark-brown ink outline (#3e1d12) of even weight, warm polished
brass (#d9a95c, highlights #ffe9b8, shadows #8a5423), deep wine-red (#4a1826) and cream (#fff0cf) accents, soft
painted shading in 2-3 tones, light from the top. Cozy winter fairy-tale look, European point-and-click adventure.
FORMAT: PNG, fully TRANSPARENT background (real alpha), strict front view, the object centered and not cropped.
AVOID: text, letters, numbers, icons not described, background, checkerboard, drop shadow outside the object, glow
outside the object, snow, photorealism, 3D render, flat vector style.
```

```
[UI_ICON]
STYLE: a single game UI icon from the same set as the attached reference icons (brass magnifying glass, wine-red
notebook, brass cogwheel): hand-painted 2D cartoon style, bold dark-brown ink outline of even weight, polished warm
brass with one soft highlight, wine-red and cream accents, soft painted shading in 2-3 tones.
FORMAT: square 1024x1024 PNG, fully TRANSPARENT background (real alpha), the object centered, filling about 80% of
the canvas, slight 3/4 view like the references. Must stay readable at 32x32 px on a dark wine-red round button:
one simple bold silhouette, few details.
AVOID: text, letters, numbers, background, frame, circle plate behind the object, drop shadow, photorealism,
3D render, thin lines, small details.
```

## 2. Нужные картинки ★

### 1. ★ `ui_btn_gold.png` — главная кнопка («Продолжить»)
```
[UI_STYLE]
SUBJECT: one empty horizontal plaque button. Canvas 1536x1024, the button is about 1400 px wide and 300 px high.
Body: warm honey-gold enamel, lighter at the top (#ffe9b8), honey in the middle (#efbf72), darker at the bottom
(#cf9246). Around it an even polished brass rim about 22 px thick with small clipped corners, like the reference
bar, but without rivets. A thin light line along the inner top edge, a soft darker band along the bottom edge.
The button is perfectly mirror-symmetric. All shading runs only from top to bottom: the middle 1000 px must look
exactly the same at every horizontal position, with no spots, scratches, highlights or ornaments there.
```
Где: меню, пауза, выбранная вкладка. Кнопку растягивает игра: углы остаются, середина тянется. Поэтому середина ровная.

### 2. ★ `ui_btn_red.png` — обычная кнопка (правка № 1)
```
Edit the attached ui_btn_gold image. Keep the canvas, size, shape, rim, corners and light exactly the same, pixel
for pixel. Change ONLY the color of the body: raspberry-wine enamel, #b04559 at the top, #9c384b in the middle,
#7a2738 at the bottom. The brass rim stays brass. Transparent background stays transparent. No text.
```
Где: «Настройки», «Достижения», вопросы герою, вкладки блокнота. Тело **светлее бархата окон**: кнопка лежит на нём
и не должна сливаться.

### 3. ★ `ui_btn_round.png` — основа круглой кнопки
```
[UI_STYLE]
SUBJECT: one empty round button, square canvas 1024x1024, diameter about 900 px, a perfect circle. An even polished
brass ring about 55 px thick with a dark-brown outline outside and inside. Inside the ring a slightly concave
wine-red enamel disc: #8c3a4b near the top, #4a1826 in the middle, #2c0d17 at the bottom edge. The center is
completely empty and calm: another icon will be placed there. No rivets, no ornament, no strong glare.
```
Где: подсказка, блокнот, карта, лупа, пауза, крестик, сумка. Один файл на все кнопки.

### 4. ★ `ui_slot.png` — пустая ячейка инвентаря
```
[UI_STYLE]
SUBJECT: one empty inventory slot, square canvas 1024x1024, the slot about 900x900 px with small rounded corners.
A thin brass rim about 28 px thick, inside it a recessed dark wine-red velvet niche (#38101c in the center,
#22070f at the edges) with a soft inner shadow at the top, so it looks sunken. The center is empty and calm.
No rivets, no ornament.
```
Где: шесть ячеек инвентаря. Светлую подложку занятой ячейки Claude сделает кодом.

### 5. ★ `hud_bag.png` — сумка: открыть инвентарь на iPhone
```
[UI_ICON]
SUBJECT: a small closed satchel bag, honey-brown leather with a wine-red flap, one round brass clasp and a short
arched handle on top. Plump, friendly shape. Nothing sticks out of the bag.
```
Где: круглая кнопка слева внизу на iPhone, поверх № 3. Цвет кожи светлый: на тёмно-винном круге тёмная сумка пропадёт.
Справа сверху на кнопку ляжет число предметов, поэтому важных деталей в этом углу нет.

### 6. ★ `ui_scroll_thumb.png` — бегунок прокрутки
```
[UI_STYLE]
SUBJECT: one vertical scrollbar handle, canvas 1024x1536, the handle about 300 px wide and 1200 px high, a rounded
capsule of polished brass with a dark-brown outline. In the exact center one simple engraved six-ray snowflake,
about 180 px wide, bold dark-brown lines. Above and below the snowflake the brass is plain and looks the same at
every height (only side-to-side shading), no scratches, no other ornament. Mirror-symmetric in both directions.
```
Где: блокнот и длинные списки. Игра тянет бегунок по высоте, снежинка остаётся в центре. Желобок Claude сделает кодом.

## 3. По желанию ☆

### 7. ☆ `ui_slider_knob.png` — ручка громкости
```
[UI_STYLE]
SUBJECT: one round brass slider knob, square canvas 1024x1024, diameter about 860 px, slightly domed, with a simple
engraved six-ray snowflake in the center, the same bold snowflake as on the scrollbar handle.
```

### 8. ☆ `ui_icon_close.png` — крестик
```
[UI_ICON]
SUBJECT: a simple bold X made of two crossed brass bars with rounded ends, both bars of equal length and thickness,
strict front view, no rotation.
```

### 9. ☆ `ui_icon_next.png` — «дальше» в диалоге
```
[UI_ICON]
SUBJECT: a simple bold chevron arrow pointing DOWN, one solid brass shape with rounded ends, strict front view,
mirror-symmetric.
```

### 10. ☆ `hud_bark.png` — «Гав!» (когда играем за шпица)
```
[UI_ICON]
SUBJECT: the head of the fluffy cream spitz dog from the attached reference, side view facing right, mouth open in a
cheerful bark, with three short thick brass sound strokes in front of the mouth.
```
Эталон собаки: `docs/refs/ref_spitz_sheet.png`.

### 11. ☆ `ui_checkpoint.png` — снежинка «игра сохранена»
```
[UI_ICON]
SUBJECT: one bold six-ray snowflake made of polished brass with small cream ice tips, strict front view, simple
thick rays, readable at 32x32 px.
```

## 4. Самопроверка перед отдачей

- Фон по-настоящему прозрачный: нет шашечек, белой каймы и тени снаружи.
- Нет букв, цифр и лишних украшений.
- № 1 и 2 одинаковы по форме, отличается только цвет. Середина кнопки ровная: ни пятен, ни бликов.
- № 3 — ровный круг, № 4 — ровный квадрат, центр у обоих пустой.
- № 5 узнаётся как сумка при ширине 32 px и стоит в одном ряду с `hud_notebook.png`.
- Снежинка на № 6, 7 и 11 одного рисунка.
- Латунь того же цвета, что у `ui_inventory_bar.png`: тёплая, не лимонная и не серая.

## 5. Что рисовать не нужно

- **Рамка окон** — Claude собрал её из рамки инвентаря.
- **Состояния кнопок** (наведение, нажатие, недоступна) и тёмная кнопка «Пока» — делаются кодом из № 1–3.
- **Полоска инвентаря, желобок прокрутки, шкала громкости, кружок с числом** — код.
- **Значки** блокнота, карты, лупы, паузы и подсказки — уже есть.

## 6. Для Claude: куда положить

Всё — в `public/assets/img/ui/`, обрезать по непрозрачной области, проверить прозрачность углов.

| Картинка | Размер в игре | Как подключить |
|---|---|---|
| `ui_btn_gold`, `ui_btn_red` | 700 px по ширине | `border-image` с нарезкой на 9 частей; ширина углов — по готовому файлу |
| `ui_btn_round` | 288×288 | фон круглой кнопки |
| `ui_slot` | 256×256 | фон ячейки |
| `hud_bag`, `hud_bark`, `ui_checkpoint` | 192×192 | `<img>` в `Hud.vue` / `Inventory.vue` |
| `ui_scroll_thumb` | 48 px по ширине | концы и середина не тянутся, гладкая латунь между ними тянется |
| `ui_slider_knob`, `ui_icon_close`, `ui_icon_next` | 128×128 | ручка ползунка, `<img>` в кнопке |
