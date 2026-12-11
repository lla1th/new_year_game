# Пилот катсцены «23:59» — задание для ChatGPT

> 09.12.2026. Статус: **[PROPOSED]**. Пилот проверяет подход «живой комикс»: рисунки делает ChatGPT,
> оживление, монтаж под музыку и сборку в mp4 — Claude кодом. Сюжет — пролог `MAIN_STORY.md` п. 1–2;
> после проверки подставим сценарий автора.
>
> **Как пользоваться (автору).** Открой новый чат ChatGPT, загрузи этот файл и 5 картинок из §A.2 и напиши:
> «Прочитай файл целиком, выполни часть A и начни с картинки 1». Дальше — §A.6.

---

## Часть A. Инструкция для ChatGPT (прочитай первой, целиком)

### A.1 Роль и цель
Ты — художник браузерного квеста «Операция: Новый год». Сейчас ты рисуешь **не игру, а мультфильм-заставку**
в виде «живого комикса»: 10 картинок-слоёв. Потом программист их оживляет: двигает слои с параллаксом, меняет позы,
добавляет снег, вспышки и иней. Поэтому важны **точный дизайн персонажей, чистые края и прозрачный фон**.
Стиль — как у игры, но кадры **новые**: другие ракурсы, крупные планы, кинокомпозиция.

### A.2 Эталоны (приложены к чату)
| Файл | Что это | Что брать | Чего НЕ брать |
|---|---|---|---|
| `ref_ksyusha_sheet.webp` | лист героини Ксюши | лицо, причёску, одежду, цвета, пропорции — **точно** | — |
| `ref_spitz_sheet.png` | лист шпица | дизайн, шапочку с бубенчиком, пятнышко сажи — **точно** | — |
| `bg_apartment_t23.png` | комната Ксюши из игры | **ту же комнату и мебель**: бирюзовый диван с красным пледом и горчичной подушкой, резные настенные часы, ёлку в деревянной кадке с золотой звездой, арочное окно со шторами и гирляндой, красный ковёр, деревянные балки | этот ракурс: нужен **новый** кадр |
| `PREVIEW_SCREENSHOT7_493907.png` | эталон манеры (Deponia) | линию, покраску, фактуру | места, предметы, персонажей |
| `darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp` | эталон манеры (Darkestville Castle) | то же | то же |

### A.3 Порядок работы (строго)
1. Рисуй **одну картинку за ответ**, в порядке части B. Промпт = блок из §A.4 + текст картинки из части B.
2. После картинки пройди **самопроверку §A.5**. Хоть один пункт «нет» — сам переделай до показа.
3. Отчитайся одной строкой (§A.6) и **жди ответа автора**: «ок» — следующая картинка, иначе правишь.
4. Для второй картинки пары (позы A→B, эмоции smile→shock) **бери первую как основу**: тот же персонаж, масштаб,
   ракурс, кадрирование и положение на холсте; меняется только то, что сказано.
5. **Ничего не придумывай**: новых предметов, деталей одежды, надписей, персонажей. Сомневаешься — спроси одним вопросом.
6. Отдавай **PNG**, не JPEG. Не уменьшай и не добавляй шум/зерно.

### A.4 Блоки промптов

```
[PANEL_BG]
STYLE: hand-painted 2D European cartoon adventure game art, the same artist as the attached game background and the
reference screenshots. Lively dark ink outlines with varying line weight, soft painted shading in 2-3 tones, subtle
brush texture, warm saturated colors. Night lighting: cool blue ambient light plus warm amber lamp light.
Cozy, magical, funny winter night. Same room and the same furniture designs as the attached game background,
seen from a new camera angle.
PANEL: one cinematic shot of an animated film, dynamic camera angle, clear focal point, depth layers (near, middle,
far). Keep extra scenery at all four edges for a slow camera move. No characters, no people, no animals.
Landscape 3:2, PNG.
AVOID: photorealism, 3D render, CGI, smooth airbrush, anime / manga style, flat vector, horror or gloomy mood,
text, letters, numbers, readable signs, logos, speech bubbles, panel frames, borders, gutters, vignette, watermarks,
blur or noise added over the whole image.
```

