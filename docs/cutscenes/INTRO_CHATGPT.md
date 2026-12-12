# Вступление «Полночье, 23:59» — задание для ChatGPT (все картинки)

> 10.12.2026. Статус: **[PROPOSED]**. Раскадровка — `INTRO.md`. Правила, блоки промптов и самопроверка — часть A
> файла `PILOT_PROMPTS.md`; здесь они не повторяются.

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`** (не `master`: там этих файлов нет). Только читать, ничего не менять.

**Прочитай целиком, по порядку:**
1. этот файл;
2. `docs/cutscenes/PILOT_PROMPTS.md` — **часть A** (правила, блоки `[PANEL_BG]`/`[PANEL_CHAR]`, `{KSYUSHA}`, `{SPITZ}`,
   самопроверка, формат отчёта) и **часть B** (картинки 1–10);
3. `docs/cutscenes/INTRO.md` — раскадровка: что происходит в каждом кадре и зачем;
4. для понимания мира: `docs/STORY_BIBLE.md` §1–4.

**Не читай** `docs/archive/` (устарело) и не бери из других документов задания на картинки: задание — только здесь и
в `PILOT_PROMPTS.md`.

**Как работать.** Строго по части A `PILOT_PROMPTS.md`: одна картинка за ответ → самопроверка → отчёт → ждёшь «ок».
Порядок: сначала картинки 1–10 из `PILOT_PROMPTS.md`, затем 11–27 отсюда. Каждый эталон из колонки «Эталоны»
**открой из репозитория и используй как образ**, а не только упоминай. К каждой картинке, кроме перечисленных,
используй эталоны манеры: `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и
`docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.

**Куда класть.** Если можешь записывать в репозиторий — в `docs/cutscenes/intro/` под именем из задания. Если нет —
отдай PNG в чате с этим именем, автор сохранит сам.

**Персонажи из игры** (дизайн менять нельзя, ракурс и поза — новые):

| Метка | Эталоны | Описание для промпта |
|---|---|---|
| `{KSYUSHA}` | `docs/refs/ref_ksyusha_sheet.webp` | см. `PILOT_PROMPTS.md` §A.4 |
| `{SPITZ}` | `docs/refs/ref_spitz_sheet.png` | см. `PILOT_PROMPTS.md` §A.4 |
| `{SNAIL}` | `public/assets/img/characters/snail_idle_sheet.png`, `public/assets/img/characters/snail_puff_sheet.png` | `the Wise Snail, a clockmaker snail whose shell is a brass clock dial, a watchmaker's loupe on one eye, a sly half-smile and squint, a small brass hookah made of clock parts` |
| `{SVETA}` | `docs/refs/sveta_assembled.png`, `public/assets/img/characters/sveta_frozen.png` | `a stylish young woman who loves decorating: a tinsel scarf, a garland worn across her shoulder like a bandolier, a bag of Christmas ornaments, a ribbon bow on her wrist` |
| `{NIKA}` | `docs/refs/nika_assembled.png`, `public/assets/img/characters/nika_frozen.png` | `a young woman, the fair hostess: an apron with cocoa mugs over her coat, mittens, a big thermos, eyebrows raised in a worried "little house" shape, a long rolled-up list sticking out of her pocket` |
| `{SPIRIT}` | `public/assets/img/characters/vasilisa_costume_run_sheet.webp` — **только форма костюма** | `a small figure in a children's "evil New Year spirit" costume: a dark hooded robe too long for it, a tail sticking out from under the robe` |

**Важно про `{SPIRIT}`.** Зритель не должен узнать, кто под костюмом. Фигура — **тёмный силуэт** в контровом свете:
не видно морды, полосок, цвета шерсти, глаз. Только форма костюма и хвост.

---

## 11–27. Картинки

Иней на замёрзших, снег, дым, плашки рассказчика и тени театра Claude делает кодом — **не рисуй их**, если не сказано.

### Кадр 1 — городок сверху

**11. `i01_town_top.png`** — `[PANEL_BG]`, **но формат вертикальный 2:3** (камера едет сверху вниз).
Эталоны: `public/assets/img/backgrounds/bg_square_t23.webp`, `public/assets/img/backgrounds/bg_street_home_t23.webp`.
```
High bird's-eye view of the whole small snowy fairy-tale town at night, the camera looking down at an angle:
crooked roofs with snow caps, warm glowing windows, chimneys, garlands across narrow streets, a big decorated tree
on the main square. At the bottom center of the frame stands the tall Clock Tower with a big glowing clock face.
At the top of the frame — the deep blue starry sky over a dark forest. Portrait 2:3. No snowflakes in the air.
```

### Кадр 2 — Улитка в башне

**12. `i02_tower_inside.png`** — `[PANEL_BG]`. Эталоны: `public/assets/img/backgrounds/bg_tower_mechanism_t23.webp`, `public/assets/img/backgrounds/bg_chapel_t23.webp`.
```
Inside the Clock Tower: a huge warm brass clockwork mechanism, big and small gears, a coiled main spring, the back
of the glowing clock face with its hands seen from inside. In the center, a large flat gear at waist height
where a small character can sit. Warm amber light through the clock face, cool blue shadows in the corners.
```

