# Ролик «План Тика и Така» — задание для ChatGPT (все картинки)

> 10.12.2026. Статус: **[APPROVED]** сюжет (автор: «Делаем план Тика и Така»), картинки — в работе.
> Раскадровка — `CUTSCENES.md` §6. Правила, блоки промптов и самопроверка — часть A файла `PILOT_PROMPTS.md`;
> здесь они не повторяются. Файл ролика — `public/assets/video/cage_trap.mp4`.

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`** (не `master`: там этих файлов нет). Только читать, ничего не менять.

**Прочитай целиком, по порядку:**
1. этот файл;
2. `docs/cutscenes/PILOT_PROMPTS.md` — **только часть A** (правила, блоки `[PANEL_BG]`/`[PANEL_CHAR]`, `{KSYUSHA}`,
   `{SPITZ}`, самопроверка, формат отчёта). Картинки части B уже нарисованы, их не повторяй;
3. `docs/cutscenes/CUTSCENES.md` — §0 (общие правила) и §6 (раскадровка этого ролика: что происходит в каждом кадре).

**Не читай** `docs/archive/` (устарело) и не бери задания на картинки из других документов.

**Как работать.** Строго по части A `PILOT_PROMPTS.md`: одна картинка за ответ → самопроверка → отчёт → ждёшь «ок».
Порядок — по номерам, 1 → 10. Каждый эталон из строки «Эталоны» **открой из репозитория и используй как образ**, а не
только упоминай. Ко всем картинкам дополнительно — эталоны манеры: `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и
`docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.

**Куда класть.** Если можешь записывать в репозиторий — в `docs/cutscenes/cage_trap/` под именем из задания. Если
нет — отдай PNG в чате с этим именем, автор сохранит сам.

**Сюжет одной фразой (чтобы понимать, что рисуешь).** Тик и Так — шестерёнки-близнецы из часового механизма. Когда-то
кошка Василиса выбиралась из «их» клетки, и близнецы смастерили «антикошачью» шестерёнку-стопор. Увидев Ксюшу в шапке
с кошачьими ушками, они решают, что вернулась Василиса, и ловят её по своему плану. План по-детски гордый и глупый —
это комедия, а не злодейство: никто не злой, никто не страдает.

**Персонажи из игры** (дизайн менять нельзя, ракурс и поза — новые):

| Метка | Эталоны | Описание для промпта |
|---|---|---|
| `{KSYUSHA}` | `docs/refs/ref_ksyusha_sheet.webp`, `public/assets/img/characters/ksyusha_full_loupe.png` (лупа), `public/assets/img/characters/ksyusha_caged_sheet.webp` (в клетке) | см. `PILOT_PROMPTS.md` §A.4 |
| `{SPITZ}` | `docs/refs/ref_spitz_sheet.png`, `docs/refs/cage_boxes_t24_scale.webp` (в шапке с бубенцом) | см. `PILOT_PROMPTS.md` §A.4; **в этом ролике на шпице красный колпачок с золотым бубенцом**, как на втором эталоне |
| `{TIK}` | `public/assets/img/characters/tik.png`, `public/assets/img/characters/tik_shelf_sheet.webp`, `public/assets/img/characters/tik_panic_sheet.png` | `Tik, a living brass-copper cogwheel with twelve square teeth, a darker bronze rim ring with round rivets, and a round warm-yellow face in the center: big brown eyes, thick dark eyebrows, a small round nose, rosy cheeks, a cheeky wide smile. All teeth intact. Thin jointed brass stick legs with small round brass shoes, and thin brass stick arms with little four-fingered brass gloves (the arms are often hidden behind the gear and appear when he gestures)` |
| `{TAK}` | `public/assets/img/characters/tak.png`, `public/assets/img/characters/tak_shelf_sheet.webp`, `public/assets/img/characters/tak_panic_sheet.png` | `Tak, the twin of Tik: the same brass-copper cogwheel with twelve teeth, rivets and a round warm-yellow face, but with ONE CHIPPED TOOTH at the upper right (a bite-like notch), half-closed sly eyes looking sideways, a smug smirk. The same thin brass stick legs with round shoes and stick arms with little gloves as Tik` |
| `{PENDULUM}` | `public/assets/img/characters/pendulum.png`, `public/assets/img/characters/pendulum_swing_talk_sheet.webp` | `the Pendulum, a long brass clock pendulum: a thin rod with a round finial on top and a round brass bob at the bottom; the bob has a face — heavy-lidded self-important eyes, a big curled brown moustache, a pompous expression` |

**Отличать Тика от Така — главное.** У Така **выщерблен один зуб справа вверху** и прищур; у Тика все зубы целые и глаза
круглые. В каждой картинке, где они оба, это должно читаться с первого взгляда. В самопроверке отдельной строкой:
«у Така выщерблен зуб — да/нет; у Тика все зубы целые — да/нет».

**Предметы из игры:**
- **клетка** — `public/assets/img/props/prop_tower_cage_closed.webp`, `prop_tower_cage_back.png`, `prop_tower_cage_front.png`,
  `prop_golden_cage_open.png`: круглая латунная клетка с куполом, шишечкой-навершием и кольцом сверху, вертикальные
  прутья, низкий круглый поддон с заклёпками, дверца справа с щеколдой;
- **шестерёнка-стопор** — `public/assets/img/props/prop_cage_stopper.png`: маленькая латунная шестерёнка на конусном
  штифте. В этом ролике она **новенькая, блестит**;
- **фон** — `public/assets/img/backgrounds/bg_tower_mechanism_t23.webp` и `docs/refs/tower_mechanism_t23_scale.webp`
  (там же видно, где висит клетка и какого она размера рядом с Ксюшей и шпицем).

---

## Картинки 1–10

Пыль, удар, звуковые слова («ЩЁЛК!», «БДЫЩ!»), пузыри с картинками, качание Маятника и движение клетки Claude делает
кодом — **не рисуй их**, если не сказано. Букв и цифр нигде нет.

### 1. `c01_tower_bg.png` — `[PANEL_BG]`

Эталоны: `public/assets/img/backgrounds/bg_tower_mechanism_t23.webp`, `docs/refs/tower_mechanism_t23_scale.webp`.
**Тот же зал и тот же ракурс, что в игре** (последний кадр ролика стыкуется с игрой), но **без клетки, без персонажей
и без совы на полке** — клетку и всех героев Claude ставит слоями.
```
The same room as the reference: the upper floor inside the Clock Tower. Purple stone walls with brick arches and
wooden beams, Christmas garlands with red berries along the arches, warm brass wall lamps. On the left — an arched
doorway with stone stairs going down and a candle niche, a blue night window with a snowy town. In the center-left —
an empty brass ceiling hook on a short chain hanging from the beam (nothing hangs on it). In the center-right — the
huge glowing round clock face from the back with spokes, brass pipes and gears around it, a brass cabinet with
small doors below. On the right — an empty wooden shelf on brackets and a tall wooden cupboard. Wide wooden floor
in the foreground. Same composition and camera as the reference, only without the cage, the owl and the characters.
```

### 2. `c02_twins_peek.png` — `[PANEL_CHAR]` + `{TIK}` + `{TAK}`

Эталоны: `tik.png`, `tak.png`, `tik_shelf_sheet.png`, `tak_shelf_sheet.png`.
```
{TIK} and {TAK} peeking out from behind the edge of a big brass gear (only the left edge of that big gear is drawn,
on the right side of the image). Tik on top, Tak below, both leaning out halfway, looking down-left with wide
curious "spy" eyes, glancing at each other from the corners of their eyes. Conspiratorial, comic, "shh!" mood.
```

### 3. `c03_plan_board.png` — `[PANEL_BG]`

Эталоны: фон из картинки 1 (`c01_tower_bg.png`), `prop_cage_stopper.png`.
```
Close-up of a huge flat brass gear lying like a table or standing like a school blackboard, filling the frame. Its
flat face is covered with a dull dark-green patina, like a chalkboard, with smudges of old erased chalk. A stub of
white chalk and a little pile of chalk dust lie at the bottom edge. Warm lamp light from the upper left, the gear's
teeth and rivets around the edge. The board is EMPTY: no drawings, no letters, no numbers. Light sepia warm tone.
```

### 4. `c04_plan_chalk.png` — `[PANEL_CHAR]` (прозрачный фон), **формат 3:2 горизонтальный, 1536×1024**

Эталоны: клетка (`prop_tower_cage_closed.png`), `{KSYUSHA}` (`ref_ksyusha_sheet.webp`), `{PENDULUM}`, стопор
(`prop_cage_stopper.png`), `{TIK}`, `{TAK}`.
**Это одна картинка с пятью отдельными рисунками мелом**, Claude разрежет её на части и покажет по одному. Рисунки
**не касаются друг друга**, между ними — пустой прозрачный промежуток не меньше 60 px. Расположение: верхний ряд —
1, 2, 3 слева направо; нижний ряд — 4, 5.
```
Five separate white chalk drawings on a fully transparent background, in a naive child-like style, like a kid's
"heist plan" scribbled on a blackboard: thick uneven chalk lines, slightly wobbly, with chalk texture and crumbs,
white with a faint warm-yellow tint. No background, no board, no letters, no numbers, no words.
1 (top left): a round birdcage with a dome hanging on a hook, a big curvy arrow pointing down beside it.
2 (top center): a girl drawn as a simple chalk figure but clearly recognizable as {KSYUSHA}: long wavy hair, a beanie
   with two cat ears, a scarf — walking toward a small open cage, a dotted arrow showing her path into the cage.
   The joke: she is drawn exactly like a "cat" in the twins' plan — add simple whiskers on her cheeks.
