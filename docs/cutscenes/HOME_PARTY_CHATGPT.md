# Ролик «Все дома» — задание для ChatGPT (все картинки)

> 11.12.2026. Статус: **[PROPOSED]** сюжет (автор: «последний сценарий для пати дома»), картинки ждут правки автора.
> Раскадровка — `CUTSCENES.md` §11. Правила, блоки промптов и самопроверка — часть A файла `PILOT_PROMPTS.md`;
> здесь они не повторяются. Файл ролика — `public/assets/video/home_party.mp4` (≈40 с).

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`** (не `master`: там этих файлов нет). Только читать, ничего не менять.

**Прочитай целиком, по порядку:**
1. этот файл;
2. `docs/cutscenes/PILOT_PROMPTS.md` — **только часть A** (правила, блоки `[PANEL_BG]`/`[PANEL_CHAR]`, `{KSYUSHA}`,
   `{SPITZ}`, самопроверка, формат отчёта). Картинки части B уже нарисованы, их не повторяй;
3. `docs/cutscenes/CUTSCENES.md` — §0 (общие правила) и §11 (раскадровка этого ролика).

**Не читай** `docs/archive/` (устарело) и не бери задания на картинки из других документов.

**Как работать.** Строго по части A `PILOT_PROMPTS.md`: одна картинка за ответ → самопроверка → отчёт → ждёшь «ок».
Порядок — по номерам, 1 → 9. Картинки 1–8 уже одобрены, сейчас нужна только **картинка 9**. Каждый эталон из строки «Эталоны» **открой из репозитория и используй как образ**, а не
только упоминай. Ко всем картинкам дополнительно — эталоны манеры: `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и
`docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.

**Квартира** — пустая комната игры `public/assets/img/backgrounds/bg_apartment_t23.webp`. Старую иллюстрацию праздника
`bg_apartment_finale_t23.png` **не используй как образ гостей**: на ней устаревшие персонажи (Лёха там пекарь). Ролик
заканчивается на новой общей картинке 9 (`h09_party_final.png`), она же станет фоном игры после ролика.

**Как выглядят гости в финале** — по эталонам из таблицы ниже и по уже одобренным картинкам этого ролика
(`docs/cutscenes/home_party/h03…h08`). Лёха — **детектив**, как на `h07_friends_toast.png` и
`docs/cutscenes/midnight/m09_friends_run.png`.

**Куда класть.** Если можешь записывать в репозиторий — в `docs/cutscenes/home_party/` под именем из задания. Если
нет — отдай PNG в чате с этим именем, автор сохранит сам.

**Сюжет одной фразой.** Новый год наступил, Часы идут. Все, кому Ксюша помогла за эту ночь, идут к ней домой
праздновать: подруги Ника, Света и Лёха, шпиц, кошка Василиса, Мудрая улитка, бывший ворчун господин Брюзгин,
пряничный Пряня и обезьянка Фифа. Короткие тёплые сценки: каждый гость по-своему радуется празднику. Тёплый эпилог
игры: уютно, смешно и чуть-чуть до слёз.

**Персонажи из игры** (дизайн менять нельзя, ракурс и поза — новые):

| Метка | Эталоны | Описание для промпта |
|---|---|---|
| `{KSYUSHA}` | `docs/refs/ref_ksyusha_sheet.webp` | см. `PILOT_PROMPTS.md` §A.4 |
| `{SPITZ}` | `docs/refs/ref_spitz_sheet.png`, `docs/refs/spitz_assembled.png` | см. `PILOT_PROMPTS.md` §A.4 |
| `{VASILISA}` | `docs/refs/ref_vasilisa_sheet.png`, `public/assets/img/characters/vasilisa_curled.png` | `a slim grey-brown tabby cat with dark stripes, a pale cream chest and muzzle, big yellow-green eyes, a small notch torn out of the tip of her left ear, a long striped tail` |
| `{NIKA}` | `docs/refs/nika_assembled.png` | `a young woman with long wavy dark-brown hair, a cream knitted pom-pom beanie, a red knitted scarf, a dark green winter coat with fluffy cream trim, a cream apron with a cocoa-cup print, brown fur-trimmed boots` |
| `{LEKHA}` | `docs/cutscenes/home_party/h07_friends_toast.png` (справа), `docs/cutscenes/midnight/m09_friends_run.png` (в центре) | `a young woman detective with a wavy chin-length blonde bob, a brown felt fedora hat with a dark band, a long brown double-breasted trench coat with a belt and a brass buckle, a cream shirt collar, dark green trousers, brown lace-up boots` |
| `{SVETA}` | `docs/refs/sveta_assembled.png` | `a young woman with shoulder-length wavy chestnut-brown hair, a long plum-purple winter coat with a fluffy grey fur collar and a red bow at the waist, dark tights, brown fur-trimmed boots` |
| `{BRYUZGIN}` | `public/assets/img/characters/bryuzgin_head.png`, `public/assets/img/characters/bryuzgin_body.png` | `an old gentleman with wild grey hair, big bushy grey eyebrows and a thick grey moustache, a big red nose, a brown tweed jacket with elbow patches, a dark waistcoat with a watch chain, brown trousers` |
| `{FIFA}` | `public/assets/img/characters/fifa_head.png`, `public/assets/img/characters/fifa_stand.png` | `a small slim ginger monkey with a curly tail, cream face and belly fur, big amber eyes, a small teal cap decorated with shiny jewels` |
| `{PRYANYA}` | `public/assets/img/characters/pryanya_head_happy.png`, `public/assets/img/characters/pryanya_body_happy.png` | `a small gingerbread man with cream icing swirls on his head, icing trim on arms and legs, red candy buttons on his chest, a round head with a big cheerful face` |
| `{SNAIL}` | `public/assets/img/characters/snail_head.png`, `public/assets/img/characters/snail_body.webp`, `docs/refs/chapel_snail_flower_preview.webp` | `a wise green snail with a brass monocle on one eye and two long feelers, her shell is a golden pocket watch with a clock face` |

Каждый эталон, где голова и тело — отдельные файлы, открывай **оба** и собирай персонажа целиком.

---

## Картинки 1–9

Снег, салют, пар над какао, искры, пузыри, звуковые слова делает программист — **не рисуй их**. Букв нет.

### Кадр 1 — идут домой

**1. `h01_street_home.png`** — `[PANEL_BG]`, **широкая 8:3** (если не выходит — 3:2 с запасом по краям, скажи в отчёте).
Эталоны: `public/assets/img/backgrounds/bg_street_home_t23.webp`, `docs/refs/street_home_t23_scale.webp`.
```
The same snowy street in front of Ksyusha's house as the reference, a wide side view at night: the house with the
entrance door on the right, one window on an upper floor glowing especially warm and bright (Ksyusha's apartment),
other windows lit softly, lanterns, garlands, a clean snowy sidewalk running across the whole image at the bottom.
No people, no animals.
```

**2. `h02_procession.png`** — `[PANEL_CHAR]`, **силуэты**, широкая полоса. Эталоны: `docs/refs/story_silhouettes_gifts_preview.webp`, `docs/cutscenes/intro/i05_shadow_play.png`, все эталоны персонажей из таблицы.
```
A long horizontal row of pure solid black silhouettes walking to the right in a single file, like a shadow play,
each silhouette clearly recognizable by its outline: first a young woman in a beanie with two cat ears carrying a
small fluffy spitz in her arms, a slim cat with a long tail walking at her feet; then three young women (one in a
pom-pom beanie, one with a bandana knot on her head, one in a long coat with a fur collar), one of them carrying a
snail with a round pocket-watch shell on her palm; then an old man with wild hair and a moustache carrying a gift box;
then a small monkey with a curly tail riding on his shoulder; then a small gingerbread man skipping at the end. Pure
black silhouettes without any inner details, on a transparent background.
```

### Кадр 3 — страница из шести панелей (по одному гостю)

Каждая картинка 3–8 — `[PANEL_CHAR]` на прозрачном фоне: программист сам кладёт их в панели комикса на фон квартиры.
Эталон квартиры для всех: `public/assets/img/backgrounds/bg_apartment_t23.webp`.

**3. `h03_fifa_ornament.png`** — `{FIFA}`. Эталоны: `fifa_head.png`, `fifa_stand.png`, `bg_apartment_t23.png`.
```
{FIFA} standing on her toes on a small Christmas tree branch (draw only one short green fir branch under her feet),
hanging a big shiny silver Christmas ball on the branch above with one hand and admiring it with dreamy, sparkling
eyes, the other hand on her heart. A happy proud smile.
```

**4. `h04_bryuzgin_cocoa.png`** — `{BRYUZGIN}`. Эталоны: `bryuzgin_head.png`, `bryuzgin_body.png`, `bg_apartment_t23.png`.
```
{BRYUZGIN} sitting deep in a soft green armchair-sofa (draw the seat, back and armrest of a green sofa with a red
checkered plaid over his knees), holding a big cocoa mug with both hands near his face, eyes closed with pleasure, a
warm, slightly embarrassed smile under the moustache. Seen 3/4 from the front.
```

**5. `h05_pryanya_gift.png`** — `{PRYANYA}` + рука `{KSYUSHA}`. Эталоны: `pryanya_head_happy.png`, `pryanya_body_happy.png`, `ref_ksyusha_sheet.webp`.
```
{PRYANYA} standing on tiptoe, solemnly holding up with both hands a big heart-shaped gingerbread cookie with white
icing decoration, offering it up and to the right; a huge proud happy smile, cheeks blushing. From the top right
corner a girl's bare hand in a dark brown puffer jacket sleeve reaches down to take the gift (the hand is cut by the
image edge).
```

**6. `h06_snail_table.png`** — `{SNAIL}`. Эталоны: `snail_head.png`, `snail_body.png`, `chapel_snail_flower_preview.webp`.
```
{SNAIL} on a small piece of wooden tabletop (draw only a short plank of the table), next to a bright orange
tangerine and a small cup of tea, a tiny red flower stuck on top of her pocket-watch shell like a party hat, looking
at the tangerine with a wise, amused, satisfied smile, monocle shining.
```

**7. `h07_friends_toast.png`** — `{NIKA}` + `{SVETA}` + `{LEKHA}`. Эталоны: `nika_assembled.png`, `sveta_assembled.png`, `bg_apartment_t23.png`; Лёха — детектив (см. таблицу).
```
{NIKA}, {SVETA} and {LEKHA}, from the waist up, standing close together and clinking three big cocoa mugs in the
middle, laughing; Nika in the middle with her eyes squeezed with joy, Sveta on the left leaning in, Lekha on the right
with a mischievous grin. Indoor clothes as on the party illustration (coats off if they are off there).
```

**8. `h08_spitz_vasilisa.png`** — `{SPITZ}` + `{VASILISA}`. Эталоны: `ref_spitz_sheet.png`, `ref_vasilisa_sheet.png`, `vasilisa_curled.png`.
```
{SPITZ} and {VASILISA} curled up together asleep on a piece of red patterned rug (draw only a small oval piece of the
rug): the spitz is a round fluffy ball, the cat is curled around him with her striped tail over his back, his red
keeper's cap with the bell has slipped onto her head. Both smiling in their sleep. Seen from above at a 3/4 angle.
```

---

### Кадр 5 — все дома (общий план, последний кадр ролика и фон игры)

**9. `h09_party_final.png`** — `[PANEL_BG]` с персонажами, **ровно 16:9, 1920×1080** (если выходит другой размер —
скажи в отчёте). **Сделай её правкой** пустой квартиры `public/assets/img/backgrounds/bg_apartment_t23.webp`: стены,
окно, мебель, ёлка, часы, дверь, ковёр остаются на своих местах до пикселя — меняется только то, что сказано. Эталоны:
`bg_apartment_t23.png`, все эталоны персонажей из таблицы, одобренные `h03…h08` этого ролика.

Это главный кадр финала: камера отъезжает на него, и игрок видит, что все сценки страницы гостей — в одной комнате.
Гости — живая, тёплая группа, а не шеренга: разной глубины, повёрнуты друг к другу, кто-то смеётся, кто-то
переглядывается. Все целиком в кадре, никто не обрезан краем и не перекрывает лицо другого.
```
The same cozy apartment as the reference, exactly the same room, furniture and camera, now a New Year party is in
full swing. Warm golden light from the lamps and candles, the window shows the snowy night town (no fireworks, no
snowflakes inside). Everyone is clearly recognizable, full body, natural sizes relative to the room:
- in the center on the rug, facing the viewer: {KSYUSHA}, smiling happily, holding a heart-shaped gingerbread cookie;
- at her feet on the rug: {SPITZ} and {VASILISA} sitting close together, the cat leaning against the spitz, both
  looking up at Ksyusha;
