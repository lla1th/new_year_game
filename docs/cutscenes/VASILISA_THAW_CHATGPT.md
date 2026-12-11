# Ролик «Слёзы Ксюши» — задание для ChatGPT (все картинки)

> 11.12.2026. Статус: **[PROPOSED]** сюжет (автор: «напиши сценарий разморожения Василисы»), картинки ждут правки
> автора. Раскадровка — `CUTSCENES.md` §9. Правила, блоки промптов и самопроверка — часть A файла `PILOT_PROMPTS.md`;
> здесь они не повторяются. Файл ролика — `public/assets/video/vasilisa_thaw.mp4` (≈25 с).

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`** (не `master`: там этих файлов нет). Только читать, ничего не менять.

**Прочитай целиком, по порядку:**
1. этот файл;
2. `docs/cutscenes/PILOT_PROMPTS.md` — **только часть A** (правила, блоки `[PANEL_BG]`/`[PANEL_CHAR]`, `{KSYUSHA}`,
   `{SPITZ}`, самопроверка, формат отчёта). Картинки части B уже нарисованы, их не повторяй;
3. `docs/cutscenes/CUTSCENES.md` — §0 (общие правила) и §9 (раскадровка этого ролика).

**Не читай** `docs/archive/` (устарело) и не бери задания на картинки из других документов.

**Как работать.** Строго по части A `PILOT_PROMPTS.md`: одна картинка за ответ → самопроверка → отчёт → ждёшь «ок».
Порядок — по номерам, 1 → 8. Каждый эталон из строки «Эталоны» **открой из репозитория и используй как образ**, а не
только упоминай. Ко всем картинкам дополнительно — эталоны манеры: `docs/refs/PREVIEW_SCREENSHOT7_493907.png` и
`docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.

**Куда класть.** Если можешь записывать в репозиторий — в `docs/cutscenes/vasilisa_thaw/` под именем из задания. Если
нет — отдай PNG в чате с этим именем, автор сохранит сам.

**Сюжет одной фразой.** Кошка Василиса мечтала стать хранительницей Часов, вынесла из них детали, чтобы самой
«спасти» Новый год, — и время остановилось. Она спряталась в пещере за городом и замёрзла от одиночества. Ксюша
находит её на старом пледе, берёт на руки, и её слеза размораживает кошку. Это эмоциональная кульминация игры:
тихо, нежно, крупные планы, без комедии.

**Василиса на всех картинках — без инея и льда.** Замёрзший вид (синий тон, иней) и его таяние делает программист.
Слезу, капли, тёплый свет тоже делает программист.

**Персонажи из игры** (дизайн менять нельзя, ракурс и поза — новые):

| Метка | Эталоны | Описание для промпта |
|---|---|---|
| `{KSYUSHA}` | `docs/refs/ref_ksyusha_sheet.webp`, `public/assets/img/characters/vasilisa_in_arms_sheet.webp` (Ксюша держит Василису) | см. `PILOT_PROMPTS.md` §A.4. **Без варежек: руки голые** |
| `{SPITZ}` | `docs/refs/ref_spitz_sheet.png`, `docs/refs/spitz_assembled.png` | см. `PILOT_PROMPTS.md` §A.4 |
| `{VASILISA}` | `docs/refs/ref_vasilisa_sheet.png`, `public/assets/img/characters/vasilisa_curled.png`, `public/assets/img/characters/vasilisa_cry_smile_sheet.png` | `a slim grey-brown tabby cat with dark stripes, a pale cream chest and muzzle, big yellow-green eyes, a small notch torn out of the tip of her left ear, a slightly scruffy patch of fur on her side, a long striped tail` |

**Место — то же, что в игре:** `public/assets/img/backgrounds/bg_cave_t23.webp` (пещера в скале, у дальней стены старый
плед, слева выход в заснеженный лес), `docs/refs/cave_t23_states.webp`, `docs/refs/cave_story_props_preview.webp`.

---

## Картинки 1–8

Иней, лёд, слезу, капли, пузыри, свечение делает программист — **не рисуй их**. Букв нет.

### Кадр 1 — пещера

**1. `v01_cave_plaid.png`** — `[PANEL_BG]`. Эталоны: `bg_cave_t23.png`, `cave_t23_states.webp`.
```
Inside the same rocky cave as the reference, a closer camera angle at knee height: the old crumpled ochre-and-brown
plaid blanket on the stone floor in the foreground center, a ball of yarn next to it, the low flat rock slab behind,
the rough rock wall with a few hanging icicles. On the left the cave mouth with the snowy night forest outside, cold
blue moonlight coming in. Cold, quiet, lonely mood but still cozy cartoon style. The plaid is empty. No characters,
no animals.
```