3 (top right): the Pendulum as a simple chalk doodle: a rod with a round bob with a moustache, two curved motion
   lines on both sides showing it swinging.
4 (bottom left): a small cogwheel on a pin snapping onto a door latch, with a big star and sparkle lines around the
   cogwheel (the "NEW!" star — empty inside, no letters).
5 (bottom right): two little cogwheels with smiley faces dancing, one of them with a chipped tooth, small jump lines
   and musical notes around them.
```

### 5. `c05_twins_stopper.png` — `[PANEL_CHAR]` + `{TIK}` + `{TAK}`

Эталоны: `tik.png`, `tak.png`, `prop_cage_stopper.png`.
```
{TIK} and {TAK} side by side, shown fully, 3/4 view facing each other, shaking hands with their little brass gloves, both
grinning proudly. {TAK} holds the small brand-new brass stopper cogwheel on its pin in his other hand, lifted
up and tilted to the light: it shines with a tiny glint, Tak is about to blow a speck of dust off it, cheeks puffed.
```

### 6. `c06_ksyusha_look_up.png` — `[PANEL_CHAR]` + `{KSYUSHA}`

Эталоны: `ref_ksyusha_sheet.webp`, `ksyusha_full_loupe.png`.
```
{KSYUSHA}, full body, standing, 3/4 view facing left, head tilted up — she looks up at something above her with
mild curiosity and a little suspicion, one eyebrow raised. One hand adjusts her cat-ear beanie at the side, the
other hand holds a watchmaker's brass loupe lowered by her hip. Calm, slightly amused face.
```

### 7. `c07_ksyusha_latch.png` — `[PANEL_CHAR]` + `{KSYUSHA}`

Эталоны: `ref_ksyusha_sheet.webp`, `ksyusha_full_loupe.png`, `ksyusha_unlatch_sheet.png`.
```
{KSYUSHA}, full body, side view facing right, bent forward a little at the waist, examining something at chest height
in front of her through a watchmaker's brass loupe held to one eye, the other hand reaching forward as if touching a
small latch. Focused, curious face, tongue slightly out from concentration. Nothing in front of her is drawn: no cage,
no bars, no latch (the cage is a separate layer).
```

### 8. `c08_latch_closeup.png` — `[PANEL_BG]` + `{TIK}` + `{TAK}`

Эталоны: `prop_tower_cage_front.png`, `prop_golden_cage_open.png`, `prop_cage_stopper.png`, `tik.png`, `tak.png`.
```
Extreme close-up of the door latch of the round brass birdcage from the outside: thick vertical brass bars, the
closed door with a heavy brass latch and bolt in the center. The small brand-new stopper cogwheel is jammed on the
latch on its pin, shining. {TIK} and {TAK} — each about a third of the frame tall — hang on the stopper by their
little brass hands, one on each side, kicking their stick legs like dancing, mischievous triumphant grins. Behind the bars, dark
and out of focus, the inside of the cage. Warm lamp light from the upper left. Same scale as the reference cage:
the twins are big compared to the latch because it is a close-up.
```

### 9. `c09_ksyusha_hands_on_hips.png` — `[PANEL_CHAR]` + `{KSYUSHA}`

Эталоны: `ref_ksyusha_sheet.webp`, `ksyusha_caged_sheet.png`, `ksyusha_cage_react.png`.
```
{KSYUSHA}, full body, front view, standing, both hands on her hips, the loupe hanging from her wrist on a cord. She
looks slightly down and to the right with a disapproving, deadpan, "seriously?" look: one eyebrow up, lips pressed,
head tilted. Funny, not angry. Nothing around her is drawn: no cage, no bars (the cage is a separate layer).
```

### 10. `c10_spitz_burst.png` — `[PANEL_CHAR]` + `{SPITZ}`

Эталоны: `ref_spitz_sheet.png`, `docs/refs/cage_boxes_t24_scale.webp`, `public/assets/img/characters/spitz_bark_sheet.png`.
```
{SPITZ} wearing a small red knitted cap with a golden jingle bell, side view facing right, braking hard at full
speed: front paws planted forward, back legs still running, body leaning back. All fur standing on end like a
puffed-up ball, tail bristling, ears up, eyes wide, mouth open in an alarmed "grrr" with tiny teeth showing. The cap
slipped to one side, the bell flying up. No dust, no snow, no motion lines (added in code).
```

---

## Как Claude соберёт ролик из этих картинок (для автора)

| Кадр §6 | Картинки |
|---|---|
| 1 Близнецы выглядывают | 1 (фон) + 2 + клетка `prop_tower_cage_closed` на крюке; шапка Ксюши — верх картинки 6 |
| 2 План мелом | 3 + рисунки из 4 по одному, «НОВАЯ!» в звезду — кодом; Маятник — `pendulum.png` с качанием |
| 3 Рукопожатие, пылинка | 5 |
| 4 Клетка опускается | 1 + клетка (`prop_golden_cage_open`) + 6 |
| 5 Ксюша у щеколды | 1 + `prop_tower_cage_back` / 7 / `prop_tower_cage_front` (прутья поверх) + Маятник |
| 6 Стопор, «ЩЁЛК!» | 5 крупно (стопор в руке Така идёт к щеколде), «ЩЁЛК!» — кодом |
| 7 Падение, «БДЫЩ!» | 1 + клетка `prop_tower_cage_closed` + Ксюша из `ksyusha_caged_sheet` |
| 8 Близнецы пляшут | 8 |
| 9 Ксюша руки в боки | 1 + клетка (задник/прутья) + 9 + близнецы из `tik.png`/`tak.png` |
| 10 Шпиц влетает | 1 + клетка + 10; стоп-кадр = мизансцена P-CAGE |
