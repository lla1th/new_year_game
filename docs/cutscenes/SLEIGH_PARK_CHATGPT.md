# Ролик «Ксюша паркует сани» — задание для ChatGPT (все картинки)

> 10.12.2026. Статус: **[APPROVED]** сюжет (автор: «пиши задание на ролик „Ксюша паркует сани“»), картинки — в работе.
> Раскадровка — `CUTSCENES.md` §3. Правила, блоки промптов и самопроверка — часть A файла `PILOT_PROMPTS.md`;
> здесь они не повторяются. Файл ролика — `public/assets/video/sleigh_park.mp4` (≈15 с).

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`** (не `master`: там этих файлов нет). Только читать, ничего не менять.

**Прочитай целиком, по порядку:**
1. этот файл;
2. `docs/cutscenes/PILOT_PROMPTS.md` — **только часть A** (правила, блоки `[PANEL_BG]`/`[PANEL_CHAR]`, `{KSYUSHA}`,
   `{SPITZ}`, самопроверка, формат отчёта). Картинки части B уже нарисованы, их не повторяй;
3. `docs/cutscenes/CUTSCENES.md` — §0 (общие правила) и §3 (раскадровка этого ролика).

**Не читай** `docs/archive/` (устарело) и не бери задания на картинки из других документов.

**Как работать.** Строго по части A `PILOT_PROMPTS.md`: одна картинка за ответ → самопроверка → отчёт → ждёшь «ок».
Порядок — по номерам, 1 → 6. Каждый эталон из строки «Эталоны» **открой из репозитория и используй как образ**, а не
только упоминай. Ко всем картинкам дополнительно — эталоны манеры: `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и
`docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.

**Куда класть.** Если можешь записывать в репозиторий — в `docs/cutscenes/sleigh_park/` под именем из задания. Если
нет — отдай PNG в чате с этим именем, автор сохранит сам.

**Сюжет одной фразой.** Сани Ники стоят поперёк переулка и перегораживают дорогу к пряничной фабрике. Ксюша получила
от Ники ключ и решает просто отогнать их к стене. Но сани срываются с места куда резвее, чем она ждала: лихая дуга
по переулку — и Ксюша в последний миг лихо паркуется в сантиметре от стены. Шпиц-«штурман» в шоке, Ксюша довольна.
Короткий смешной гэг-передышка.

**Сани едут сами — без оленей и лошадей.** Их заводят ключом с бубенчиком, правят **штурвалом** спереди, вожжей нет.

**Общие картинки с роликом «Первый выезд Пряни».** Фон переулка — `docs/cutscenes/pryanya_ride/r01_alley.png`, пустые
сани сбоку — `docs/cutscenes/pryanya_ride/r02_sleigh_side.png`. Если они уже нарисованы, **используй их как эталон**
саней и переулка, чтобы в обоих роликах всё совпадало. Если ещё нет — бери эталоны из таблицы.

**Персонажи и предметы из игры** (дизайн менять нельзя, ракурс и поза — новые):

| Метка | Эталоны | Описание для промпта |
|---|---|---|
| `{KSYUSHA}` | `docs/refs/ref_ksyusha_sheet.webp`, `public/assets/img/characters/ksyusha_sleigh_drive.png` (сидит за штурвалом) | см. `PILOT_PROMPTS.md` §A.4 |
| `{SPITZ}` | `docs/refs/ref_spitz_sheet.png`, `docs/refs/spitz_assembled.png`, `public/assets/img/characters/spitz_head_panic.png` | см. `PILOT_PROMPTS.md` §A.4 |
| сани Ники | `public/assets/img/props/prop_nika_sleigh_front.webp`, `prop_nika_sleigh_back.png`, `docs/refs/square_sleigh_t23_states.webp` | `a small fairy-tale self-driving sleigh made of polished caramel-brown wood with carved spiral scrolls at the front and back, cream icing-like trim along the sides, a padded brown leather seat, a small wooden ship's steering wheel on a post at the front, a few wrapped presents and two thermoses behind the seat, curved steel runners` |
| ключ | `public/assets/img/items/inventory/item_sleigh_key.png` | `an old brass key with an ornate bow and a little brass jingle bell hanging from it` |

**Место — то же, что в игре:** `public/assets/img/backgrounds/bg_square_sleigh_t23.webp`; где стоят сани до и после —
`docs/refs/square_sleigh_t23_states.webp` (до: поперёк переулка в центре; после: в «кармане» у каменной стенки справа).

---

## Картинки 1–6

Звуковые слова («ДЗЫНЬ!», «ВЖУХ!»), снег веером из-под полозьев, линии скорости, пузырь со смайликом и движение
саней по переулку Claude делает кодом — **не рисуй их**. Букв нет.

