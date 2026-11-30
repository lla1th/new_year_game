# Сообщения для ChatGPT: T22–T24 (кадровые листы вместо кукол, панорамы, башня)

> 30.11.2026. Под спеку `docs/superpowers/specs/2026-11-30-v2-mechanics-staging-design.md` (§7, §9).
> Имена файлов **точные**: код ждёт картинки под этими именами, поэтому переименовывать ничего не придётся.

## Как пользоваться (для автора)

1. **Один пакет — один чат** (у ChatGPT лимит картинок). В новом чате сначала отправь **сообщение 0**, приложив
   эталоны стиля (`docs/refs/*.jpg/.png/.webp` — скриншоты игр) и фон площади `public/assets/img/backgrounds/bg_square.png`.
   Потом отправь сообщение пакета.
2. К каждому персонажу прикладывай **его эталон**: готовый лист (`public/assets/img/characters/<id>_idle_sheet.png`),
   если он есть, иначе `docs/refs/<id>_assembled.png` или `<id>_body.png` + `<id>_head.png` из `characters/`.
   Так у нового листа не поплывёт внешность.
3. ChatGPT пишет «следующую картинку?» — отвечай «да, следующую из списка».
4. Куда класть: персонажей — в `public/assets/img/characters/`, фоны — в `public/assets/img/backgrounds/`,
   реквизит и крупные планы — в `public/assets/img/props/`. Запушь в `v0.0.2`, код подхватит.
5. Проверка листа: во всех кадрах один и тот же персонаж, ноги на одной линии внизу ячейки, размер не прыгает,
   последний кадр плавно переходит в первый.

---

## Сообщение 0 — правила (в начале каждого нового чата)

```
You are drawing sprites and backgrounds for my 2D point-and-click adventure game. Follow these rules for every image.

STYLE: hand-painted 2D European cartoon point-and-click adventure game art, very close to the look of the attached
reference screenshots. Lively dark ink outlines with varying line weight, soft painted shading in 2-3 tones with
smooth transitions, subtle brush texture, warm saturated colors. Night lighting shared by the whole world: cool blue
ambient light plus warm amber light from windows and lanterns. Cozy, magical, funny winter night in a small
New Year fairy-tale town. Original designs only.

FOR CHARACTERS (CHAR): a cartoon character drawn by the same artist as the background references, so it belongs to
that world: same ink line, same painted shading, same lighting. Elongated cartoon proportions, expressive big eyes,
exaggerated but likable features, strong readable silhouette. Main light from the top-front, a warm rim light on the
edges. Transparent background, no ground shadow.

FOR BACKGROUNDS (BG): side view with slight perspective, no characters. Whimsical crooked fairy-tale architecture,
lots of cozy small details (garlands, lanterns, signs without text, snow caps), clear depth layers, main walkable
floor in the lower 40%. Slightly more muted and darker than the characters.

AVOID: photorealism, 3D render, anime, flat vector or sticker look, horror, text, letters, numbers, logos,
watermarks, frames. For characters also: changing the approved outfit, hairstyle or colors; white outline; cast
shadows; background behind the character; extra fingers. For backgrounds also: any characters or animals,
important details in the bottom 15%.

SPRITE SHEET RULES: all cells exactly the same size, transparent background, the character's feet (or base) on the
same baseline at the bottom of every cell, the same height and scale in every frame and in every sheet of the same
character (match the attached reference sheet). The loop is smooth: the last frame flows into the first. The same
design in every frame. Grids: 8 frames = 4 columns x 2 rows, 6 = 3x2, 4 = 4x1, 1 = a single image.
Character cells are square (the sheet of 8 frames is 1536x768). Spitz cells are 256x192.
A "talk" sheet is the SAME pose as its matching activity sheet, only the mouth and hands move as in speech.
A "frozen" image is ONE frame of the activity pose in normal colors (the game adds the frost itself).

If you can run Python, cut nothing — just give me the sheet as one PNG with the exact file name I give.
Draw one image per message. Confirm you understood and wait for the first task.
```

