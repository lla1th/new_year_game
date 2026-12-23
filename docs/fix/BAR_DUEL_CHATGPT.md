# Мини-игра «Ворчливая кружка»: 9 картинок и 7 листов анимации для ChatGPT

> Делать после бара. Приложить: `docs/prompts/layouts/bar/refs/duel/` (2 файла) и готовые `bg_bar_t23.png`, `hmurych_idle.png`.
> Позы 52.2–52.8 потом собираются в один лист `duel_hmurych.webp` (`docs/fix/BAR_DUEL_ASSETS.md`).
> Промпт целиком копируется одним сообщением.

```text
Нарисуй 9 картинок для мини-игры «Ворчливая кружка»: игрок следит за барменом-барсуком и по его позе решает, хитрить или нет. Одна генерация — одна картинка. Иди по порядку, вопросов не задавай, «ок» не жди. После каждой напиши её номер и имя файла. Проверь по строке «Следи», при ошибке переделай, но не больше двух раз. Если за один ответ всё не поместилось, закончи строкой «Дальше: 52.N».

Приложены 4 образца:
1_layout — расположение на фоне, черновик. 2_poses — черновик семи поз слева направо, бери только смысл позы.
bg_bar_t23 — готовый фон бара: те же дерево, бутылки, свет и цвета. hmurych_idle — готовый бармен: точный облик и манера.

СТИЛЬ для всех картинок: hand-painted 2D cartoon art for a cozy winter fairy-tale adventure game. Lively dark-brown ink outline of varying weight, rich painted texture, soft shading, warm lantern light. Match bg_bar_t23 and hmurych_idle exactly. AVOID: letters, numbers, UI, photorealism, 3D render, watermark.

52.1 duel_bg.png — фон, 16:9, непрозрачный
Close front view of the bar counter from bg_bar_t23, seen from a customer's seat. Upper part: shelves with mismatched bottles, blank labels, slightly dim and soft. Lower part: the wide wooden counter front with simple panels. No characters. The counter top is empty in the middle, two small mugs stand left of centre.
Следи: столешница — ровная полоса на высоте 62–68%; нижняя треть спокойная, на ней будут кнопки; слева и справа вверху нет ярких деталей, там будут шкалы.

ОБЩЕЕ ДЛЯ ПОЗ 52.2–52.8: 1024×1024, настоящий прозрачный фон, без тени и свечения. The same badger bartender as in hmurych_idle, waist-up: same fur, stripes, eyebrows, plum waistcoat, cream shirt. Identical scale and position in every picture: body centred, top of the head at 8% of the height, body cut by a straight horizontal line exactly at the bottom edge. Only the pose and face change. Strong, exaggerated silhouettes, readable at phone size.

52.2 duel_1_polish.png
He polishes a wooden mug with a white cloth, holding it up at chest level; head slightly turned, eyes looking sideways at a shelf, bored.

52.3 duel_2_sniff.png
He leans forward, nose raised, nostrils wide, sniffing suspiciously; one eyebrow up, eyes narrowed; small puffs of air by the nose; both paws pressed on the counter, no mug.

52.4 duel_3_yawn.png
A huge yawn: mouth wide open, eyes squeezed shut, head tilted back, one paw raised near the mouth, the other arm stretching out.

52.5 duel_4_away.png
Seen from behind: back of the head with a white stripe, back of the waistcoat, one arm reaching up to a shelf. The face is not visible.

52.6 duel_5_watch.png
He stares straight at the viewer, eyes round and wide, eyebrows low, arms crossed. He has noticed everything.

52.7 duel_6_asleep.png
Dozing: head dropped onto his chest, eyes closed, relaxed mouth, a small bubble at the nose, shoulders slumped.

52.8 duel_7_won.png
Softened at last: cheek resting on one paw, dreamy warm smile, rosy cheeks, eyes half closed, eyebrows lifted, a little nostalgic.

Следи за позами 52.2–52.8: размер и место фигуры везде одинаковые, жилетка не меняется. Поставь 52.2, 52.3 и 52.4 рядом: их должно быть невозможно перепутать даже в размере 150 пикселей.

52.9 duel_mug.png — 1024×1024, прозрачный фон
One wooden mug with two dark metal hoops, handle on the right, filled with a green-amber herbal brew with a sprig of wormwood and light steam. Front view, slightly from above, fills most of the frame.
Следи: ручка справа, донышко ровное, пар не обрезан.
```

## Анимация — второе сообщение в тот же чат

> Отправить, когда готовы картинки первого сообщения: они служат образцами.

```text
Теперь оживи позы бармена: нарисуй 7 листов анимации. Образец для каждого листа — готовая картинка этой позы из нашего чата (52.2–52.8). Одна генерация — один лист. Иди по порядку, вопросов не задавай. Стиль тот же.

ОБЩЕЕ ДЛЯ ЛИСТОВ: 1024×1024, sprite sheet, 2 columns × 2 rows, four equal cells, real transparent background, no grid lines, no numbers. Frame order: top left, top right, bottom left, bottom right. The SAME badger in every cell: identical size, outline, colours, clothes and position; the straight waist cut stays on the same line in every cell. Change ONLY what is described, everything else is a copy of frame 1. Empty gap between cells, nothing crosses a cell border.

52.10 duel_1_polish_sheet.png — петля
1: base pose. 2: the cloth paw moves to the left side of the mug. 3: the paw moves to the right side. 4: the paw at the top rim, eyes look even further aside.

52.11 duel_2_sniff_sheet.png — петля
1: base pose. 2: nostrils wide, nose slightly higher. 3: nose turned a little to the left, a puff of air. 4: nose turned a little to the right, eyes narrower.

52.12 duel_3_yawn_sheet.png — по порядку, один раз
1: mouth just opening, eyelids heavy. 2: mouth half open, eyes closed. 3: the full huge yawn from the reference. 4: mouth closing, a sleepy tear in one eye.

52.13 duel_4_away_sheet.png — петля, вид со спины
1: base pose. 2: the raised arm moves a little to the left. 3: the raised arm moves a little to the right. 4: he scratches the back of his head with the other paw.

52.14 duel_5_watch_sheet.png — петля
1: base stare. 2: eyes look slightly left. 3: eyes look slightly right. 4: one eyebrow goes up, eyes narrow.

52.15 duel_6_asleep_sheet.png — петля
1: small nose bubble. 2: medium bubble, shoulders slightly up. 3: big bubble, shoulders up. 4: medium bubble, head a little lower.

52.16 duel_7_won_sheet.png — петля
1: base pose. 2: eyes closed, smile a little wider. 3: head tilted slightly more onto the paw, a deep sigh. 4: eyes half open, looking up dreamily.

Следи за всеми листами: ровно 4 кадра; фигура одного размера и на одном месте в каждой клетке; срез по поясу на одной высоте; отличается только описанное движение; уши, лапы и пузырь не обрезаны.
```