**13. `i02_snail.png`** — `[PANEL_CHAR]` + `{SNAIL}`.
```
{SNAIL}. Sitting, 3/4 view facing right, turning a big brass winding key with both little arms, eyes half-closed
with pleasure, the mouthpiece of the hookah in the corner of the mouth. No smoke (added in code).
```

### Кадр 3 — шпиц на карнизе

**14. `i03_ledge.png`** — `[PANEL_BG]`. Эталон: `docs/cutscenes/intro/i01_town_top.png` (тот же город и башня).
```
A narrow snowy stone ledge of the Clock Tower high above the town, the edge of the big glowing clock face on the
left, roofs and lights of the town far below on the right, deep blue sky. Low camera angle along the ledge, a
dizzying height. The ledge runs across the lower third of the frame.
```

**15. `i03_spitz_chase_a.png`** — `[PANEL_CHAR]` + `{SPITZ}`.
```
{SPITZ}. Side view, spinning in a tight circle chasing his own curled tail, mouth open, tongue out, ears flying,
the golden bell on his cap swinging. Full body.
```

**16. `i03_spitz_chase_b.png`** — `[PANEL_CHAR]` + `{SPITZ}`; приложи `i03_spitz_chase_a.png`.
```
{SPITZ}. Same character and scale as the attached image. Dizzy and wobbling on one hind leg, the other three paws
waving in the air, eyes spinning, cap slipping over one eye, a panicked grin.
```

### Кадр 4 — страница: ярмарка, фабрика, экспресс

**17. `i04_fair.png`** — `[PANEL_BG]`. Эталон: `public/assets/img/backgrounds/bg_fair_entrance_lit_t23.png` (та же ярмарка, новый ракурс).
```
The fair at night in full glory, closer view: a cocoa bar stall with steaming pots and a row of mugs, strings of
colorful light bulbs overhead, a booth with gingerbread and toys, a carousel roof in the background, snow on the
awnings. Warm, festive, lively. No people.
```

**18. `i04_factory.png`** — `[PANEL_BG]`. Эталон: `public/assets/img/backgrounds/bg_factory_hall_t23.webp`.
```
Inside the gingerbread factory: a conveyor belt running diagonally across the frame, full of fresh gingerbread
cookies, a big copper oven glowing orange, pipes, steam valves, sacks of flour. Cozy and busy. No people.
```

**19. `i04_station.png`** — `[PANEL_BG]`. Эталон: `public/assets/img/backgrounds/bg_station_t23.webp`.
```
The snowy railway station at night: the festive New Year Express train arriving at the platform, decorated with
garlands and a wreath on the locomotive, warm light in the carriage windows, big clouds of white steam, the
platform lanterns. Dynamic three-quarter angle from the platform. No people.
```

### Кадр 5 — страшилка

**20. `i05_shadow_play.png`** — `[PANEL_CHAR]` **без** блока CHARACTER RULES. Эталон формы Духа — `{SPIRIT}`.
```
Pure solid black silhouettes only, like cut-paper shadow puppets, on a transparent background: on the right the
evil New Year spirit in a hooded robe, arms raised spookily, a tail under the robe, comically scary, not creepy;
on the left three small children hiding under one blanket, only their eyes and the tip of a nightcap showing.
No colors, no inner details, clean sharp edges.
```

### Кадр 7 — тревога

**21. `i07_fair_dark.png`** — `[PANEL_BG]`; приложи `i04_fair.png`.
```
The same fair, the same composition and camera as the attached image, but the lights are out: the light bulbs
are missing from the strings (empty sockets), the stalls are dark, only cold blue moonlight, the cocoa pots no
longer steam. Quiet and a little sad, not scary.
```

**22. `i07_tower_gap.png`** — `[PANEL_BG]`. Эталон: `docs/cutscenes/intro/i01_town_top.png` (та же башня).
```
Close-up of the outer stone wall at the base of the Clock Tower at night: a narrow dark gap between old stones
near the snowy ground, warm light leaking from inside through the gap, cold blue moonlight on the wall, footprints
in the snow leading to the gap. Room for a small figure in front of the gap.
```

**23. `i07_spirit_sneak.png`** — `[PANEL_CHAR]` + `{SPIRIT}`.
```
{SPIRIT}. Seen from behind, squeezing head-first into a narrow gap, the robe snagged, only the back of the hood,
the dragging hem and the tail visible. A completely dark silhouette with a thin warm rim light on the edges:
no face, no stripes, no fur color.
```

**24. `i07_paw_gear.png`** — `[PANEL_CHAR]` без блока CHARACTER RULES. Эталон: `docs/cutscenes/intro/i02_tower_inside.png`.
```
Extreme close-up: a small dark paw in a dark robe sleeve pulling a shiny brass gear out of a clockwork mechanism,
the gear tilted toward the viewer and catching warm light. Only the paw, the sleeve and the gear; transparent
background. The paw is a dark silhouette: no stripes, no fur color.
```