```
[PANEL_CHAR]
STYLE: hand-painted 2D European cartoon art, the same artist as the attached character sheet. Lively dark ink outlines
with varying line weight, soft painted shading in 2-3 tones, subtle brush texture. Main light from the top-front,
warm amber rim light on the edges.
CHARACTER RULES: exactly the same design as the attached sheet: same face, eye color, hairstyle, outfit, accessories
and colors. Expressive, dynamic acting pose with a clear silhouette, like a key pose of a modern animated film.
One character only. Leave empty space around the whole figure: nothing touches the image edges unless the task
says the figure is cropped.
OUTPUT: PNG with a real transparent alpha background. If real transparency is impossible, use a solid flat
pure green #00FF00 background with no gradient and no shadow. Never draw a checkerboard pattern.
AVOID: photorealism, 3D render, CGI, anime / manga style, chibi with a giant head, white or colored outline glow
around the figure, ground shadow, drop shadow, background scenery, props not in the task, changing outfit, hair or
colors, extra or missing fingers, fused fingers, deformed hands, mismatched eyes, text, speech bubbles, frames,
watermarks.
```

**`{KSYUSHA}`** — `a young woman with long wavy copper-red hair, brown eyes, a dark brown knitted beanie with two cat
ears, a pink-red knitted scarf with fringe, a short dark brown puffer jacket over a white top, a pearl choker and pearl
stud earrings, wide grey cuffed jeans, cream sneakers`

**`{SPITZ}`** — `a small fluffy orange Pomeranian spitz, round like a fluffy ball on tiny legs, curled tail, slightly
tousled fur with a small soot smudge on the side, big expressive cartoon eyes, a tiny red keeper's cap with a small
golden bell`

### A.5 Самопроверка каждой картинки (все пункты — «да»)
**Все картинки**
- [ ] Манера как у эталонов: живая тушевая линия, расписанные тени, тот же ночной свет. Не 3D, не гладкий аэрограф.
- [ ] Нет букв, цифр, «псевдотекста», рамок, виньетки, облачков реплик, водяных знаков.
- [ ] Нет лишних предметов, которых нет в задаче.

**Фоны (`*_bg`, `p2_clock`, `p4_window`, `p5_under_sofa`)**
- [ ] Ни одного персонажа или животного.
- [ ] Мебель узнаётся как мебель из `bg_apartment_t23.png` (цвет дивана, пледа, часов, ёлки, ковра).
- [ ] По краям есть запас сцены; главное — не у самого края. Формат 3:2.