### Кадр 1 — сели

**1. `k01_board.png`** — `[PANEL_CHAR]` + `{KSYUSHA}` + `{SPITZ}` + сани. Эталоны: `ksyusha_sleigh_drive.png`, `prop_nika_sleigh_front.png`, `ref_spitz_sheet.png`.
```
Nika's sleigh, side view facing right, standing still. {KSYUSHA} sits on the seat behind the steering wheel, both
hands on the wheel, looking ahead with a calm, slightly cocky "how hard can it be" smile. {SPITZ} sits beside her on
the seat like a navigator, front paws up on the side board, chest puffed out, ears up, very serious. The whole sleigh
and both characters visible, standing on an invisible ground line. No snow, no shadow.
```

### Кадр 2 — ключ

**2. `k02_key_closeup.png`** — `[PANEL_BG]`. Эталоны: `prop_nika_sleigh_front.png`, `item_sleigh_key.png`, `ref_ksyusha_sheet.webp`.
```
Extreme close-up of the front panel of Nika's sleigh below the wooden steering wheel: polished caramel-brown wood
with carved scrolls and cream icing-like trim, a round brass keyhole plate. {KSYUSHA}'s bare hand (no mitten, the
cuff of a dark brown puffer jacket sleeve visible) is turning the brass key with its little jingle bell in the lock.
Warm lamp light, a little snow on the wood.
```

### Кадр 3 — рывок

**3. `k03_dash.png`** — `[PANEL_CHAR]` + `{KSYUSHA}` + `{SPITZ}` + сани. Эталоны: картинка 1, `spitz_head_panic.png`.
```
The same sleigh, side view facing right, jerking forward at full speed, the front lifted slightly. {KSYUSHA} is
thrown back against the seat, gripping the steering wheel with both hands, eyes wide, mouth open in a "whoa!", her
long hair and the pink-red scarf streaming straight back. {SPITZ} is plastered against the seat back, ears and fur
blown back flat, the cap with the bell almost flying off, eyes bulging. The presents behind the seat bouncing.
No motion lines, no snow spray.
```

### Кадр 4 — дуга сверху

**4. `k04_alley_top.png`** — `[PANEL_BG]`. Эталоны: `bg_square_sleigh_t23.png`, `docs/refs/square_sleigh_t23_states.webp`.
```
A high top-down bird's-eye view of the same snowy cobblestone alley as the reference, seen almost straight from
above: the roofs and awning of the bakery along the left edge, the cobblestone street running up the middle toward
the arch of the gingerbread factory at the top, and on the right the low stone wall with a small empty paved bay
(a "parking pocket") next to it. Snow on the edges, warm light pools from lanterns. No sleigh, no people. Old
sleigh-runner tracks in the snow.
```

**5. `k05_sleigh_top.png`** — `[PANEL_CHAR]` + `{KSYUSHA}` + `{SPITZ}` + сани. Эталоны: картинка 1.
```
Nika's sleigh seen from straight above (top-down view), pointing up: the two steel runners, the carved wooden body,
the steering wheel at the front, the presents at the back. {KSYUSHA} seen from above: the cat-ear beanie, copper hair
and scarf, hands on the wheel; {SPITZ} beside her seen from above: a fluffy orange ball with the red cap. Nothing
else.
```

### Кадр 5 — встали

**6. `k06_parked.png`** — `[PANEL_CHAR]` + `{KSYUSHA}` + `{SPITZ}` + сани. Эталоны: картинка 1, `ref_spitz_sheet.png`.
```
The same sleigh, side view facing right, standing still after a sudden stop. {KSYUSHA} sits back relaxed, one hand
still on the wheel, blowing a strand of hair off her forehead with a satisfied, slightly smug smile, eyes half-closed.
{SPITZ} beside her sits frozen stiff in shock, eyes bulging and round, fur standing on end, the cap with the bell
slipped down over one eye.
```

---

## Как Claude соберёт ролик (для автора)

| Кадр §3 | Картинки |
|---|---|
| 1 Сели | `pryanya_ride/r01` + 1 поперёк переулка, шпиц впрыгивает (сдвиг слоя) |
| 2 Ключ, «ДЗЫНЬ!» | 2, поворот и дрожь — кодом |
| 3 Рывок, «ВЖУХ!» | `r01` + 3 срывается с места, снег веером — кодом |
| 4 Дуга сверху | 4 + 5 по дуге в «карман», резкий стоп у стенки |
| 5 Встали, стоп-кадр | `r01` + 6 в «кармане» справа, пузырь-смайлик — кодом; затем игра, сани на том же месте |

Изменения раскадровки: «вожжи» → **штурвал**; картинок 6, а не 5 (сани сверху отдельно от фона).
