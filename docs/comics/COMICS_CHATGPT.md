# Комиксы Альбома — задание для ChatGPT (12 страниц)

> 11.12.2026. Статус: **[PROPOSED]** — ждёт «ок» автора на сценарии `docs/COMICS.md` §3.
> Одна картинка = **один комикс целиком**: страница 2×2, четыре панели, без текста. Подписи и реплики показывает игра.

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `master`**. Только читать, ничего не менять.

**Прочитай целиком:** этот файл; `docs/cutscenes/PILOT_PROMPTS.md` — **только** §A.3 (порядок работы), §A.5
(самопроверка, пункты «Все картинки» и «Персонажи») и §A.6 (отчёт); `docs/COMICS.md` §1 и §3 (сценарии — там
написано, что происходит на каждой панели). **Не читай** `docs/archive/`.

**Как работать.** Одна страница за ответ → самопроверка (§A.5 + §3 этого файла) → отчёт → ждёшь «ок». Порядок 1 → 12.
Эталоны персонажей **открывай из репозитория и используй как образ**. Эталоны манеры для всех страниц:
`docs/refs/PREVIEW_SCREENSHOT7_493907.png`, `docs/refs/darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp`.

**Куда класть.** `docs/comics/pages/<id>.png` (имя — из заголовка страницы). Нельзя писать в репозиторий — отдай PNG
в чате с этим именем, автор сохранит сам. Как картинка попадает в игру — `docs/COMICS.md` §5.

## 1. Блок промпта для каждой страницы

```
[COMIC_PAGE]
STYLE: hand-painted 2D European cartoon adventure game art, the same artist as the attached reference screenshots and
character sheets. Lively dark ink outlines with varying line weight, soft painted shading in 2-3 tones, subtle brush
texture, warm saturated colors. Cozy, funny, slice-of-life winter mood in a small magical snowy town.
LAYOUT: one comic page, landscape 3:2 (1536x1024). Exactly FOUR panels in a strict 2x2 grid of EQUAL size, reading
order: top-left 1, top-right 2, bottom-left 3, bottom-right 4. Thin straight cream-white gutters (about 12 px) between
panels and around the page. Every panel is a full painted scene edge to edge inside its frame. Nothing crosses the
gutters.
CHARACTERS: exactly the same designs as the attached sheets (face, hair, outfit, colors) in every panel; expressive
acting poses like key poses of a modern animated film.
HIDDEN CAT: in the panel named in the task, hide {VASILISA} small but recognizable (about 4-6% of the panel height),
partly covered, never in the center — an easter egg for an attentive viewer.
AVOID: text, letters, numbers, readable signs, speech bubbles, captions, sound-effect words, logos, watermarks,
unequal or diagonal panels, panels overlapping, photorealism, 3D render, anime / manga style, chibi with a giant head,
extra or missing fingers, deformed hands, mismatched eyes.
```

## 2. Персонажи (метки для промпта)

| Метка | Эталоны | Описание для промпта |
|---|---|---|
| `{KSYUSHA}` | `docs/refs/ref_ksyusha_sheet.webp`, `docs/refs/ksyusha_side_assembled.png` | см. `PILOT_PROMPTS.md` §A.4. Шапку с ушками носит **даже дома**; варежек нет |
| `{SPITZ}` | `docs/refs/ref_spitz_sheet.png`, `docs/refs/spitz_assembled.png` | см. `PILOT_PROMPTS.md` §A.4 |
| `{VASILISA}` | `docs/refs/ref_vasilisa_sheet.png`, `public/assets/img/characters/vasilisa_curled.png` | `a slim grey-brown tabby cat with dark stripes, a pale cream chest and muzzle, big yellow-green eyes, a small notch torn out of the tip of her left ear, a long striped tail` |
| `{SNAIL}` | `public/assets/img/characters/snail_head.png`, `snail_body.png`, `docs/refs/chapel_snail_flower_preview.webp` | `a wise green snail with a brass watchmaker's loupe on one eye and two long feelers, her shell is a golden pocket watch with a clock face, a tiny brass hookah made of clock parts` |
| `{NIKA}` | `docs/refs/nika_assembled.png` | `a young woman with long wavy dark-brown hair, a cream knitted pom-pom beanie, a red knitted scarf, a dark green winter coat with fluffy cream trim, a cream apron with a cocoa-cup print, brown fur-trimmed boots` |
| `{LEKHA}` | `docs/cutscenes/home_party/h07_friends_toast.png` (справа), `docs/cutscenes/midnight/m09_friends_run.png` | `a young woman detective with a wavy chin-length blonde bob, a brown felt fedora hat with a dark band, a long brown double-breasted trench coat with a belt and a brass buckle, a cream shirt collar, dark green trousers, brown lace-up boots` |
| `{SVETA}` | `docs/refs/sveta_assembled.png` | `a young woman with shoulder-length wavy chestnut-brown hair, a long plum-purple winter coat with a fluffy grey fur collar and a red bow at the waist, dark tights, brown fur-trimmed boots` |
| `{BRYUZGIN}` | `public/assets/img/characters/bryuzgin_head.png`, `bryuzgin_body.png` | `an old grumpy gentleman with wild grey hair, huge bushy grey eyebrows, a thick droopy grey moustache, a big red nose, a brown tweed three-piece suit with elbow patches` (без пятна кетчупа — это обычное утро) |

