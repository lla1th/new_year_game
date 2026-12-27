# Недостающие кадры для роликов — задание для ChatGPT

> 22.12.2026. Статус: **[APPROVED]**, 19 кадров нарисованы и стоят в роликах; пункт 41 в `docs/CHATGPT_QUEUE.md`. Зачем каждая картинка — `CINEMATIC_REVIEW.md`.
> Здесь только картинки ★; ☆ описаны там же, задание на них напишем, если понадобятся.

## 0. Для ChatGPT

Репозиторий `lla1th/new_year_game`, **ветка `master`**. Только читать. `docs/archive/` не читать.

1. Прочитай этот файл и **часть A** файла `docs/cutscenes/PILOT_PROMPTS.md`: блоки `[PANEL_BG]`, `[PANEL_CHAR]`,
   описания `{KSYUSHA}`, `{SPITZ}` и самопроверка §A.5.
2. Иди по порядку, без вопросов и ожидания «ок», сколько картинок успеешь за ответ. На каждую — своя генерация:
   открой эталоны → нарисуй → самопроверка → отчёт одной строкой.
3. Пометка **«правка»** — открой названную картинку и меняй только сказанное. Размер холста, положение, масштаб и линии
   остального остаются на месте: две картинки накладываются друг на друга.
4. Букв, инея, свечения, снега в воздухе, пара, искр и линий скорости **не рисуй** — их добавляет код.
5. Руки Ксюши всегда голые, без варежек. Если блок `[PANEL_CHAR]` говорит «один персонаж», а в задании их несколько —
   верно задание.
6. Отдавай PNG под именем из задания. Папка — в заголовке раздела.

Эталоны манеры ко всем картинкам: `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и соседние картинки той же папки ролика.

| Метка | Эталон | Описание для промпта |
|---|---|---|
| `{VASILISA}` | `docs/refs/ref_vasilisa_sheet.png` | `a slim grey-brown tabby cat with dark stripes, a pale cream chest and muzzle, big yellow-green eyes, a small notch torn out of the tip of her left ear, a long striped tail` |
| `{NIKA}` | `docs/refs/nika_assembled.png` | `a young woman with long wavy dark-brown hair, a cream knitted pom-pom beanie, a red knitted scarf, a dark green winter coat with fluffy cream trim, a cream apron with a cocoa-cup print, brown fur-trimmed boots` |
| `{LEKHA}` | `docs/cutscenes/midnight/m09_friends_run.png` (в центре) | `a young woman detective with a wavy chin-length blonde bob, a brown felt fedora hat with a dark band, a long brown double-breasted trench coat with a belt and a brass buckle, dark green trousers, brown lace-up boots` |
| `{SVETA}` | `docs/refs/sveta_assembled.png` | `a young woman with shoulder-length wavy chestnut-brown hair, a long plum-purple winter coat with a fluffy grey fur collar and a red bow at the waist, dark tights, brown fur-trimmed boots` |
| `{BRYUZGIN}` | `public/assets/img/portraits/portrait_bryuzgin.png`, `docs/cutscenes/home_party/h04_bryuzgin_cocoa.png` | `an old gentleman with wild wavy grey hair, huge bushy grey eyebrows, a big droopy grey moustache, a big red nose, a brown tweed suit` |
| `{KONDITER}` | `docs/cutscenes/pryanya_ride/r03_konditer_pryanya_walk.png` | `a plump kind man with a tall white chef's hat, wavy brown hair, a big curled brown moustache, rosy cheeks, a dark green shirt with rolled-up sleeves, a cream apron dusted with flour, brown trousers and brown boots` |
| `{PRYANYA}` | `docs/cutscenes/pryanya_ride/r07_sleigh_ride.png` | `a small gingerbread man with a white icing curl on his round head, icing eyebrows and smile, icing zigzag trim at wrists and ankles` |

---

## 1. Первая очередь

### Полночь — `docs/cutscenes/midnight/`

