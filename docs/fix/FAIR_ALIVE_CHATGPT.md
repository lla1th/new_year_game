# Живая ярмарка: 7 картинок для ChatGPT

> 23.12.2026. Репозиторий `lla1th/new_year_game`, **ветка `v0.0.3`**. Только читай, ничего не меняй.
> Если файлы приложены к сообщению, бери их оттуда.

## Как работать
1. Иди от 49.1 до 49.7, вопросов не задавай, «ок» не жди. За один ответ сделай столько картинок, сколько сможешь.
2. Одна генерация — одна картинка. Проверь её по строке «Следи». Не вышло — переделай, не больше двух раз.
3. После каждой: `49.N <имя файла> — готово` или `— готово, но: <что не вышло>`. В конце ответа: `Дальше: 49.N <имя>`.
4. Отдавай PNG в чате под именем из задания, без уменьшения. Не открылся образец — не рисуй наугад, напиши путь.

## Общий блок — вставляй в каждый промпт вместо `[STYLE]`
```
STYLE: hand-painted 2D cartoon art for a cozy winter fairy-tale point-and-click adventure, 1930s cartoon charm. Lively dark-brown
ink outline of varying weight, soft painted shading in 2-3 tones, warm lantern light against blue night.
Match the manner of the attached references exactly.
AVOID: letters, numbers, user interface, photorealism, 3D render.
```
Правки фонов: тот же размер и кадр, что у исходника, непрозрачный PNG. Предметы и персонажи: настоящая прозрачность,
без тени на полу, без свечения вокруг, ничего не обрезано краем.

## 49.1 `bg_fair_entrance_empty.png` — карусель без лошадок (правка)
**Приложи:** `public/assets/img/backgrounds/fair_lit.webp`.
```
Edit the attached picture. Keep everything pixel-for-pixel the same: size, framing, outlines, colors, light, tents, garlands, arch.
Change only the carousel: remove the four horses and their four twisted golden poles with the round bases. Show the empty round
wooden platform and one thick central column, cream and gold with small mirrors and warm bulbs, going from the platform up under
the canopy. The canopy, its fringe, bulbs and the platform rim stay exactly as they are.
```
**Следи:** лошадок и шестов нет совсем; колонна ровно посередине карусели; крыша, бахрома и край платформы не сдвинулись.

## 49.2 `fair_horses.png` — четыре лошадки
Прозрачный фон, пропорции 2:1. **Приложи:** `public/assets/img/backgrounds/fair_lit.webp` (лошадки на карусели).
```
[STYLE]
SUBJECT: sprite sheet, one row, four equal cells, transparent background. In each cell one wooden carousel horse from the attached
picture, exact side view, galloping, facing RIGHT, on a vertical twisted golden pole that passes through the saddle. The pole is
straight, the same length in every cell, and rises well above the head and below the hooves. Cell 1 white horse with a red saddle,
cell 2 chestnut with a green saddle, cell 3 white with a blue mane and blue saddle, cell 4 golden with a red saddle. Same size and same
height in all cells, wide empty gaps between cells. No platform, no bases.
```
**Следи:** все смотрят вправо, одного размера и на одной высоте; шест торчит сверху и снизу; лошадки не касаются соседних ячеек.

## 49.3 `ksyusha_carousel_ride.png` — Ксюша и шпиц верхом
Прозрачный фон, квадрат. **Приложи:** готовую 49.2, `docs/refs/ksyusha_side_assembled.png`, `docs/refs/spitz_assembled.png`.
```
[STYLE]
SUBJECT: the same girl and the same small fluffy spitz dog from the references, riding ONE wooden carousel horse: the white horse with
the red saddle from the attached sheet, exact side view, facing RIGHT, on its golden pole. The girl sits in the saddle, one hand holds
the pole, she laughs. The spitz sits in front of her, held by her other arm, ears back in the wind, mouth open with joy. Her scarf flies
back to the left. Keep her face, hair, clothes and the dog's colors exactly as in the references. Transparent background.
```
**Следи:** лошадь та же, что в ячейке 1, и смотрит вправо; Ксюша и шпиц — те же герои; шест виден сверху и снизу.

## 49.4 `bg_fair_backyard_lit.png` — светлые задворки (правка)
**Приложи:** `public/assets/img/backgrounds/bg_fair_backyard_wire_t23.webp`, для света — `public/assets/img/backgrounds/fair_lit.webp`.
```
Edit the attached picture. Keep every object, outline and position exactly in place: the shed with the generator, the cable, the
striped tent with the open chest and hooks, the fence, the stage with the painted ghost, the arch. Same size and framing. Add light only:
warm round bulbs on strings from the shed to the tent and from the tent to the stage, lit lanterns on the fence posts, warm bulbs along
the stage arch and the front edge of the stage, warm light on the stage floor, curtains, tent and snow nearby. The sky stays night blue.
```
**Следи:** сундук, крючки, рубильник, кабель и сцена не сдвинулись; на сцене и перед ней пусто; людей нет.

## 49.5 `fair_puppets.png` — три куклы
Прозрачный фон, пропорции 3:1. **Приложи:** `public/assets/img/backgrounds/bg_fair_backyard_wire_t23.webp` (Дух на заднике).
```
[STYLE]
SUBJECT: sprite sheet, one row, three equal cells, transparent background. Three handmade wooden string puppets with visible joints, full
body, front view slightly turned to the middle, arms open, without strings. Cell 1: a small child puppet in a green coat and a red hat.
Cell 2: a white cloth ghost puppet like the one painted on the attached stage, with round black button eyes, holding a small golden clock;
funny and a little sad, not scary. Cell 3: Ded Moroz puppet, long blue coat with white fur, white beard, staff. Same height for all three,
feet or hem on one line, wide empty gaps between cells.
```
**Следи:** это куклы, а не живые; ниток нет — их нарисует игра; Дух похож на нарисованного на сцене.

## 49.6 `fair_kids_back.png` — зрители
Прозрачный фон, пропорции 2:1. **Приложи:** `docs/cutscenes/intro/i04_fair.png`, `docs/refs/ksyusha_back_assembled.png`.
```
[STYLE]
SUBJECT: three children sitting side by side on one low wooden bench, seen from BEHIND, watching a show in front of them. Winter coats,
knitted hats with pompoms, scarves: one red, one green, one yellow. One child raises a hand. Warm rim light from the front. No faces
visible. Transparent background.
```
**Следи:** все трое спиной к нам; лавочка целиком в кадре.

## 49.7 `fair_balloon_boy.png` — мальчик с шариком
Прозрачный фон, пропорции 2:3. **Приложи:** `docs/cutscenes/intro/i04_fair.png`, `public/assets/img/characters/orange_seller_idle.webp`.
```
[STYLE]
SUBJECT: a boy about seven years old, full body, standing, three-quarter view facing LEFT, looking up in delight. Blue coat, red knitted hat,
mittens. He holds the string of one round red balloon floating above his head. Same proportions, outline and face manner as the
attached fair character. Transparent background.
```
**Следи:** смотрит влево и вверх; шарик и верёвочка целиком в кадре; ноги видны полностью.