**Места** — как в игре (эталон интерьера и улиц, ракурс новый): квартира Ксюши
`public/assets/img/backgrounds/bg_apartment_t23.webp` (ночная; в комиксах 1, 3, 6, 9, 11 — **дневной или утренний**
свет, кроме панелей, где сказано «ночь»), ярмарка `bg_fair_entrance_lit_t23.png`, улица у дома
`bg_street_home_t23.png`, вокзал `bg_station_t23.png`, вагон `bg_train_corridor_t23.png`.

## 3. Страницы 1–12

Самопроверка каждой страницы сверх §A.5: ровно 4 равные панели 2×2; порядок действия совпадает с номерами; Василиса
есть **только** в указанной панели и не бросается в глаза (кроме страниц 2, 10, 12, где она на виду по сюжету);
нигде нет букв, даже на записке и в списке дел (пустые листы, каракули).

### 1. `alarm.png` — «Самый важный день». Эталоны: `ref_ksyusha_sheet.webp`, `bg_apartment_t23.png`, `ref_vasilisa_sheet.png`
```
1) Early winter morning in Ksyusha's cozy apartment bedroom corner. A brass alarm clock jumps on the nightstand,
ringing wildly (motion lines). Under a thick patchwork blanket only {KSYUSHA}'s cat-ear beanie sticks out.
2) {KSYUSHA} in cozy pajamas and her cat-ear beanie leaps out of bed, both arms up, huge excited grin.
3) {KSYUSHA} stands by the Christmas tree holding a very long paper to-do list that unrolls to the floor (only
scribbles, no letters), a pencil in her teeth; garlands already hang on everything — the lamp, the fridge, a chair.
4) {KSYUSHA} at her front door crouches and puts a saucer of milk on the doormat on the snowy stair landing, smiling.
HIDDEN CAT in panel 4: {VASILISA}'s ears and eyes peek from the bottom corner of the frosty landing window.
```

### 2. `tangerine.png` — «Это не колбаса» (1 января). Эталоны: `ref_ksyusha_sheet.webp`, `ref_spitz_sheet.png`, `ref_vasilisa_sheet.png`, `bg_apartment_t23.png`
```
1) Daylight, the sofa. {KSYUSHA} peels a tangerine. {SPITZ} sits pressed close to her, staring at it with enormous
hopeful eyes, drooling slightly.
2) Close-up: {SPITZ} sniffs a tangerine slice — every hair stands on end, eyes huge, ears flat, pure horror.
3) {SPITZ} hides behind the window curtain, only his fluffy tail and bell cap stick out. {VASILISA} lies on the back of
the sofa watching him with a judging half-lidded look. {KSYUSHA} laughs.
4) Wide shot of the living room: a bowl of tangerines stands alone far away on the kitchen counter; in the middle of
the room {SPITZ} proudly chews a big sausage; {VASILISA} sits on the armchair, {KSYUSHA} laughs on the sofa.
Vasilisa is openly visible here (after the game she lives with Ksyusha).
```

### 3. `snail.png` — «Месяц с улиткой». Эталоны: `ref_ksyusha_sheet.webp`, `snail_body.png`, `chapel_snail_flower_preview.webp`, `bg_apartment_t23.png`
```
1) A snowy outside windowsill on a grey winter day. {SNAIL} sits on the snow. {KSYUSHA}, outside in the street, leans
down to it, delighted, hands on her knees.
2) Daylight living room. A glass terrarium on a shelf with moss, a big lettuce leaf and a wine cork as a stool.
{KSYUSHA} solemnly offers a lettuce leaf; {SNAIL} inside looks like an ordinary snail, a bit too smug.
3) Night, blue moonlight. {KSYUSHA} asleep on the sofa under a blanket. {SNAIL} has climbed out of the terrarium onto
the big wall clock and repairs its open mechanism with a tiny screwdriver; a ring of smoke from her tiny brass hookah.
4) Morning. {KSYUSHA} in pajamas with a mug compares the wall clock with her phone, puzzled; {SNAIL} in the terrarium
pretends to sleep, one eye slightly open.
HIDDEN CAT in panel 3: {VASILISA} curled on the snowy window ledge outside, a silhouette against the moon.
```