### Кадр 9 — замерший город

**25. `i09_square_tree.png`** — `[PANEL_BG]`. Эталон: `public/assets/img/backgrounds/bg_square_tree_t23.webp`.
```
The big New Year tree on the town square at night, seen from below at a dramatic angle: fully decorated, but the
very top is empty (no star). A tall wooden stepladder leans against it. Snowy square, lanterns. No people.
No snowflakes in the air.
```

**26. `i09_sveta_frozen.png`** — `[PANEL_CHAR]` + `{SVETA}`.
```
{SVETA}. Full body, 3/4 view facing left, standing frozen mid-motion: holding an unrolled garland in both hands,
looking up at the empty treetop in dismay, one foot half-raised as if she stopped on the move. Do not draw frost
(added in code).
```

**27. `i09_nika_frozen.png`** — `[PANEL_CHAR]` + `{NIKA}`.
```
{NIKA}. Waist-up, 3/4 view facing right, frozen mid-motion: pouring cocoa from the big thermos past the mug,
the cocoa stream itself frozen in the air, worried "little house" eyebrows, looking into the darkness. Do not draw
frost (added in code).
```

---

## Итог для автора

17 картинок здесь + 10 из пилота = 27. Порядок важен: 21 опирается на 17, 14 и 22 — на 11, 16 — на 15.

---

## Доработка 1 — шпиц на карнизе (картинки 28–32)

> 10.12.2026, после сборки ролика. Одна поза `i03_spitz_chase_a.png`, отзеркаленная туда-обратно, не даёт
> естественного бега по кругу. Нужны кадры разворота: шпиц бегает за хвостом по маленькому кругу на карнизе,
> камера видит его то боком, то со спины, то спереди. Плюс кадр заноса перед «головокружением».

**Общее для 28–32** (кроме правил части A `PILOT_PROMPTS.md`):
- `[PANEL_CHAR]` + `{SPITZ}`; к каждой картинке приложи `docs/refs/ref_spitz_sheet.png`,
  `docs/cutscenes/intro/i03_spitz_chase_a.png` и **уже готовые картинки этой серии** — один и тот же пёс.
- **Один масштаб и одна линия земли**: квадрат 1024×1024, прозрачный фон, пёс по центру по горизонтали, лапы,
  которые стоят на земле, касаются одной линии **на 90 % высоты** (≈ y 920). Высота пса от лап до макушки с
  шапкой — **≈ 60 % кадра**, во всех пяти одинаково. Ничего не обрезано краем.
- **Свет слева сверху** (тёплое сияние циферблата), как в `i03_spitz_chase_a.png`. Не отражай картинку зеркально:
  кадр «влево» рисуется заново, свет и бубенчик шапки остаются как у живого пса.
- Не рисуй снег, пыль, тень на земле, линии движения — всё это делает Claude кодом.

**28. `i03_spitz_spin_1.png`** — бок, бежит вправо.
```
{SPITZ}. Side view, running to the RIGHT in a fast playful gallop, head turned back over his shoulder, eyes locked
on his own curled tail, mouth open, tongue out, ears flying back, the golden bell on his cap swinging. Front paws
reaching forward, hind paws pushing off. Full body.
```

**29. `i03_spitz_spin_2.png`** — бежит от нас.
```
{SPITZ}. Same dog, same scale. Seen from BEHIND at 3/4, running AWAY from the viewer and curving to the left: we see
his fluffy back and the big curled tail closest to us, his head turned to the left looking back at the tail, one
eye and the open mouth visible over his shoulder, the cap and bell on top. Full body.
```

**30. `i03_spitz_spin_3.png`** — бок, бежит влево.
```
{SPITZ}. Same dog, same scale. Side view, running to the LEFT in the same playful gallop, head turned back over his
shoulder at his tail, tongue out. Redraw the pose (not a mirror image): light still comes from the upper left.
Full body.
```

**31. `i03_spitz_spin_4.png`** — бежит к нам.
```
{SPITZ}. Same dog, same scale. Seen from the FRONT at 3/4, running TOWARD the viewer and curving to the right, the
fluffy chest and happy face closest to us, head turned to the right looking at the tail that sticks up behind him,
tongue out, ears flapping. Full body.
```

**32. `i03_spitz_skid.png`** — занос.
```
{SPITZ}. Same dog, same scale, side view facing right. Skidding to a sudden stop: front paws braced stiffly forward,
hind legs sliding, body leaning back, fur and ears thrown forward by momentum, eyes wide starting to spin, the cap
sliding down over one eye. Full body.
```

**Как проверить серию.** Положи 28–31 рядом: пёс одного размера, лапы на одной линии, по кругу 1 → 2 → 3 → 4
читается как пёс, который бежит по кругу. Если какой-то кадр крупнее или выше — перерисуй его.

**Автору.** Картинки — в `docs/cutscenes/intro/` под этими именами. Рендерер сам возьмёт их, когда все четыре
кадра разворота на месте (без них работает временный бег на одной позе), затем пересобрать ролик:
`python3 tools/cutscenes/render_intro.py`.