---

## Пакет 1 — Ксюша и шпиц: клетка и новые действия

Приложи: `ref_ksyusha_sheet.webp`, `ksyusha_idle_sheet.png`, `ref_spitz_sheet.png`, `spitz_idle_sheet.png`,
`prop_golden_cage_closed.png` (из `props/`).

```
Task: sprite sheets for the heroine and her spitz dog from the attached references. One sheet per message.
1. ksyusha_caged_sheet.png — 4 frames: the heroine sits on the floor inside a golden birdcage, holding two bars,
   bored and annoyed, small natural movements. Draw ONLY the girl (the cage is a separate image), posed so that
   the bars of the attached cage would be in front of her.
2. ksyusha_caged_talk_sheet.png — 4 frames, the same pose, talking.
3. ksyusha_unlatch_sheet.png — 4 frames: still sitting, she pushes her hand out between the bars and flicks a latch
   upward, then smiles.
4. spitz_sniff_sheet.png — 4 frames: the spitz sniffs the ground, nose down, tail wagging. 256x192 cells.
5. spitz_push_sheet.png — 4 frames: the spitz pushes a box with his nose and chest, paws braced. 256x192 cells.
6. spitz_climb_sheet.png — 4 frames: the spitz jumps up onto a step (crouch, leap, land). 256x192 cells.
7. spitz_pull_sheet.png — 4 frames: the spitz tugs something with his teeth, growling playfully. 256x192 cells.
8. spitz_fall_sheet.png — 4 frames: the spitz slips and tumbles into a fluffy ball, dizzy. 256x192 cells.
```

## Пакет 2 — Часовня: Тик, Так, Маятник

Приложи: `tik_idle_sheet.png`, `tak.png`, `pendulum.png` (из `characters/`), фон `bg_chapel.png`.

```
Task: sprite sheets of the clockwork characters from the attached references. One sheet per message.
1. tik_shelf_sheet.png — 8 frames: Tik sits on the edge of a shelf, swinging his legs, mischievous.
2. tik_shelf_talk_sheet.png — 8 frames, same pose, talking and teasing.
3. tak_shelf_sheet.png — 8 frames: Tak sits on a shelf edge, tossing a little nut up and catching it.
4. tak_shelf_talk_sheet.png — 8 frames, same pose, talking.
5. tik_panic_sheet.png — 4 frames: Tik jumps up in panic, arms flailing.
6. tak_panic_sheet.png — 4 frames: Tak jumps up in panic, holding his head.
7. pendulum_swing_sheet.png — 8 frames: the Pendulum hangs and slowly swings side to side, sulky face.
8. pendulum_swing_talk_sheet.png — 8 frames, same swing, talking grumpily.
```

## Пакет 3 — Площадь

Приложи: `snowman_idle_sheet.png`, `snowman_cork_idle_sheet.png`, `penguin_idle_sheet.png`, `crow_idle_sheet.png`,
`sveta_idle_sheet.png`, `sveta_star_sheet.png`, `docs/refs/sveta_assembled.png`.

```
Task: sprite sheets for the town square residents from the attached references. One sheet per message.
1. snowman_sweep_sheet.png — 8 frames: the snowman with a light bulb for a nose leans on a snow shovel and sweeps
   snow lazily.
2. snowman_sweep_talk_sheet.png — 8 frames, same pose with the shovel, talking.
3. snowman_cork_admire_sheet.png — 8 frames: the snowman, now with a champagne cork for a nose and WITHOUT a shovel,
   proudly admires his reflection, turning his head left and right.
4. snowman_cork_admire_talk_sheet.png — 8 frames, same pose, talking proudly.
5. penguin_sort_sheet.png — 8 frames: the postman penguin SITS on a bench and sorts letters from his bag, glancing
   around suspiciously.
6. penguin_sort_talk_sheet.png — 8 frames, same seated pose, gossiping.
7. crow_shout_sheet.png — 8 frames: the newspaper crow perches (as on a lamp post top) holding a newspaper without
   text and shouts headlines.
8. crow_shout_talk_sheet.png — 8 frames, same pose, talking.
```