### 4. `cocoa.png` — «Какао у Ники». Эталоны: `nika_assembled.png`, `ref_ksyusha_sheet.webp`, `sveta_assembled.png`, LEKHA (см. §2), `bg_fair_entrance_lit_t23.png`
```
1) Dusk at an empty Christmas fair, garlands just lit, no visitors at all. {NIKA} alone behind a wooden cocoa stall
with rows and rows of empty mugs and a huge steaming pot of cocoa; she leans on the counter, worried, looking down
the empty alley.
2) {KSYUSHA} at the counter, the first visitor, sips from a steaming mug with eyes closed in pure delight; {NIKA}
leans forward, frozen, hands clasped, waiting for the verdict.
3) A snowy fair alley. {KSYUSHA} walks happily with the steaming mug; a long curly ribbon of cocoa steam trails
behind her, and {SVETA}, {LEKHA} and a few townsfolk turn their heads, sniffing, and follow the steam.
4) A long cheerful queue stretches from the cocoa stall down the whole alley; {NIKA} pours cocoa with a ladle in each
hand, panicking again but smiling; {KSYUSHA} leans on the counter, calm, giving her a reassuring look.
HIDDEN CAT in panel 4: under the cocoa stall {VASILISA} laps from a forgotten mug, a cocoa-foam moustache on her muzzle.
```

### 5. `gallery.png` — «Главный приз». Эталоны: `ref_ksyusha_sheet.webp`, `bg_fair_entrance_lit_t23.png`, `public/assets/img/portraits/portrait_vendor.png`
```
1) A fairground shooting gallery booth with tin targets. {KSYUSHA} aims a cork pistol, one eye closed, the tip of her
tongue out in concentration.
2) All the tin targets are down. A plump stall-keeper in a striped vest, stunned, hands over the grand prize: a huge
plush ginger Pomeranian toy almost as big as Ksyusha.
3) A snowy street. {KSYUSHA} carries the giant plush dog and stops near a crying little kid in a hat whose red balloon
floats away into the sky.
4) The kid hugs the plush dog bigger than himself, beaming. {KSYUSHA} walks on empty-handed, happy, hands in pockets.
HIDDEN CAT in panel 4: {VASILISA} sits on top of a street lamp in the background, watching.
```
(Хозяин тира — продавец тира из игры, эталон `public/assets/img/portraits/portrait_vendor.png`; в промпте замени описание «plump stall-keeper in a striped vest» на его облик.)

### 6. `gingerbread.png` — «Пряники по-домашнему». Эталоны: `ref_ksyusha_sheet.webp`, `nika_assembled.png`, `sveta_assembled.png`, LEKHA (см. §2), `bg_apartment_t23.png`
```
1) Daylight kitchen covered in flour, even the terrarium snail is white with flour. {KSYUSHA} in an apron over her
outfit holds an open recipe book (no letters), confident.
2) Smoke pours from the open oven. On the tray: crooked gingerbread men, one looks exactly like a potato.
{KSYUSHA} coughs, waving a towel.
3) Close-up: {KSYUSHA} decorates the cookies with an icing bag: one has worried eyebrows like Nika, one a little bow
like Sveta, one a tiny detective hat like Lekha.
4) {NIKA}, {LEKHA} and {SVETA} at the kitchen table eat the cookies and laugh; {KSYUSHA} proud. On the tray one cookie
is missing, a trail of crumbs leads to the open small window (fortochka).
HIDDEN CAT in panel 4: only {VASILISA}'s striped tail disappears through the small open window.
```

### 7. `pie.png` — «Дело о пропавшем пироге». Эталоны: LEKHA, SVETA, SNAIL (см. §2), `ref_ksyusha_sheet.webp`, `bg_apartment_t23.png`
```
1) Evening, warm lamp light. A golden pie cools on the kitchen windowsill next to a slightly open small window.
2) The pie dish is empty, only crumbs. {LEKHA} with a big magnifying glass dramatically points at {SVETA}, who is
outraged, hand on her chest.
3) {LEKHA} points the magnifying glass at the terrarium: {SNAIL} looks back, deeply offended. {SVETA} and {KSYUSHA}
behind, {KSYUSHA} trying not to laugh.
4) {KSYUSHA} alone by the window notices tiny cat paw prints in cream on the windowsill and quietly closes the window
with a secret smile.
HIDDEN CAT in panel 4: on the snowy roof across the street {VASILISA} licks her lips.
```