- next to her on the right on the floor: {PRYANYA}, proud and happy, pointing at the gingerbread heart in her hands;
- on the left: {BRYUZGIN} sitting on the green sofa under a red checkered plaid, a big cocoa mug in both hands,
  smiling warmly;
- by the Christmas tree: {FIFA} perched on a low branch, hanging a shiny silver ball, admiring it;
- on the round table among tea cups and tangerines: {SNAIL} with a tiny red flower on her shell like a party hat;
- around the table on the right half of the room: {NIKA}, {SVETA} and {LEKHA} standing together, laughing and
  clinking three big cocoa mugs.
Leave the floor in the lower part of the image mostly free in front of the characters. No text, no letters.
```

---

## Готовые картинки, которые программист берёт сам (рисовать не нужно)

- `docs/cutscenes/intro/p4_window.png` — окно квартиры (кадр 2: снег теперь падает, в стекле салют — кодом);
- `docs/cutscenes/intro/p2_clock.png` — часы квартиры (кадр 4: стрелки за полночь — кодом);
- `public/assets/img/backgrounds/bg_apartment_t23.webp` — пустая квартира, основа для картинки 9.

## Как Claude соберёт ролик (для автора)

| Кадр §11 | Картинки |
|---|---|
| 1 Идут домой | 1 + 2 ползёт вправо к подъезду, снегопад — кодом |
| 2 Окно | `intro/p4_window` + падающий снег и салют — кодом |
| 3 Страница гостей | 3–8 по одной в панели, панели на размытом фоне квартиры |
| 4 Часы | `intro/p2_clock`, стрелки за XII — кодом |
| 5 Общий план | отъезд на картинку 9 `h09_party_final.png`; она же становится фоном игры, затем диалог `finale_party` |
