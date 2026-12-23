# Бар «Без пяти»: 8 картинок для ChatGPT

> 23.12.2026. Репозиторий `lla1th/new_year_game`, ветка `v0.0.3`. Только читай, ничего не меняй.

## Как работать
1. Иди от 50.1 до 50.8, «ок» не жди. Одна генерация — одна картинка, не вышло по строке «Следи» — переделай, не больше двух раз.
2. После каждой: `50.N <имя файла> — готово` или `— готово, но: <что не вышло>`. Отдавай PNG под именем из задания.
3. Героев рисуй точно по описанию. Это собственные персонажи игры: не делай их похожими на героев чужих мультфильмов.

## Общий блок вместо `[STYLE]`
```
STYLE: hand-painted 2D cartoon art for a cozy winter fairy-tale point-and-click adventure. Lively dark-brown ink outline of
varying weight, soft painted shading in 2-3 tones, warm lantern light. Match the manner of the attached references exactly.
Original characters only. AVOID: letters, numbers, user interface, photorealism, 3D render.
```

## 50.1 `bg_bar_t23.png` — фон, 16:9, непрозрачный
**Приложи:** `docs/prompts/layouts/bar/bar.png` (места предметов), `public/assets/img/backgrounds/bg_train_dining_t23.webp` (манера).
```
[STYLE]
SUBJECT: interior of a small grumpy cellar bar, straight front view, empty of characters. Follow the layout image for positions:
teal arched door with a round window on the left; a wooden sign with a crossed-out fir tree; a long wooden counter in the centre
with a clear, empty top; shelves of mismatched bottles behind it; a round wall clock showing five minutes to twelve; a big stone
punch stove with glowing coals on the right; two teal hanging lamps. Dark wood panels, plank floor, calm and empty.
No garlands, no fir trees, no festive decorations at all.
```
**Следи:** верх стойки на 56% высоты, низ на 78%, пол свободен; часы без цифр показывают без пяти двенадцать.

## 50.2 `hmurych_idle.png` — бармен, прозрачный фон, по пояс
**Приложи:** `public/assets/img/characters/hmurych_idle.webp` (поза и облик).
```
[STYLE]
SUBJECT: a stout old badger bartender, waist-up, facing the viewer. White face with two dark stripes over the eyes, small round
ears, heavy pale eyebrows, tired bags under the eyes, downturned mouth, grey fur, plum-purple waistcoat with brass buttons over a
cream shirt. He wipes a wooden mug with a cloth. The figure is cut by a straight horizontal line at the waist.
```
**Следи:** нижний срез ровный (встанет на край стойки); 400×440 или крупнее в той же пропорции.

## 50.3 `shkoda_idle.png` — саламандра, прозрачный фон
**Приложи:** `public/assets/img/characters/shkoda_idle.webp`.
```
[STYLE]
SUBJECT: a small mischievous fire salamander sitting upright: smooth maroon skin with yellow spots, flat wide head, no ears,
bulging yellow eyes with vertical pupils, wide toothless grin, orange tongue, pale orange belly, short legs, long curled tail.
She holds a round cardboard coaster with a bite taken out of it.
```

## 50.4 `folga_idle.png` — ёлочный орех, прозрачный фон
**Приложи:** `public/assets/img/characters/folga_idle.webp`.
```
[STYLE]
SUBJECT: an elderly talking Christmas ornament: a walnut wrapped in crumpled gold foil with a small metal hanging loop on top,
sage-green polka-dot headscarf, lilac round glasses, thin wire arms and legs, lilac shoes. She sits on a tall round red bar
stool and raises a small cup. The stool legs stand on one line at the bottom edge.
```

## 50.5–50.7 `portrait_hmurych.png`, `portrait_shkoda.png`, `portrait_folga.png` — портреты 1:1
**Приложи:** готовую фигуру и `public/assets/img/portraits/portrait_minutkin.png` (кадрировка и фон). `[STYLE]` + head and shoulders of the attached character.

## 50.8 `prop_bar_coaster.png` — подставка, прозрачный фон
`[STYLE]` + a round cardboard beer coaster lying flat, seen at a low angle, with a crossed-out green fir tree and a red rim. No letters.
