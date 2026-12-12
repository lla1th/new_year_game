# Ролик «Полночь» — задание для ChatGPT (все картинки)

> 11.12.2026. Статус: **[PROPOSED]** сюжет (автор: «напиши сценарий празднования Нового года у ёлки»), картинки ждут
> правки автора. Раскадровка — `CUTSCENES.md` §10. Правила, блоки промптов и самопроверка — часть A файла
> `PILOT_PROMPTS.md`; здесь они не повторяются. Файл ролика — `public/assets/video/midnight.mp4` (≈40 с).

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`** (не `master`: там этих файлов нет). Только читать, ничего не менять.

**Прочитай целиком, по порядку:**
1. этот файл;
2. `docs/cutscenes/PILOT_PROMPTS.md` — **только часть A** (правила, блоки `[PANEL_BG]`/`[PANEL_CHAR]`, `{KSYUSHA}`,
   `{SPITZ}`, самопроверка, формат отчёта). Картинки части B уже нарисованы, их не повторяй;
3. `docs/cutscenes/CUTSCENES.md` — §0 (общие правила) и §10 (раскадровка этого ролика).

**Не читай** `docs/archive/` (устарело) и не бери задания на картинки из других документов.

**Как работать.** Строго по части A `PILOT_PROMPTS.md`: одна картинка за ответ → самопроверка → отчёт → ждёшь «ок».
Порядок — по номерам, 1 → 10. Каждый эталон из строки «Эталоны» **открой из репозитория и используй как образ**, а не
только упоминай. Ко всем картинкам дополнительно — эталоны манеры: `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и
`docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.

**Куда класть.** Если можешь записывать в репозиторий — в `docs/cutscenes/midnight/` под именем из задания. Если
нет — отдай PNG в чате с этим именем, автор сохранит сам.

**Сюжет одной фразой.** Ксюша, шпиц (хранитель Часов) и кошка Василиса вернули в Часовую башню три пропавшие детали.
Ксюша ставит их в механизм, шпиц и Василиса вместе заводят Часы — и бьёт полночь. Время снова идёт: снег, висевший в
воздухе, падает, в городе зажигаются окна, все оттаивают, подруги бегут обнимать Ксюшу, над ёлкой салют. Главный
праздник игры — самый яркий и радостный ролик.

**Окна, салют, снег, искры, сияние — делает программист.** Город на картинке 7 рисуй с **тёмными** окнами.

**Персонажи и предметы из игры** (дизайн менять нельзя, ракурс и поза — новые):

| Метка | Эталоны | Описание для промпта |
|---|---|---|
| `{KSYUSHA}` | `docs/refs/ref_ksyusha_sheet.webp`, `public/assets/img/characters/ksyusha_full_use.png` | см. `PILOT_PROMPTS.md` §A.4. **Без варежек: руки голые** |
| `{SPITZ}` | `docs/refs/ref_spitz_sheet.png`, `docs/refs/spitz_assembled.png` | см. `PILOT_PROMPTS.md` §A.4 |
| `{VASILISA}` | `docs/refs/ref_vasilisa_sheet.png`, `public/assets/img/characters/vasilisa_cry_smile_sheet.png` | `a slim grey-brown tabby cat with dark stripes, a pale cream chest and muzzle, big yellow-green eyes, a small notch torn out of the tip of her left ear, a slightly scruffy patch of fur on her side, a long striped tail` |
| `{NIKA}` | `docs/refs/nika_assembled.png`, `public/assets/img/characters/nika_head.png` | `a young woman with long wavy dark-brown hair, a cream knitted pom-pom beanie, a red knitted scarf, a dark green winter coat with fluffy cream trim, a cream apron with a cocoa-cup print, a red thermos, brown fur-trimmed boots` |
| `{LEKHA}` | `docs/refs/lekha_assembled.png`, `public/assets/img/characters/lekha_head.png` | `a young woman with shoulder-length wavy brown hair, a red bandana tied on her head, a cream shirt with rolled-up sleeves, a long brown leather baker's apron with flour stains, a big brass key on her belt, dark green trousers, brown boots` |
| `{SVETA}` | `docs/refs/sveta_assembled.png`, `public/assets/img/characters/sveta_head_delight.png` | `a young woman with shoulder-length wavy chestnut-brown hair, warm brown eyes, a long plum-purple winter coat with a fluffy grey fur collar and a red bow at the waist, dark tights, brown fur-trimmed winter boots` |
| детали Часов | `public/assets/img/items/PART_SPRING.png`, `public/assets/img/items/PART_GEAR.png`, `public/assets/img/items/PART_HANDS.png` | пружина, латунная шестерёнка, пара стрелок |

**Место — то же, что в игре:** башня — `public/assets/img/backgrounds/bg_tower_mechanism_t23.webp`,
`docs/refs/tower_mechanism_t23_scale.webp`, `docs/refs/gears_t24_scale.webp`; площадь в полночь —
`public/assets/img/backgrounds/bg_square_midnight_t23.webp` (её программист берёт как есть, рисовать не нужно).

---

## Картинки 1–10

Звуковые слова, «БОМ!», салют, искры, снег, свет окон делает программист — **не рисуй их**. Букв и цифр нет: на
циферблате — только черточки, без цифр.

### Кадр 1 — детали в механизм

**1. `m01_mechanism.png`** — `[PANEL_BG]`. Эталоны: `bg_tower_mechanism_t23.png`, `tower_mechanism_t23_scale.webp`, `gears_t24_scale.webp`.
```
Close-up of the brass clockwork mechanism under the big round clock face in the same tower as the reference: a
polished brass panel with three EMPTY places clearly visible: an empty round drum for a coiled spring on the left, an
empty gear axle with a gap between two big brass gears in the middle, and an empty central spindle for the clock
hands on the right. Pipes, rivets, small gears around, warm lamp light. No people, no animals.
```

