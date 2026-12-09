# Пилот катсцены «23:59» — промпты для ChatGPT

> 09.12.2026. Статус: **[PROPOSED]**. Пилот проверяет подход «живой комикс»: рисунки — ChatGPT,
> оживление, монтаж под музыку и сборка в mp4 — Claude кодом. Сюжет взят из пролога `MAIN_STORY.md` п. 1–2;
> после проверки подставим сценарий автора.

## 1. Что получится

Ролик ≈ 12 с, без слов, под музыку. Пять «панелей комикса», между ними — резкие смены, наезды камеры, параллакс слоёв.
Эффекты (снег, вспышка, иней, тряска, тиканье стрелки, буквы «ТИК») Claude делает кодом — **рисовать их не нужно**.

| t, с | Панель | Что видит зритель |
|---|---|---|
| 0.0–3.0 | P1 общий план | Уютная комната ночью. Ксюша на цыпочках тянется к ёлке с шаром (поза A) → шар повешен, она довольна (поза B) |
| 3.0–4.5 | P2 вставка | Часы во весь кадр: секундная стрелка дёргается к 12… и встаёт. Буквы «ТИК… ТИК…» |
| 4.5–6.5 | P3 крупно | Лицо Ксюши: улыбка → удивление. Рядом в воздухе завис упавший шар. Мир синеет инеем |
| 6.5–8.5 | P4 окно | Снег за окном висит в воздухе, городок замер. Камера медленно наезжает |
| 8.5–12.0 | P5 низкий ракурс | Тьма под диваном. Загораются два глаза, высовывается нос шпица. Стоп-кадр, затемнение |

## 2. Как генерировать

1. **Одна картинка — один запрос**, в одном чате. Перед каждым запросом приложи:
   - `docs/refs/ref_ksyusha_sheet.webp` — к каждой картинке с Ксюшей;
   - `docs/refs/ref_spitz_sheet.png` — к картинке со шпицем;
   - `docs/refs/apartment_t23_prologue.webp` — образец стиля и квартиры (ко всем фонам).
2. Каждый промпт = блок **[PANEL_BG]** или **[PANEL_CHAR]** из §3 + текст задачи из §4. Блоки копируй целиком.
3. **Слои отдельно.** Фон — без персонажей, персонаж — на прозрачном фоне. Только так Claude сможет двигать их
   с параллаксом и менять позы. Если прозрачный фон не вышел, попроси «same image, transparent background».
4. Формат: фоны — **landscape 3:2** (запас по краям нужен для движения камеры); персонажи — как выйдет, но с
   запасом вокруг.
5. Если персонаж «уплыл» от листа (другая шапка, цвет шарфа, причёска) — перегенерируй, не исправляй потом.

## 3. Общие блоки

```
[PANEL_BG]
STYLE: hand-painted 2D European cartoon art, very close to the look of the attached reference screenshot. Lively dark
ink outlines with varying line weight, soft painted shading in 2-3 tones, subtle brush texture, warm saturated colors.
Night lighting: cool blue ambient light plus warm amber light from lamps. Cozy, magical, funny winter night in a small
New Year fairy-tale town. Original designs only.
PANEL: one cinematic panel of an animated cartoon storyboard, dynamic camera angle, strong composition with a clear
focal point, depth layers (near, middle, far), drawn for a slow camera move, so keep extra scenery at all four edges.
No characters, no people, no animals. Landscape 3:2.
AVOID: photorealism, 3D render, CGI, anime / manga style, flat vector or sticker look, horror, creepy or gloomy mood,
text, letters, readable signs, logos, captions, speech bubbles, panel frames, borders, gutters, watermarks.
```

```
[PANEL_CHAR]
STYLE: hand-painted 2D European cartoon art, very close to the look of the attached character sheet. Lively dark ink
outlines with varying line weight, soft painted shading in 2-3 tones, subtle brush texture, warm saturated colors.
Main light from the top-front, warm amber rim light on the edges.
CHARACTER RULES: exactly the same character design as the attached sheet: same face, hairstyle, outfit and colors.
Expressive, dynamic, clear acting pose with a readable silhouette, like a key pose of a modern animated film.
Single character, full figure unless said otherwise, transparent background, no ground shadow, nothing else in the image.
AVOID: photorealism, 3D render, CGI, anime / manga style, chibi with a giant head, sticker-like white outline,
changing the outfit, hair or colors, extra fingers or limbs, deformed hands, background scenery, text, captions,
speech bubbles, panel frames, borders, watermarks.
```

**Ксюша** (вставлять в `{KSYUSHA}`):
`a young woman with long wavy copper-red hair, a dark brown knitted beanie with cat ears, a pink-red scarf with fringe,
a short dark brown puffer jacket over a white top, a pearl choker and pearl earrings, wide grey cuffed jeans, cream sneakers`