## Пакет 4 — Света

```
Task: sprite images of the girl from the attached reference (keep her outfit and colors exactly).
1. sveta_frozen.png — 1 image: she stands on the top step of a stepladder, reaching up high with empty hands, as if
   she has just lost something from her hands. Draw only the girl, no ladder.
2. sveta_sit_sheet.png — 8 frames: she sits on top of a stepladder (draw only the girl, seated pose), looking up
   happily at a tree, swinging one foot.
3. sveta_sit_talk_sheet.png — 8 frames, same seated pose, talking.
4. prop_stepladder.png — 1 image: a wooden painted stepladder for decorating a Christmas tree, side view.
```

## Пакет 5 — Ярмарка

Приложи: `nika_idle_sheet.png`, `docs/refs/nika_assembled.png`, `fair_barker_body.png` + `fair_barker_head.png`,
`blesk_body.png`, `fair_guest_1_body.png`, `fair_guest_2_body.png`.

```
Task: sprite sheets for the fair from the attached references. One sheet per message.
1. nika_frozen.png — 1 image: the girl stands beside a counter pouring cocoa from a big thermos, missing the mug,
   worried face. Draw only the girl and the thermos.
2. nika_pour_sheet.png — 8 frames: the same girl happily pours cocoa from the thermos into a mug, steam rises.
3. nika_pour_talk_sheet.png — 8 frames, same pose, talking cheerfully.
4. fair_barker_polish_sheet.png — 8 frames: the shooting-gallery barker polishes a toy rifle and yawns.
5. fair_barker_polish_talk_sheet.png — 8 frames, same pose, calling out to visitors.
6. blesk_sulk_sheet.png — 8 frames: Blesk the boastful glass Christmas ball sits in a wooden box of ornaments,
   hugging a golden light bulb, sulking. Draw the ball and the box.
7. blesk_sulk_talk_sheet.png — 8 frames, same pose, talking.
8. blesk_hung_sheet.png — 8 frames: Blesk hangs from a hook by his loop, swinging slightly and shining proudly.
9. blesk_hung_talk_sheet.png — 8 frames, same, talking.
10. fair_guest_1_cocoa_sheet.png — 8 frames: the guest drinks cocoa from a mug, steam. fair_guest_1_cocoa_talk_sheet.png — 4 frames.
11. fair_guest_2_dance_sheet.png — 8 frames: the guest dances happily to music. fair_guest_2_dance_talk_sheet.png — 4 frames.
```

## Пакет 6 — Фабрика

Приложи: `lekha_idle_sheet.png`, `docs/refs/lekha_assembled.png`, `konditer_body.png` + `konditer_head.png`,
`pryanya_body_strike.png`, `pryanya_body_happy.png`, `marmeladych_body.png`.

```
Task: sprite sheets for the gingerbread factory from the attached references. One sheet per message.
1. lekha_frozen.png — 1 image: the girl in flour has just bitten a gingerbread and grimaces at the salty taste.
2. konditer_walk_side_sheet.png — 8 frames: the head confectioner hurries to the right with papers in his hands.
3. konditer_papers_sheet.png — 8 frames: standing, he frantically shuffles papers, too busy to look up.
4. konditer_papers_talk_sheet.png — 8 frames, same pose, talking fast.
5. konditer_calm_sheet.png — 8 frames: standing calmly, he looks around warmly, hands behind his back.
6. konditer_calm_talk_sheet.png — 8 frames, same pose, talking kindly.
7. pryanya_strike_sheet.png — 8 frames: the gingerbread worker SITS on a flour sack holding a valve wheel, arms
   crossed, turning away offended.
8. pryanya_strike_talk_sheet.png — 8 frames, same seated pose, complaining.
9. pryanya_sleigh_sheet.png — 8 frames: the gingerbread worker rides a small delivery sleigh, waving joyfully
   (draw him with the sleigh).
10. marmeladych_hide_sheet.png — 8 frames: the jelly master crouches and peeks out, trembling like jelly.
11. marmeladych_hide_talk_sheet.png — 8 frames, same pose, talking with a shaky voice.
12. marmeladych_chew_sheet.png — 8 frames: he sits on a crate, calm, chewing marmalade. marmeladych_chew_talk_sheet.png — 8 frames.
```