**2. `m02_parts.png`** — `[PANEL_CHAR]`, три предмета **раздельно** на одном холсте. Эталоны: `PART_SPRING.png`, `PART_GEAR.png`, `PART_HANDS.png`.
```
Three separate objects laid out side by side with wide empty space between them, each seen straight from the front,
same design as the attached item icons: 1) a coiled steel-and-brass clock spring, 2) a polished brass clock gear with
teeth, 3) a pair of ornate black-and-gold clock hands (hour and minute) joined at the center pin. No hands holding
them, no background.
```

**3. `m03_ksyusha_insert.png`** — `[PANEL_CHAR]` + `{KSYUSHA}`. Эталоны: `ksyusha_full_use.png`, `ref_ksyusha_sheet.webp`.
```
{KSYUSHA}, side view facing right, upper body leaning forward, both bare hands stretched forward at chest height as
if pressing a part into a machine, a focused determined face, tongue slightly out at the corner of her mouth. The
image is cut at the hips. Hands empty (the part is a separate layer).
```

### Кадр 2 — заводной ключ

**4. `m04_wind_key.png`** — `[PANEL_CHAR]` + `{SPITZ}` + `{VASILISA}` + ключ.
Эталоны: `ref_spitz_sheet.png`, `ref_vasilisa_sheet.png`, `bg_tower_mechanism_t23.png`.
```
A big brass winding key (a butterfly-shaped handle on a short shaft, as tall as the animals) seen from the front.
{SPITZ} on the left side of the key and {VASILISA} on the right side, both standing on their hind legs, pushing the
key's wings together with their front paws with all their strength: eyes squeezed, cheeks puffed, tails up. They
look at each other with a cheeky team smile. Only the two animals and the key.
```

### Кадр 3 — циферблат

**5. `m05_clock_face.png`** — `[PANEL_BG]`. Эталоны: `bg_tower_mechanism_t23.png`.
```
The big round clock face of the same tower seen straight from the front and very close, filling most of the frame:
a warm glowing amber glass dial with ornate brass spokes and a brass rim, simple tick marks instead of numbers, an
empty brass center pin — NO hands (the hands are a separate layer). The brass mechanism and pipes around the rim.
No numbers, no letters.
```

**6. `m06_clock_hands.png`** — `[PANEL_CHAR]`. Эталоны: `PART_HANDS.png`, картинка 5.
```
The two hands of the same big tower clock, ornate black iron with gold details, drawn SEPARATELY side by side,
each pointing straight up: a shorter wide hour hand and a longer thin minute hand, each with a round hole at its pivot
end. Big, at the scale of the clock face in the attached image. No background.
```

### Кадр 4 — город из окна

**7. `m07_town_window.png`** — `[PANEL_BG]`. Эталоны: `bg_tower_mechanism_t23.png`, `docs/cutscenes/intro/i01_town_top.png`, `bg_square_midnight_t23.png`.
```
View from inside the clock tower through a big arched window with a wooden frame: the whole snowy fairy-tale town of
Midnight below at night, roofs, chimneys, the square with the big Christmas tree in the middle, the fair and the
railway station far away. ALL windows of the houses are DARK, the tree lights OFF, only the star on the treetop is a
small gold point. Starry deep blue sky. No people, no animals.
```

**8. `m08_town_window_lit.png`** — ✎ **правка картинки 7**. Эталоны: готовая картинка 7, `bg_square_midnight_t23.png`.
```
Edit the attached image: keep everything exactly in place to the pixel, only turn the lights ON: every window of
every house glows warm amber, the garlands and the Christmas tree glow with colored lights, warm light spills on the
snow. Nothing else changes.
```

### Кадр 5 — подруги бегут

**9. `m09_friends_run.png`** — `[PANEL_CHAR]` + `{NIKA}` + `{LEKHA}` + `{SVETA}` (три персонажа на одном холсте).
Эталоны: `nika_assembled.png`, `lekha_assembled.png`, `sveta_assembled.png`.
```
{NIKA}, {LEKHA} and {SVETA} running toward the viewer side by side, slightly overlapping, arms flung wide open for a
big hug, overjoyed: open-mouth laughing smiles, scarves and hair flying, one boot off the ground each. Full figures,
front 3/4 view, the same scale for all three.
```

**10. `m10_ksyusha_laugh.png`** — `[PANEL_CHAR]` + `{KSYUSHA}` + `{SPITZ}`. Эталоны: `ref_ksyusha_sheet.webp`, `docs/refs/ksyusha_front_assembled.png`, `ref_spitz_sheet.png`.
```
{KSYUSHA}, front view, from the knees up, laughing with her head tilted back and eyes squinted with happiness,
holding {SPITZ} up in both bare arms at face height like a trophy; the spitz is laughing too, tongue out, paws up.
```

---

## Как Claude соберёт ролик (для автора)

| Кадр §10 | Картинки |
|---|---|
| 1 Детали в механизм | 1 + 3 сбоку, детали из 2 влетают в гнёзда по одной, искры — кодом |
| 2 Заводной ключ | 4, раскачка «раз-два-три» и поворот — кодом |
| 3 Циферблат | 5 + стрелки из 6 прыгают к XII, волна «БОМ!» — кодом |
| 4 Город из окна | 7 → 8 по кругу от центра, снег трогается — кодом |
| 5 Подруги бегут | 9 надвигается, 10 смеётся |
| 6–7 Салют, площадь | фон игры `bg_square_midnight_t23.png`, проезд по панораме к ёлке, салют — кодом; встаёт на кадр игры |