**Персонажи (`p1_ksyusha_*`, `p3_ksyusha_*`, `p5_spitz_peek`)**
- [ ] Фон по-настоящему прозрачный (или ровный #00FF00). **Нет нарисованной «шахматки».**
- [ ] Нет белого/светлого ореола по контуру, нет тени под ногами.
- [ ] Фигура целиком в кадре: уши шапки, кончики волос, ступни, бахрома шарфа не обрезаны (если обрезка не задана).
- [ ] Ксюша: шапка с **двумя** кошачьими ушами, медные волнистые волосы, розово-красный шарф с бахромой,
      жемчужный чокер и серьги, тёмно-коричневый пуховик, серые подвёрнутые джинсы, кремовые кеды, карие глаза.
- [ ] Шпиц: оранжевый, красная шапочка с золотым бубенчиком.
- [ ] Руки: на каждой кисти 5 пальцев, пальцы не слиплись; глаза одинаковые по форме и цвету.
- [ ] Вторая картинка пары совпадает с первой по масштабу, ракурсу и положению на холсте.

### A.6 Формат отчёта (после каждой картинки)
```
Картинка N — <имя_файла>.png готова. Самопроверка: все пункты «да». Жду «ок».
```
Если пункт не выполнен и исправить не получается — так и напиши, какой пункт и почему.

---

## Часть B. Картинки (10 штук, по порядку)

### 1. `p1_bg.png` — `[PANEL_BG]`
```
Wide shot of the attached room from a lower camera angle, closer to the New Year tree: the decorated tree in its
wooden tub with the golden star on the left third of the frame, one empty branch at shoulder height, the carved wall
clock above the edge of the teal sofa with the red plaid, the arched window with the blue snowy night and garland on
the right. Warm lamp light around the tree. Free floor space in front of the tree for a character.
```

### 2. `p1_ksyusha_a.png` — `[PANEL_CHAR]`
```
{KSYUSHA}. Full body, 3/4 view facing left. She stands on tiptoe, stretching up with her right arm, holding a shiny
red glass Christmas ornament by its string, tongue slightly out in concentration, scarf swinging with the motion.
```

### 3. `p1_ksyusha_b.png` — `[PANEL_CHAR]` (приложи `p1_ksyusha_a.png`)
```
{KSYUSHA}. The same character, same scale, same 3/4 view facing left and the same position on the canvas as the
attached image. She has just let go of the ornament (the ornament is NOT in this image): heels down, both hands
clasped near her chin, eyes closed, a happy proud smile.
```

### 4. `p2_clock.png` — `[PANEL_BG]`
```
Extreme close-up of the carved wall clock from the attached room, its face filling most of the frame, slight dutch
angle. Instead of numerals, the dial has simple dark hour marks (no digits, no Roman numerals). The hour hand and the
minute hand both point almost straight up (one minute to midnight). NO second hand. Warm lamp light from the side,
dark wood carvings around.
```

### 5. `p3_bg.png` — `[PANEL_BG]`
```
Close-up background behind a character: soft out-of-focus branches of the decorated New Year tree from the attached
room with glowing garland lights and warm bokeh, a sliver of the blue window on the right. Nothing sharp in the center.
```

### 6. `p3_ksyusha_smile.png` — `[PANEL_CHAR]`
```
{KSYUSHA}. Head and shoulders only, close-up, 3/4 view facing left; the image is cut at the chest (this crop is
intended). Calm happy smile, looking up at the tree.
```

### 7. `p3_ksyusha_shock.png` — `[PANEL_CHAR]` (приложи `p3_ksyusha_smile.png`)
```
{KSYUSHA}. The same close-up, same scale, angle and position on the canvas as the attached image. Sudden surprise:
eyes wide open with small pupils, eyebrows high, mouth a small round "o", both cat ears of the beanie pointing up,
a few strands of hair lifted.
```

### 8. `p4_window.png` — `[PANEL_BG]`
```
View through the arched window of the attached room from inside: the curtains and garland frame the shot; outside,
a sleeping snowy fairy-tale town with crooked roofs, glowing windows and a clock tower in the distance under a deep
blue starry sky. No snowflakes in the air.
```

### 9. `p5_under_sofa.png` — `[PANEL_BG]`
```
Very low camera angle at floor level, under the teal sofa from the attached room: the fringe of the red plaid blanket
hanging down from above, the wooden floor and the edge of the red patterned rug in the foreground. The space under
the sofa is a deep cold blue shadow, empty, with room in the center for a small animal to peek out. Warm room light
only at the edges.
```

### 10. `p5_spitz_peek.png` — `[PANEL_CHAR]`
```
{SPITZ}. Front view, only the front of the head as if peeking out of darkness: the tip of the nose, two big
frightened eyes catching the light, the edge of the red cap with the golden bell. The rest of the head fades into
solid black at the top and sides (this dark area is part of the picture); everything outside it is transparent.
```

---

## Часть C. Для автора и Claude

### C.1 Раскадровка (≈ 12 с, без слов, под музыку)
| t, с | Панель | Что видит зритель |
|---|---|---|
| 0.0–3.0 | P1 общий план | Ксюша на цыпочках тянется к ёлке с шаром (поза A) → шар повешен, она довольна (поза B) |
| 3.0–4.5 | P2 вставка | Часы во весь кадр: секундная стрелка дёргается к 12… и встаёт. Буквы «ТИК… ТИК…» |
| 4.5–6.5 | P3 крупно | Лицо Ксюши: улыбка → удивление. Рядом в воздухе завис упавший шар. Мир синеет инеем |
| 6.5–8.5 | P4 окно | Снег за окном висит в воздухе, городок замер. Камера медленно наезжает |
| 8.5–12.0 | P5 низкий ракурс | Тьма под диваном. Загораются два глаза, высовывается нос шпица. Стоп-кадр, затемнение |

Кодом делает Claude (рисовать не нужно): секундная стрелка, шар в P3, снег, вспышка, иней, тряска, буквы «ТИК»,
параллакс, движения камеры, монтаж.

### C.2 Советы автору
- Где взять эталоны: `docs/refs/ref_ksyusha_sheet.webp`, `docs/refs/ref_spitz_sheet.png`,
  `public/assets/img/backgrounds/bg_apartment_t23.webp`, `docs/refs/PREVIEW_SCREENSHOT7_493907.png`,
  `docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.
- Если персонаж «уплыл» от листа — пиши «переделай: <что не так>, сверься с листом», не исправляй сам.
- Если после 6–8 картинок качество падает или дизайн начинает плыть — открой новый чат, снова загрузи файл и эталоны
  и напиши «продолжай с картинки N». Для пар (A/B, smile/shock) приложи готовую первую картинку.
- Прозрачность: ChatGPT иногда рисует серо-белую «шахматку» вместо прозрачности. Это брак — проси переделать.
  Ровный зелёный фон #00FF00 Claude уберёт сам.
- Готовые файлы — в `docs/cutscenes/intro/` под именами из части B (коммитом или прямо в чат Claude);
  трек на 12–15 с — если есть, иначе монтаж под метроном 96 BPM.