## Пакет 7 — Вокзал и экспресс

Приложи: тела и головы `walrus_inspector*`, `bryuzgin*`, `samovarova*`, `fifa*`, `beloper*`, `plombir*`, `ledenchik*`
из `characters/`, фон `bg_train_dining.png`.

```
Task: sprite sheets for the station and the New Year express from the attached references. One sheet per message.
1. walrus_frozen.png — 1 image: the walrus ticket inspector frozen in the middle of a huge yawn.
2. walrus_tickets_sheet.png — 8 frames: he checks tickets with a puncher. walrus_tickets_talk_sheet.png — 8 frames.
3. bryuzgin_frozen.png — 1 image: the grumpy gentleman stands at a train window, 3/4 from behind, a red ketchup
   stain on his shirt.
4. bryuzgin_gifts_sit_sheet.png — 8 frames: he sits with gifts on his lap, touched, smiling. bryuzgin_gifts_sit_talk_sheet.png — 8 frames.
5. samovarova_walk_side_sheet.png — 8 frames: the living samovar conductor walks to the right carrying a tray of tea
   glasses, puffing steam.
6. samovarova_pour_sheet.png — 8 frames: standing, she pours tea from her own tap into a glass.
   samovarova_pour_talk_sheet.png — 8 frames.
7. fifa_sit_sheet.png — 8 frames: the little monkey SITS at a table admiring her hat in the reflection of a spoon.
   fifa_sit_talk_sheet.png — 8 frames. fifa_sorry_sheet.png — 4 frames: seated, guilty, apologising.
8. beloper_sing_sheet.png — 8 frames: the white peacock stands, tail half fanned, warming up his voice silently,
   arrogant. beloper_sing_talk_sheet.png — 8 frames. beloper_fan_sheet.png — 4 frames: he fans his tail fully.
9. plombir_fan_sheet.png — 8 frames: the snowman tourist SITS and fans himself with his panama hat, too warm.
   plombir_fan_talk_sheet.png — 8 frames.
10. ledenchik_sleep_sheet.png — 8 frames: the lollipop boy "sleeps" standing up, peeking with one eye.
    ledenchik_sleep_talk_sheet.png — 8 frames.
```

## Пакет 8 — Ворота и сова

```
Task: sprite sheets of the owl grandmother (glasses, shawl, knitting) who sits on the town gate.
1. owl_sleep_sheet.png — 4 frames: asleep with knitting in her wings, snoring softly.
2. owl_knit_sheet.png — 8 frames: awake, knitting. owl_knit_talk_sheet.png — 8 frames, same pose, talking.
3. owl_shout_sheet.png — 4 frames: she leans forward and shouts, hand at her ear.
```

---

## Пакет 9 — Фоны-панорамы (T23)

ChatGPT не рисует такие широкие картинки за раз, поэтому панорама собирается **из кусков с нахлёстом**.
Каждый следующий кусок продолжает предыдущий вправо, и левая четверть нового куска повторяет правую четверть
старого. Склеит код (или я, в сессии Claude), нахлёст обрежется. Приложи старый фон этого экрана и эталоны.

```
Task: a WIDE panoramic background for my game, made in parts. I will stitch the parts.
Part 1: [BG rules] Side-view point-and-click background, landscape 3:2. {SCENE}. This is the LEFT part of a wide
panorama: the right edge must continue naturally (no frame, no closing object at the right edge).
Then for each next part: "Continue this exact scene to the right as the next part of the panorama, landscape 3:2.
The left quarter of the new image must repeat the right quarter of the attached previous part exactly (same
objects, same positions, same light), then the scene continues: {CONTINUATION}."
```