**1. `m11_friends_watch_sky.png`** — `[PANEL_CHAR]`, альбомная 3:2. Эталоны: `m09_friends_run.png`, `m10_ksyusha_laugh.png`, `docs/refs/ksyusha_back_assembled.png`.
```
A group seen FROM BEHIND, waist-up, standing close together in a row and looking up at the night sky; the image is cut
at the waist (this crop is intended). In the center {KSYUSHA} with {SPITZ} sitting on her shoulder and {VASILISA} in
her arms, her tail hanging over the elbow. To the left {NIKA}, to the right {LEKHA}, then {SVETA}; their arms are
around each other's shoulders. Heads tilted up, one arm points at the sky. Warm golden rim light along the top edges
of hats, hair and shoulders. No sky, no fireworks, transparent background.
```

**2. `m12_faces_firework.png`** — `[PANEL_CHAR]`, альбомная 3:2. Эталоны: `m10_ksyusha_laugh.png`, `ref_vasilisa_sheet.png`, `ref_spitz_sheet.png`.
```
Close-up, three faces pressed cheek to cheek, seen from slightly above, all looking up: {KSYUSHA} in the middle,
{SPITZ} on the left, {VASILISA} on the right. Ksyusha: eyes wide and shining, lips parted in quiet wonder, not
laughing. Spitz: mouth open in awe. Vasilisa: a small shy smile. Large glossy eyes with clear dark pupils and simple
white highlights only. Cut at the shoulders. Transparent background.
```

### Слёзы Ксюши — `docs/cutscenes/vasilisa_thaw/`

**3. `v09_ksyusha_tears_smile.png`** — **правка** `v04_hug_close.png`. Эталон кошки: `v06_cat_eyes_open.png`.
```
The same image, same canvas, same scale and pose. Change only the faces: {KSYUSHA}'s eyes are now open, wet and
shining, looking down at the cat; eyebrows raised in the middle, a trembling happy smile through tears, one tear on
the cheek. {VASILISA} has opened her yellow-green eyes, ears up, and looks up at her. Hands, clothes, hair stay
exactly the same.
```

**4. `v10_cat_eyes_half.png`** — **правка** `v06_cat_eyes_open.png`. Вторым эталоном открой `v05_cat_face.png`.
```
The same image, same canvas. Change only the eyelids: the eyes are half open, heavy and sleepy, the iris visible as a
narrow band, pupils looking straight ahead. Everything else stays pixel-identical.
```

### Подарки Брюзгину — `docs/cutscenes/bryuzgin_gifts/`

**5. `e13_bryuzgin_smile.png`** — **правка** `e10_bryuzgin_tear.png`.
```
The same image, same canvas, same head position. Change only the expression: eyes softly narrowed and warm, lower lids
raised, the inner ends of the bushy eyebrows lifted, cheeks raised, the moustache corners curled up by a small,
awkward, long-forgotten smile. The tear stays on the cheek.
```

**6. `e12_hands_give_mug.png`** — `[PANEL_CHAR]`, альбомная 3:2. Эталоны: `e08_ksyusha_cocoa.png` (рукава и кружка).
```
Only {KSYUSHA}'s two bare hands and forearms, coming in from the LEFT edge of the image and reaching to the right.
The dark brown puffer jacket sleeves touch and are cut by the left edge (this crop is intended). The hands carefully
hold a plain cream mug of cocoa by its sides, palms slightly open, about to hand it over. The mug is upright and fully
visible, at the right part of the image. No face, no body, no steam. Transparent background.
```

### Первый выезд Пряни — `docs/cutscenes/pryanya_ride/`

**7. `r13_sleigh_crash.png`** — `[PANEL_CHAR]`, альбомная 3:2. Эталоны: `r07_sleigh_ride.png`, `r10_lamp.png`.
```
The exact moment of a cartoon collision, side view, the sleigh moving LEFT. The caramel-brown wooden sleigh has hit a
tall black-bronze street lamp post with its front: the front is crumpled against the post, the back has swung up into
the air at 35 degrees, the runners bend. The lamp post bends to the left at the point of impact, its lantern jerks.
{PRYANYA} has just been thrown out of the seat, flying up and to the left, arms and legs spread, eyes huge, mouth in a
round "oh". Two thermoses and three wrapped presents hang in the air. Funny, not scary; nobody is hurt.
Transparent background, no snow, no stars, no motion lines.
```

