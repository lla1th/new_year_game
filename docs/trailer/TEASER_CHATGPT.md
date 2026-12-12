# Задание для ChatGPT: картинки тизера «23:59» (8 штук)

> 12.12.2026. **Этот файл — для ChatGPT.** Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`**. Читай файлы
> сам; если файл открыть не можешь — напиши автору точный путь и попроси приложить его в чат.

## 1. Что ты делаешь
Ты — художник квеста «Операция: Новый год» (зимний городок Полночье, время замерло на 23:59). Рисуешь
**8 картинок-слоёв для 30-секундного тизера**. Программист оживит их кодом: камера, иней, снег, свет, надписи.
Раскадровка, чтобы понимать, зачем каждая картинка: `docs/trailer/TEASER.md`.

## 2. Перед началом прочитай
1. `docs/cutscenes/PILOT_PROMPTS.md` — **только часть A**: блоки `[PANEL_BG]`, `[PANEL_CHAR]`, описания
   `{KSYUSHA}` и `{SPITZ}`, самопроверка A.5, формат отчёта A.6. Всё оттуда действует и здесь.
2. Эталоны манеры (открой и держи как образ): `docs/refs/PREVIEW_SCREENSHOT7_493907.png`,
   `docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.
3. Эталоны героев на весь тизер: `docs/refs/ref_ksyusha_sheet.webp`, `docs/refs/ref_spitz_sheet.png`.
4. Посмотри папку `docs/trailer/teaser/`: что там лежит — уже одобрено, начни с первой отсутствующей.
   Ответь строкой: «Прочитал. Тизер, начинаю с картинки N — <имя файла>».

## 3. Правила (коротко)
- **Одна картинка за ответ.** Промпт = блок из части A + английский текст картинки ниже. После — самопроверка и
  отчёт, **жди «ок»**.
- **Никаких букв, цифр, надписей, пузырей, звуковых слов.** На циферблате — только риски и узоры, без цифр.
- **Не рисуй** иней поверх кадра, снег в воздухе, свечение, искры, «!» — это делает код. Исключение — где в тексте
  картинки сказано «frozen/frost» про самих жителей.
- Фоны — 3:2 с запасом сцены по всем краям (камера будет двигаться). Персонажи — прозрачный фон или ровный `#00FF00`,
  **без шахматки**, без ореола и тени.
- **Нельзя спойлеров:** не рисуй кошку, кошачьи следы, хвостатые тени, поезд, Духа, праздник.
- Отдавай PNG без уменьшения. Сохраняй (или отдавай в чате) под именем из таблицы → `docs/trailer/teaser/<имя>.png`.
- Начал плыть дизайн — предложи новый чат с картинки N. Тут разумно после 4.

## 4. Картинки

| # | Файл | Блок | Эталоны (открой перед рисованием) |
|---|---|---|---|
| 1 | `t01_clock_face` | `[PANEL_BG]` | `public/assets/img/backgrounds/bg_chapel_t23.webp`, `docs/cutscenes/intro/i01_town_top.png` (как выглядит башня Часовни) |
| 2 | `t02_square_frozen` | `[PANEL_BG]`* | `public/assets/img/backgrounds/bg_square_t23.webp`, `public/assets/img/characters/nika_frozen.png`, `public/assets/img/characters/sveta_frozen.png`, `public/assets/img/characters/snowman_idle.png` |
| 3 | `t03_house_window` | `[PANEL_BG]` | `public/assets/img/backgrounds/bg_street_home_t23.webp` |
| 4 | `t04_ksyusha_loupe` | `[PANEL_CHAR]` | `docs/refs/ksyusha_front_assembled.png`, `public/assets/img/characters/ksyusha_full_loupe.png` (какая у неё лупа) |
| 5 | `t05_spitz_sniff` | `[PANEL_CHAR]` | `docs/refs/ref_spitz_sheet.png`, `docs/refs/spitz_assembled.png` |
| 6 | `t06_dark_lane` | `[PANEL_BG]` | `public/assets/img/backgrounds/bg_street_home_t23.webp`, `public/assets/img/characters/m_shadow_peek.png` (только чтобы понять размер фигуры у фонаря — **саму фигуру не рисуй**) |
| 7 | `t07_town_ledge` | `[PANEL_BG]` | `docs/cutscenes/intro/i01_town_top.png`, `public/assets/img/backgrounds/bg_square_t23.webp` |
| 8 | `t08_ksyusha_spitz_back` | `[PANEL_CHAR]` | `docs/refs/ksyusha_back_assembled.png`, `docs/refs/ref_spitz_sheet.png`, готовая `docs/trailer/teaser/t07_town_ledge.png` (масштаб и свет) |