**Шпиц** (вставлять в `{SPITZ}`): из `ART_BIBLE.md`:
`a small fluffy orange Pomeranian spitz, round like a fluffy ball on tiny legs, curled tail, slightly tousled fur with a
small soot smudge on the side, big expressive cartoon eyes, a tiny red keeper's cap with a small golden bell`

## 4. Картинки (8 штук)

Имена файлов — чтобы Claude сразу понял, что где. Клади в `docs/cutscenes/pilot/`.

### P1 — общий план комнаты
**`p1_bg.png`** — `[PANEL_BG]`
```
Wide shot of a cozy wooden fairy-tale apartment at night, seen from a slightly low angle. A decorated New Year tree
in a wooden tub on the left third of the frame with one empty branch at shoulder height, a big carved wall clock on the
wall, a window with deep blue night and snow outside, a garland over the window, a round table, a sofa with a plaid
blanket on the far left. Warm lamp light around the tree. Leave free floor space in front of the tree for a character.
```

**`p1_ksyusha_a.png`** — `[PANEL_CHAR]` + `{KSYUSHA}`
```
{KSYUSHA}. Full body, 3/4 view facing left. She stands on tiptoe, stretching up with her right arm, holding a shiny
red glass Christmas ornament by its string, tongue slightly out in concentration, scarf swinging with the motion.
```

**`p1_ksyusha_b.png`** — `[PANEL_CHAR]` + `{KSYUSHA}`
```
{KSYUSHA}. Same character, same scale and same 3/4 view facing left as the attached image. She has just let go of the
ornament: heels down, both hands clasped near her chin, eyes closed, a happy proud smile.
```
(к этому запросу приложи ещё и готовый `p1_ksyusha_a.png`)

### P2 — вставка часов
**`p2_clock.png`** — `[PANEL_BG]`, но вместо `No characters…`-строки допиши в конец:
```
Extreme close-up of the face of a carved wooden wall clock, filling the frame, slightly tilted dutch angle.
The clock face has Roman numerals. The hour hand and the minute hand both point almost straight up (one minute to
midnight). NO second hand (Claude draws it in code). Warm lamp light from the side, dark wood carvings around.
```

### P3 — крупный план Ксюши
**`p3_bg.png`** — `[PANEL_BG]`
```
Close-up background behind a character: soft out-of-focus branches of the decorated New Year tree with glowing
garland lights and warm bokeh, a sliver of blue window on the right. Nothing sharp in the center of the frame.
```

**`p3_ksyusha_smile.png`** — `[PANEL_CHAR]` + `{KSYUSHA}`
```
{KSYUSHA}. Head and shoulders only, close-up, 3/4 view facing left, the bottom edge of the image cuts at the chest.
Calm happy smile, looking at the tree.
```

**`p3_ksyusha_shock.png`** — `[PANEL_CHAR]` + `{KSYUSHA}`
```
{KSYUSHA}. Same close-up framing, same scale and angle as the attached image. Sudden surprise: eyes wide open, pupils
small, eyebrows high, mouth a small round "o", cat ears on the beanie pointing up, a few strands of hair lifted.
```
(приложи `p3_ksyusha_smile.png`)

### P4 — окно
**`p4_window.png`** — `[PANEL_BG]`
```
View through a frosted wooden window frame from inside the warm room: outside, a sleeping snowy fairy-tale town with
crooked roofs, glowing windows and a clock tower in the distance under a deep blue starry sky. The window frame and a
bit of garland in the foreground. No snowflakes in the air (they will be added separately).
```

### P5 — под диваном
**`p5_under_sofa.png`** — `[PANEL_BG]`
```
Very low camera angle at floor level: the dark space under an old sofa, the fringe of a plaid blanket hanging down from
above, a wooden floor with a patterned rug edge in the foreground. The space under the sofa is a deep cold blue shadow,
empty, with room in the center for a small animal to peek out. Warm room light only at the edges of the frame.
```

**`p5_spitz_peek.png`** — `[PANEL_CHAR]` + `{SPITZ}`
```
{SPITZ}. Only the front of the head is visible as if peeking out of darkness: the tip of the nose, two big frightened
glowing eyes and the edge of the red cap with the bell; the rest of the body fades into black at the top and sides.
Front view. Transparent background around the dark area.
```

## 5. Самопроверка перед отправкой

- [ ] Ксюша на всех картинках одна и та же: шапка с ушками, медные волнистые волосы, розово-красный шарф, чокер.
- [ ] Две позы одной панели (A/B, smile/shock) одинакового масштаба и ракурса.
- [ ] На фонах нет персонажей; на персонажах нет фона.
- [ ] Нет надписей, рамок, облачков реплик (цифры на часах — можно).
- [ ] Руки: пять пальцев, кисти не «расплавлены».

## 6. Что прислать Claude

8 файлов в `docs/cutscenes/pilot/` (закоммитить в `v0.0.2` или приложить в чат) и, если есть, трек на 12–15 с.
Если трека нет — Claude смонтирует под метроном (96 BPM), музыку подставим потом.