**8. `r14_sleigh_front.png`** — `[PANEL_CHAR]`, альбомная 3:2. Эталоны: `r07_sleigh_ride.png`, `r02_sleigh_side.png`.
```
The same sleigh seen straight FROM THE FRONT, low camera near the ground, racing toward the viewer: two big curved
steel runners in the foreground with strong perspective, carved wooden front with cream icing-like trim, a small ship's
steering wheel. Behind the wheel {PRYANYA}, laughing with wide open mouth, one hand on the wheel, the other thrown up.
Presents and thermoses bounce behind him. The sleigh is tilted about 10 degrees. Transparent background.
```

**9. `r15_konditer_run.png`** — `[PANEL_CHAR]`, лист 2×1, альбомная 2:1. Эталон: `r03_konditer_pryanya_walk.png`.
```
A sheet with TWO poses of the same man side by side, equal size, equal ground line, wide empty gap between them:
{KONDITER} running to the LEFT, side view. He is alone, nobody holds his hand. One arm is raised and waves, the other
reaches forward; worried eyebrows, open mouth, the chef's hat leans back. Pose 1: right leg forward, left leg pushing
off. Pose 2: left leg forward, right leg pushing off, the waving hand tilted to the other side. Both hands empty and
complete, five fingers each.
```

### Все дома — `docs/cutscenes/home_party/`

**10. `h10_guests_procession_color.png`** — `[PANEL_CHAR]`, самый широкий формат (3:1 или 16:9). Эталоны: `h02_procession.png` (порядок и шаг), `h07_friends_toast.png`, `h03_fifa_ornament.png`, `h04_bryuzgin_cocoa.png`, `h06_snail_table.png`.
```
A cheerful procession walking to the RIGHT, side view, everybody full body on one ground line, in full color, evening
light. From right to left: {VASILISA} trotting first with her tail up; {KSYUSHA} carrying {SPITZ} in her arms; {SVETA}
carrying the small green snail with a pocket-watch shell on her palms; {LEKHA}; {NIKA} with a red thermos; {BRYUZGIN}
with a wrapped present and a small ginger monkey in a teal cap on his shoulder; {PRYANYA} running last. Clear gaps
between the figures, nobody overlaps. Transparent background, no snow, no shadows.
```

---

## 2. Вторая очередь

### План Тика и Така — `docs/cutscenes/cage_trap/`

**11. `c11_ksyusha_in_cage.png`** — `[PANEL_CHAR]`, альбомная 3:2. Эталоны: `c07_ksyusha_latch.png`, `docs/refs/ref_ksyusha_sheet.webp`.
```
{KSYUSHA}, close-up from the chest up, 3/4 view facing right; the image is cut at the chest (intended). She holds a
small brass magnifying glass near her eye and leans to the right, but her eyes have already slid up and to the side:
she has just noticed something swinging above her. One eyebrow raised, the smile is freezing. No bars, no cage.
Transparent background.
```

**12. `c12_ksyusha_startled.png`** — **правка** картинки 11.
```
The same character, same scale, same crop and position. The instant after a loud bang: shoulders jumped up to the
ears, eyes round, pupils tiny, mouth open in a small "ah!", hair and the hat's cat ears bounced up, the magnifying
glass slipped out of her fingers and hangs in the air. Comic fright, not horror.
```

### Свет на ярмарке — `docs/cutscenes/fair_lights/`

**13. `f11_ksyusha_watch_lights.png`** — `[PANEL_CHAR]`, альбомная 3:2. Эталоны: `docs/refs/ksyusha_back_assembled.png`, `docs/refs/ref_spitz_sheet.png`.
```
Seen FROM BEHIND, at the lower left corner of the image, cut by the bottom edge at the waist (intended): {KSYUSHA},
head slightly tilted up, one hand lifted to her cheek in wonder. {SPITZ} sits on her right shoulder, ears up, tail in
mid-wag. Both small enough to leave the right two thirds of the image empty. Warm golden rim light on the edges facing
right. Transparent background.
```

### Бегом к Часовне — `docs/cutscenes/street/`