\* В картинке 2 из блока `[PANEL_BG]` **убери строку** «No characters, no people, no animals»: застывшие жители —
часть фона.

### 1. `t01_clock_face`
Extreme close-up of the great clock face of the old town Chapel tower at night, seen slightly from below. Ornate
brass and dark wood frame with snow on the top rim, a cream dial with only tick marks and small ornaments — **no
numerals**. Both hands point almost straight up: the hour hand exactly at the top, the minute hand **one tick before
the top**. Warm amber light from inside the tower glows through tiny gaps around the dial, cold blue night sky at the
corners. Leave wide margins around the dial for a slow camera push-in.

### 2. `t02_square_frozen`
Wide shot of the town square at night (same square, houses and big Christmas tree as the attached background), as if
time stopped in the middle of a festive evening. Four or five townsfolk frozen mid-motion, all **covered in pale
blue frost, greyish-white like ice statues**: a child throwing a snowball (the snowball hangs in the air, also
frosted), a woman pouring cocoa from a thermos (the stream frozen into an icy arc), a man slipping on ice with arms
up, the snowman holding a shovel. Their poses are funny, not scary. Lamps and shop windows still warm amber, the rest
cool blue. Wide margins left and right for a slow pan. No snowflakes in the air.

### 3. `t03_house_window`
Ksyusha's house on the snowy street (the same house as the attached background), seen from across the street at a
low angle. Night. **Exactly one window on the upper floor is warmly lit** (amber, a Christmas tree silhouette and a
garland visible inside), every other window is dark. Snow on the roof and the steps, a street lamp at the side.
Clear empty space around the lit window. No people, no footprints.

### 4. `t04_ksyusha_loupe`
{KSYUSHA}. Head and shoulders, close-up, front 3/4 view facing right. She raises a brass magnifying glass to her
right eye: the eye looks huge through the lens, the other eye narrowed in a sly, determined detective squint, a
confident half-smile. Scarf fringe slightly swinging. The image is cut at the chest (this crop is intended).

### 5. `t05_spitz_sniff`
{SPITZ}. Full body, side view facing right. Nose pressed down to the ground, sniffing hard, eyes wide and focused,
ears perked, tail up and curled, the little bell on the cap swinging forward. Energetic, comic "on the trail" pose.
No ground, no snow under the paws.

### 6. `t06_dark_lane`
A narrow snowy lane between two old houses at night, seen from the street entrance. In the middle ground stands an
old iron street lamp with a warm amber light; behind the lamp the lane goes into **deep blue darkness** with
soft shapes of a fence and a crooked roof. The lamp post must be wide enough to hide a tall thin figure behind it.
Mysterious but cozy, not horror. No people, no animals, no footprints.

### 7. `t07_town_ledge`
Night view over the whole snowy town of Polnochye from a high snowy rooftop ledge in the foreground (the ledge fills
the bottom fifth of the image, with an empty flat area in the middle where two characters will stand). Below:
rooftops with snow, tiny warm windows, the big Christmas tree on the square; in the distance in the centre the
Chapel tower with its clock face glowing amber. Deep blue starry sky with a lot of empty space at the top (the title
will be placed there). No snowflakes in the air.

### 8. `t08_ksyusha_spitz_back`
{KSYUSHA} and {SPITZ} together, seen **from behind**, full body, standing side by side looking into the distance.
Ksyusha has her hands on her hips, head slightly tilted, scarf ends fluttering in the wind; the spitz sits at her
right foot, also looking forward, tail curled. Scale: the spitz is about knee-high to Ksyusha. Rim light from the
front (warm amber from the town below), cool blue on the backs. This is the only image with two characters.

## 5. Следи (самопроверка тизера)
- На циферблате (1) нет цифр, минутная стрелка на одно деление левее верха.
- В 2 жители в инее и узнаются как обычные горожане, позы смешные; снежок висит в воздухе.
- В 3 горит **ровно одно** окно.
- В 4 и 8 Ксюша по эталону: шапка с двумя кошачьими ушами, медные волосы, розово-красный шарф с бахромой, жемчуг,
  тёмно-коричневый пуховик; голые руки, без варежек; на руке 5 пальцев.
- В 6 и 7 нет людей; в 7 сверху много пустого неба под название.
- Нигде нет кошки, поезда и букв.