**2. `v02_vasilisa_curled.png`** — `[PANEL_CHAR]` + `{VASILISA}`. Эталоны: `vasilisa_curled.png`, `ref_vasilisa_sheet.png`.
```
{VASILISA} curled up tight in a ball, lying on her side, nose tucked under the tail, eyes closed, ears flat, very
still, as if asleep from cold and sadness. Seen from above at a 3/4 angle. No frost, no ice: normal fur colors. No
blanket (the blanket is in the background).
```

**3. `v03_ksyusha_kneel.png`** — `[PANEL_CHAR]` + `{KSYUSHA}`. Эталоны: `ref_ksyusha_sheet.webp`, `docs/refs/ksyusha_side_assembled.png`.
```
{KSYUSHA}, side view facing right, kneeling down on both knees, leaning forward, both bare hands reaching out low and
gently, palms up, as if about to lift something small and fragile from the floor. A worried, tender face, eyebrows
raised, lips pressed together.
```

### Кадр 2–3 — на руках, слеза

**4. `v04_hug_close.png`** — `[PANEL_CHAR]` + `{KSYUSHA}` + `{VASILISA}`. Эталоны: `vasilisa_in_arms_sheet.png`, `ref_ksyusha_sheet.webp`, `ref_vasilisa_sheet.png`.
```
Close-up, head and chest: {KSYUSHA}, 3/4 view facing left, holding {VASILISA} tight against her chest with both
bare arms, her cheek resting on top of the cat's head. Ksyusha's eyes are shut tight, eyebrows up, a trembling
sad-tender mouth — she is about to cry (no tears drawn). The cat lies limp in her arms, eyes closed, ears down. The
image is cut at Ksyusha's waist. No frost, no tears.
```

### Кадр 4–5 — иней тает, глаза

**5. `v05_cat_face.png`** — `[PANEL_BG]` **крупный план**. Эталоны: `ref_vasilisa_sheet.png`, `vasilisa_cry_smile_sheet.png`.
```
Extreme close-up filling the whole frame: the face of {VASILISA} resting on a girl's forearm in a dark brown puffer
jacket sleeve, a bit of a pink-red knitted scarf fringe at the edge. The cat's eyes are closed, whiskers down, the
notched left ear visible. Soft dim cave light. No frost, no ice, no tears.
```

**6. `v06_cat_eyes_open.png`** — ✎ **правка картинки 5**. Эталоны: готовая картинка 5.
```
Edit the attached image: keep everything exactly in place to the pixel, only open the cat's eyes: big yellow-green
eyes, slightly wet and shiny, looking up with surprise and hope; the whiskers lift a little. Nothing else changes.
```

**7. `v07_spitz_teary.png`** — `[PANEL_CHAR]` + `{SPITZ}`. Эталоны: `ref_spitz_sheet.png`, `spitz_assembled.png`.
```
{SPITZ} sitting, deeply moved, wiping his eye with one front paw, the other paw on his chest, ears soft, a wobbly
emotional smile. No tears drawn.
```

### Кадр 6 — общий план, переход в игру

**8. `v08_cave_final.png`** — `[PANEL_BG]`, **но с персонажами**. Эталоны: `bg_cave_t23.png`, `cave_t23_states.webp`, `ref_vasilisa_sheet.png`.
```
Exactly the same view, framing and camera angle as the reference game background bg_cave_t23. {KSYUSHA} stands next
to the plaid blanket in the center of the cave, facing right and slightly toward the viewer, a soft relieved smile,
hands loosely together. {VASILISA} sits on the floor just to the right of Ksyusha, upright, tail around her paws,
facing right, looking up at Ksyusha. {SPITZ} sits a little to the left of Ksyusha. Characters small, at the same
scale as characters in the game. The light in the cave is a little warmer than in the reference.
```

---

## Как Claude соберёт ролик (для автора)

| Кадр §9 | Картинки |
|---|---|
| 1 Пещера | 1 + 2 на пледе (иней и синий тон кодом) + 3 опускается на колени |
| 2 Поднимает | 4, медленный наезд камеры |
| 3 Слеза | 4, слеза по щеке — кодом |
| 4 Иней тает | 5, круг таяния от слезы, вдох — кодом |
| 5 Глаза | смена 5 → 6, затем 7 с пузырём-сердечком |
| 6 Общий план | 8, потеплевший свет; затем игра |