**14. `s07_run_cycle.png`** — `[PANEL_CHAR]`, лист 4×1, самый широкий формат. Эталоны: `s05_scarf_pull.png`, `docs/refs/ref_ksyusha_sheet.webp`.
```
A run cycle sheet: FOUR poses of {KSYUSHA} in a row, side view running to the RIGHT, same scale, same head height
line, wide empty gaps. She is being pulled forward by her own scarf: the end of the scarf is stretched straight to the
right and cut at the same length in every pose. One hand holds the hat, the other arm swings. Pose 1: right foot
lands. Pose 2: body low, legs passing. Pose 3: left foot pushes off. Pose 4: both feet in the air. Eyes wide, amused
and confused. No dog in this image.
```

**15. `s08_spitz_run_cycle.png`** — `[PANEL_CHAR]`, лист 4×1. Эталоны: `s05_scarf_pull.png`, `docs/refs/ref_spitz_sheet.png`.
```
A gallop cycle sheet: FOUR poses of {SPITZ} in a row, side view running to the RIGHT, same scale, same ground line,
wide empty gaps. He holds the fringed end of a pink-red knitted scarf in his teeth; the scarf goes back to the left
and is cut at the same length in every pose. Pose 1: front paws land. Pose 2: body gathered, all paws under him.
Pose 3: hind legs push off. Pose 4: stretched in the air. Determined face.
```

### Ксюша паркует сани — `docs/cutscenes/sleigh_park/`

**16. `k07_ksyusha_wheel_front.png`** — `[PANEL_CHAR]`, альбомная 3:2. Эталон: `k03_dash.png`.
```
Medium close-up FROM THE FRONT over the wooden ship's steering wheel of the sleigh, cut at the chest by the bottom edge
(intended). {KSYUSHA} grips the wheel turned hard to one side, leaning into the turn, a daring grin, eyes shining, hair
and scarf flying to the left. Next to her {SPITZ} is glued to the seat back, fur blown flat, eyes bulging, mouth wide
open. Transparent background, no motion lines.
```

### Звезда на ёлке — `docs/cutscenes/star_tree/`

**17. `t10_square_from_top.png`** — `[PANEL_BG]`, альбомная 3:2. Эталоны: `t01_tree_tall.png`, `t09_square_final.png`.
```
A dizzy view straight DOWN from the very top of the tall New Year tree on the town square at night. In the foreground
snowy fir branches with red and gold ornaments and a yellow rope garland, getting smaller toward the ground. The top
of a red wooden stepladder leads down along the tree. Far below: a round snowy stone border around the tree, wet
cobblestones with warm lamp reflections, roofs of small houses at the edges. EXCEPTION to the block: far below, tiny,
{SPITZ} and {SVETA} look up; no other people.
```

### Все дома — `docs/cutscenes/home_party/`

**18. `h11_ksyusha_warm.png`** — `[PANEL_CHAR]`, альбомная 3:2. Эталоны: `docs/refs/ref_ksyusha_sheet.webp`, `docs/cutscenes/intro/p3_ksyusha_smile.png`.
```
{KSYUSHA}, waist-up, 3/4 view facing left, cut at the waist (intended). She holds a cream mug in both bare hands near
her chest and quietly looks at her friends off-screen: soft tired happy smile, moist eyes, head slightly tilted.
A calm moment, not laughing. Warm light from the left. Transparent background, no steam.
```

### Отправление экспресса — `docs/cutscenes/express_departure/`

**19. `g3_window_m_closeup.png`** — `[PANEL_BG]`, альбомная 3:2. Эталоны: `express_car_window_empty.png`, `public/assets/img/characters/m_shadow.png` (силуэт).
```
Close-up of ONE train car window at night, seen straight from outside: dark red wooden car wall with brass trim, snow
on the window sill, a garland with a red bow below, warm yellow light inside, light curtains at the sides. EXCEPTION
to the block: behind the glass stands a flat dark silhouette of a slim man in a top hat and a coat with a raised
collar, seen from the side, two fingers touching the brim of the hat in a farewell greeting. The silhouette is one
solid dark color: no face, no eyes, no details. Mysterious, not frightening.
```

---

Готовые PNG Claude проверит, подключит в `tools/cutscenes/render_*.py` и пересоберёт ролик.
