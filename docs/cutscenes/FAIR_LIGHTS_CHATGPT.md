# Ролик «Свет на ярмарке» — задание для ChatGPT (все картинки)

> 10.12.2026. Статус: **[APPROVED]** сюжет (автор: «пиши задание на ролик „Свет на ярмарке“»), картинки — в работе.
> Раскадровка — `CUTSCENES.md` §2. Правила, блоки промптов и самопроверка — часть A файла `PILOT_PROMPTS.md`;
> здесь они не повторяются. Файл ролика — `public/assets/video/fair_lights.mp4` (≈20 с).

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`** (не `master`: там этих файлов нет). Только читать, ничего не менять.

**Прочитай целиком, по порядку:**
1. этот файл;
2. `docs/cutscenes/PILOT_PROMPTS.md` — **только часть A** (правила, блоки `[PANEL_BG]`/`[PANEL_CHAR]`, `{KSYUSHA}`,
   `{SPITZ}`, самопроверка, формат отчёта). Картинки части B уже нарисованы, их не повторяй;
3. `docs/cutscenes/CUTSCENES.md` — §0 (общие правила) и §2 (раскадровка этого ролика).

**Не читай** `docs/archive/` (устарело) и не бери задания на картинки из других документов.

**Как работать.** Строго по части A `PILOT_PROMPTS.md`: одна картинка за ответ → самопроверка → отчёт → ждёшь «ок».
Порядок — по номерам, 1 → 10. Каждый эталон из строки «Эталоны» **открой из репозитория и используй как образ**, а не
только упоминай. Ко всем картинкам дополнительно — эталоны манеры: `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и
`docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.

**Куда класть.** Если можешь записывать в репозиторий — в `docs/cutscenes/fair_lights/` под именем из задания. Если
нет — отдай PNG в чате с этим именем, автор сохранит сам.

**Сюжет одной фразой.** На зимней ярмарке погас свет, и всё замерло. Ксюша нашла три лампочки — красную, золотую и
синюю, — вкрутила их в старый генератор на заднем дворе и дёргает рубильник. Свет бежит по проводу, ярмарка
загорается волной, и подруга Ксюши Ника, хозяйка ярмарки, оттаивает. Это первая большая победа в игре: ролик —
тёплая награда, радость и уют.

**Главное правило ролика: свечение рисует код.** Лампочки, гирлянды и окна на картинках 1–7 — **выключенные**
(кроме картинки 7, где свет включён). Искры, сияние, свет по проводу, иней на Нике и его таяние, брызги какао и пузырь
с сердечком Claude делает кодом — **не рисуй их**, если не сказано.

**Персонажи и предметы из игры** (дизайн менять нельзя, ракурс и поза — новые):

| Метка | Эталоны | Описание для промпта |
|---|---|---|
| `{KSYUSHA}` | `docs/refs/ref_ksyusha_sheet.webp`, `docs/refs/ksyusha_back_assembled.png`, `docs/refs/ksyusha_side_assembled.png` | см. `PILOT_PROMPTS.md` §A.4 (варежек у Ксюши нет — голые руки) |
| `{SPITZ}` | `docs/refs/ref_spitz_sheet.png`, `docs/refs/spitz_assembled.png` | см. `PILOT_PROMPTS.md` §A.4 |
| `{NIKA}` | `docs/refs/nika_assembled.png`, `public/assets/img/characters/nika_frozen.png` | `Nika, a young woman, the fair hostess: long wavy brown hair, a cream knitted beanie with a pompom, a red knitted scarf, a dark green winter coat with cream fur trim, a beige apron with cocoa-mug patterns and big pockets over the coat, dark leggings and brown fur-trimmed boots, a red thermos of cocoa, eyebrows raised in a worried "little house" shape, a long rolled-up checklist sticking out of her apron pocket` |
| генератор | `public/assets/img/props/anim_generator.png` | `a squat old generator shaped like a chest: dark red wooden body bound with brass and riveted iron, a rounded brass top with a dome and vent slits, three round brass bulb sockets in a row on the front, an iron grille below, iron feet` |
| рубильник | `public/assets/img/props/prop_lever_down.png`, `public/assets/img/props/prop_lever_up.png` | `a brass knife-switch lever on a small round iron mount, a thin brass handle with a red ball knob` |
| лампочки | `public/assets/img/props/prop_bulb_red.png`, `prop_bulb_gold.png`, `prop_bulb_blue.png` | `classic pear-shaped glass light bulbs with a visible filament and a brass screw base — one red glass, one golden-amber glass, one icy-blue glass` |

**Место — то же, что в игре:** задний двор `public/assets/img/backgrounds/bg_fair_backyard_t23.png` (сарай слева,
шатёр с сундуком, сцена с призраком), вход ярмарки `public/assets/img/backgrounds/bg_fair_entrance_t23.png` (темно) и
`bg_fair_entrance_lit_t23.png` (свет), расстановка — `docs/refs/fair_backyard_t23_scale.webp`,
`docs/refs/fair_entrance_t23_states.webp`.

---

## Картинки 1–10

Звуковые слова («ЩЁЛК!», «ДЗЫНЬ!»), искры, сияние и пузыри Claude делает кодом — **не рисуй их**. Букв нет (вывеску
ярмарки рисуй, как на эталоне, но без читаемого текста — Claude подставит буквы из игры).

### Кадр 1 — рубильник

**1. `f01_lever_wall.png`** — `[PANEL_BG]`. Эталоны: `bg_fair_backyard_t23.png` (сарай), `prop_lever_down.png`.
```
Extreme close-up of the weathered wooden plank wall inside the old fair shed at night, with frost on the wood
grain: in the center, a small round riveted iron mounting plate for a switch (the plate only — no lever handle), a
thick black cable with cloth insulation coming out of the plate and running down out of frame, an old brass
junction box beside it. Dim cold blue moonlight from the side, deep shadows. No light bulbs lit, no sparks.
```

**2. `f02_lever_hand.png`** — `[PANEL_CHAR]` + `{KSYUSHA}`. Эталоны: `prop_lever_up.png`, `ref_ksyusha_sheet.webp`.
```
Extreme close-up: {KSYUSHA}'s bare right hand (no mitten, the cuff of a dark brown puffer jacket sleeve and the
fringed end of her pink-red scarf visible) firmly gripping the brass lever handle with the red ball knob, the
handle drawn in full from its pivot ring to the knob. Only the hand, the sleeve cuff and the lever handle with its
pivot ring — the wall plate is a separate image. Determined grip, knuckles tense.
```
Claude повернёт ручку вместе с кистью вокруг кольца-оси; кольцо — внизу картинки, ровно по центру.

### Кадр 2 — генератор

**3. `f03_generator.png`** — `[PANEL_BG]`. Эталоны: `anim_generator.png`, `bg_fair_backyard_t23.png`.
```
Close-up, straight front view of the squat old generator standing on the snowy wooden floor of the dark shed, filling
most of the frame. The three round brass bulb sockets on its front are EMPTY (dark holes with threaded brass rims).
Cables run from its side into the darkness. Cold blue moonlight, deep shadows, frost on the brass.
```

**4. `f04_bulbs.png`** — `[PANEL_CHAR]` (прозрачный фон). Эталоны: `prop_bulb_red.png`, `prop_bulb_gold.png`, `prop_bulb_blue.png`.
```
Three separate large light bulbs on a fully transparent background, standing upright in a row with clear gaps
between them, the same size, as if screwed into sockets (the brass screw base at the bottom, cut straight): left —
red glass, center — golden-amber glass, right — icy-blue glass, each with a visible coiled filament. The bulbs are
OFF: no glow, only glossy reflections on the glass.
```

### Кадр 3 — свет по проводу

**5. `f05_backyard_wire.png`** — `[PANEL_BG]`, **формат 3:1 сверхширокий, 2304×768** (камера едет слева направо за
огоньком). Эталоны: `bg_fair_backyard_t23.png`, `bg_fair_entrance_t23.png`, `docs/cutscenes/intro/i04_fair.png`.
```
A very wide panoramic view of the snowy backyard of the winter fair at night, camera at knee height, low over the
snow: on the far left — the open old wooden shed with the generator inside; from it one thick black cable runs across
the snow toward the right, dipping into the snow and rising on little wooden posts, passing a single unlit light bulb
in a tin shade hanging on the shed corner, past the red-and-white striped tent and the little stage, and disappears
through a gap in the wooden fence on the far right where the dark fair stalls and garlands are visible. All lights
are OFF: dark windows, unlit garlands. Deep blue starry sky, moon. No people.
```
Провод должен быть **одной непрерывной линией** от сарая до забора — Claude пустит по нему огонёк.

### Кадр 4 — ярмарка загорается

**6. `f06_entrance_dark.png`** — `[PANEL_BG]`, **формат 8:3, 2880×1080** (как фон игры). Эталоны:
`bg_fair_entrance_t23.png` — **тот же вход, та же композиция и тот же ракурс**.
```
The same winter fair entrance as the reference, the same composition left to right: the cocoa bar stall with a cup
sign, the shooting gallery with round targets, the tent with a big sign and a hook, the carousel with horses, the
stone gate on the right, strings of garlands on poles above. All lights are OFF and the fair is frozen and dark: unlit
garland bulbs, dark lanterns, the carousel dark, cold blue moonlight only. No people.
```

**7. `f07_entrance_lit.png`** — `[PANEL_BG]`, 2880×1080. **Сделай её правкой картинки 6**, а не заново: всё на тех
же местах до пикселя, меняется только свет. Эталон света — `bg_fair_entrance_lit_t23.png`.
```
Edit the previous image: keep everything exactly in place, only switch the lights ON — all garland bulbs glow warm
yellow, lanterns glow, the cocoa bar and the carousel are lit from inside, a warm golden light falls on the snow and
the cobblestones; the sky stays deep blue.
```
Claude включит гирлянды волной, смешивая 6 и 7 по маске, поэтому любой сдвиг между ними испортит кадр.

### Кадр 5 — Ника оттаивает

**8. `f08_nika_catch.png`** — `[PANEL_CHAR]` + `{NIKA}`. Эталоны: `nika_assembled.png`, `nika_frozen.png`.
```
Close-up of {NIKA} from the waist up, 3/4 view facing right, in the middle of pouring cocoa: the red thermos tilted
in one hand, a big mug in the other hand wobbling, a splash of brown cocoa jumping over the mug's rim, her free
fingers lunging to steady the mug. Startled face, eyes wide and blinking, eyebrows in the worried "little house"
shape. No frost (added in code).
```

**9. `f09_nika_smile.png`** — `[PANEL_CHAR]` + `{NIKA}`. Эталоны: `nika_assembled.png`, картинка 8.
```
The same close-up of {NIKA}, same angle and framing as the previous image, now holding the mug safely with both
hands against her chest, the thermos tucked under her arm, a warm relieved smile, eyes shining, cheeks rosy, looking
right toward a friend.
```

### Кадр 6 — Ника, Ксюша и шпиц

**10. `f10_ksyusha_spitz_back.png`** — `[PANEL_CHAR]` + `{KSYUSHA}` + `{SPITZ}`. Эталоны: `ksyusha_back_assembled.png`, `ref_spitz_sheet.png`.
```
{KSYUSHA}, full body, seen from behind in 3/4 (we see her back, the cat-ear beanie and long copper hair, her face in
a slight profile), walking left toward someone and waving high with one hand. {SPITZ} beside her feet, also seen
from behind in 3/4, wagging his curled tail, ears up, bell swinging.
```

---

## Как Claude соберёт ролик (для автора)

| Кадр §2 | Картинки |
|---|---|
| 1 Рубильник, «ЩЁЛК!» | 1 + 2 (поворот ручки с кистью), искра — кодом |
| 2 Генератор, лампочки по очереди | 3 + 4, вспышка и гул (тряска) — кодом |
| 3 Свет по проводу | 5, огонёк по проводу и лампа на сарае — кодом |
| 4 Ярмарка загорается | 6 → 7 волной слева направо |
| 5 Ника оттаивает | 7 размыто + 8, иней тает кодом → 9 |
| 6 Стоп-кадр | 7 + 9 слева + 10 справа, пузырь с сердечком — кодом |

Изменение раскадровки: «рука в варежке» → голая рука (у Ксюши нет варежек); в кадре 6 Ника — из картинки 9, а не
повтор кадра 5.