| Файл | Кусков | `{SCENE}` / что по кускам |
|---|---|---|
| `bg_square.png` (3840) | 3 | Площадь: слева дорога к дому и снеговик-место у лавки, переулок к фабрике с санями; в центре огромная ёлка **без звезды** и место для стремянки; справа почтовый ящик с лавкой (место пингвина), фонарный столб с газетами, выход к Часовне, городские ворота, выход на ярмарку |
| `bg_train_dining.png` (2880) | 2 | Длинный вагон-ресторан: столики **в два ряда** (у окон и в проходе), стулья, окно, открытое окно у одного столика, пробковая доска улик, угол с багажной полкой, дверь в коридор слева |
| `bg_fair_entrance.png` (2880) + `bg_fair_entrance_lit.png` | 2+2 | Вход ярмарки: какао-бар со стойкой слева, тир, ящик с игрушками на земле, карусель, сцена с крюком сверху, проход на задворки справа. `_lit` — то же со светом гирлянд (рисуй после тёмной, прикладывая её) |
| `bg_factory_hall.png` (2880) | 2 | Цех: печи слева, стол с бумагами, длинный конвейер, бак глазури, мешки у стены, ворота к вокзалу справа, дверь склада слева, выход на площадь внизу |
| `bg_station.png` (2880) | 2 | Перрон: турникет и будка контролёра, урна, киоск с газетами, длинный экспресс вдоль перрона с дверью вагона, застывший пар паровоза, проход к фабрике слева |

**Важно для фонов:** на них **нарисованы опоры для жителей** — лавки, стойки, столики, ящики, — но **без жителей**.

## Пакет 10 — Башня, клетка, головоломки, реквизит (T24)

```
Task: [BG rules] One image per message.
1. bg_tower_mechanism.png — side-view background, landscape 3:2: the inside of a clock tower behind a giant clock
   face seen from behind (glowing, mirrored, no numbers), a huge brass clock mechanism on the wall with THREE
   clearly empty places outlined in dust (a big spring, a big gear, a pair of clock hands), a small wooden
   keeper's cabinet with a brass handle, a narrow gap at the bottom of the wall, a spiral staircase going down
   on the left. No characters.
2. close_gears.png — close-up 16:9 of an old brass gear-drive panel: a crank on the left, a round brass lock with
   an arrow on the right, a dark empty board with small pegs in the centre (keep the centre calm and empty).
3. prop_spare_gear_s.png, prop_spare_gear_m.png, prop_spare_gear_l.png — single brass gears, front view,
   transparent background, three sizes (radius ratio 1 : 2 : 3), same style.
4. prop_clock_box_s.png, prop_clock_box_m.png, prop_clock_box_l.png — wooden clock boxes, side view, transparent
   background, three sizes, the spitz dog could climb them like steps.
5. prop_cage_stopper.png — a small brass gear-shaped stopper pin, transparent background.
6. prop_shovel_in_drift.png — a snow shovel stuck upright in a big snowdrift, transparent background.
7. prop_bulb_red.png, prop_bulb_gold.png, prop_bulb_blue.png — old glass light bulbs with red, golden and icy-blue
   glass, transparent background.
8. bg_forest.png — side-view background 3:2: a dark snowy forest path lit by a soft star glow that splits into
   THREE paths: left, straight ahead into the depth, right. Not scary.
9. prop_branch_snowfall_sheet.png — 4 frames 4x1: snow falling off a fir branch, transparent background.
```

---

## Чек-лист

- [ ] Пакет 1 Ксюша и шпиц · [ ] 2 Часовня · [ ] 3 Площадь · [ ] 4 Света · [ ] 5 Ярмарка · [ ] 6 Фабрика
- [ ] 7 Вокзал и экспресс · [ ] 8 Сова · [ ] 9 Панорамы · [ ] 10 Башня и реквизит

Если у персонажа уже есть подходящий лист (например, `nika_idle_sheet` для стоящей Ники), новый лист заменяет его
только там, где спека §7.3 меняет позу. Старые листы не удаляй: код решит, какой показывать.