### 8. `train.png` — «Экспресс в 7:40». Эталоны: `ref_ksyusha_sheet.webp`, BRYUZGIN (см. §2), `bg_station_t23.png`, `bg_train_corridor_t23.png`
```
1) A snowy station platform at dawn, a blue-and-gold steam express arriving. {KSYUSHA}, sleepy, holds a cup of cocoa.
2) Inside a cozy old-fashioned carriage, all passengers look gloomy; {BRYUZGIN} hides behind a big newspaper (no
letters, only grey lines), only his eyebrows visible.
3) {KSYUSHA} holds out a tangerine to {BRYUZGIN}; he lowers the newspaper and scowls, refusing.
4) {KSYUSHA} is gone; a tangerine lies on the seat. {BRYUZGIN}, sure that nobody sees, sniffs it with a tiny smile.
HIDDEN CAT in panel 4: {VASILISA} on the snowy roof of the platform seen through the carriage window.
```

### 9. `decor.png` — «Правила вкуса». Эталоны: `sveta_assembled.png`, `ref_ksyusha_sheet.webp`, SNAIL, `bg_apartment_t23.png`
```
1) Ksyusha's front door opens: {SVETA} stands on the threshold holding three tall boxes of ornaments, determined.
2) By Ksyusha's colorful messy Christmas tree {SVETA} removes a knitted striped sock ornament with two fingers,
disgusted; {KSYUSHA} reaches for it, protesting.
3) The tree is now perfect: matching pastel baubles, neat ribbons. {SVETA} proud, {KSYUSHA} smiles politely.
4) Night, blue moonlight. {KSYUSHA} on tiptoe secretly hangs the striped sock back on the tree; {SNAIL} in the
terrarium winks.
HIDDEN CAT in panel 4: {VASILISA} looks in through the window, her nose pressed to the frosty glass.
```

### 10. `shadow.png` — «Второй сыщик». Эталоны: `public/assets/img/characters/m_shadow.png`, `m_shadow_peek.png`, `ref_ksyusha_sheet.webp`, `ref_spitz_sheet.png`, `bg_square_t23.webp`, `bg_fair_backyard_t23.png`, `ref_vasilisa_sheet.png`
```
{M} = a tall mysterious man shown ONLY as a solid dark blue-black silhouette with a faint cold moonlight rim:
a top hat, a long coat to the shins, slim legs in boots — exactly like the attached m_shadow sheets. No face, no
eyes, no skin, no colors on him, in every panel.
1) Night, the frozen snowy town square: snowflakes hang motionless in the air, townsfolk stand frozen with frost on
their clothes. In the middle of the street {M} stands with a small lantern, looking around. Far in the background,
small: {KSYUSHA} and {SPITZ} walking away.
2) The fair backyard at night by a snow heap: {M} crouches and studies through a magnifying glass a piece of tinsel
and a tuft of striped grey-brown fur on his palm; small cat paw prints in the snow.
3) A snowy rooftop by the clock tower: {M} pins paper sheets with simple drawings to a brick chimney (no letters):
a ghost crossed out, a gear with a question mark, a girl in a beanie with cat ears marked with a check mark.
4) A rooftop above the square: {M} lets a small folded paper note fall; far below {KSYUSHA} and {SPITZ} look up at it.
HIDDEN CAT in panel 2: {VASILISA}'s striped tail sticks out from under a fair stall right behind {M}'s back.
```

### 11. `bowl.png` — «Чья миска?». Эталоны: `ref_ksyusha_sheet.webp`, `ref_vasilisa_sheet.png`, `vasilisa_curled.png`, `bg_apartment_t23.png`
```
1) Evening stair landing outside Ksyusha's door. {KSYUSHA} puts a bowl of food on the doormat.
2) Morning, same landing. The bowl is empty and licked shiny. {KSYUSHA} in pajamas, hands on hips, amazed.
3) Night. {KSYUSHA} sits by her door "on watch" wrapped in a blanket, with a mug of cocoa and a flashlight — already
fast asleep, head tilted.
4) Wide view of the landing at night: {KSYUSHA} sleeping in the blanket; next to her, under the end of her pink scarf,
{VASILISA} is curled up asleep, the empty bowl beside them. Warm, tender.
Vasilisa is visible here on purpose (panel 4 is the reveal).
```

### 12. `newyear.png` — «Первое января». Эталоны: `ref_ksyusha_sheet.webp`, `ref_spitz_sheet.png`, `ref_vasilisa_sheet.png`, SNAIL, `bg_apartment_t23.png`
```
1) Soft morning light, the living room after the party. {KSYUSHA} asleep on the sofa; {SPITZ} asleep on her tummy;
{VASILISA} asleep curled on top of her head instead of the beanie.
2) {SPITZ} and {VASILISA} pull one sausage from both ends; {SNAIL} in a tiny party hat watches like a referee from
the terrarium.
3) Kitchen: {KSYUSHA} puts down three bowls in a row: a sausage, a little fish, a lettuce leaf; three happy faces.
4) {KSYUSHA}, {SPITZ}, {VASILISA} and the terrarium with {SNAIL} together on a wide windowsill, seen from behind,
looking at falling snow; the wall clock on the side shows the hands moving again.
```
