# Позы и жесты пассажиров экспресса: 18 картинок для ChatGPT

> 23.12.2026. Репозиторий `lla1th/new_year_game`, **ветка `v0.0.3`** (в `master` части файлов ещё нет). Только читай, ничего не меняй.
> Все пути ниже — от `public/assets/img/`. Делай после задания 46: Громова рисуй по готовой картинке 46.1.

## Как работать
1. Иди по порядку от 47.1 до 47.18, вопросов не задавай, «ок» не жди. За один ответ сделай столько картинок, сколько сможешь.
2. Одна генерация — одна картинка: один персонаж, одна поза. Лист из нескольких поз не нужен.
3. Проверь её по строке «Следи». Не вышло — переделай, не больше двух раз.
4. После каждой пиши `47.N <имя файла> — готово` или `— готово, но: <что не вышло>`.
5. В конце ответа: `Дальше: 47.N <имя файла>`. На слово «дальше» продолжай с этого места.
6. Отдавай PNG в чате под именем из задания. Не открылся образец — не рисуй наугад: напиши, какой путь не открылся, и иди дальше.

## Зачем это
Пассажиры стоят в вагоне парами и болтают. Игра меняет спокойную позу на жесты, пока персонаж говорит. Поэтому все позы одного
персонажа должны совпадать, будто это кадры одного мультфильма: рост, толщина контура, цвета, одежда, место ног.

## Общее для 47.1–47.15
1024×1024, настоящий прозрачный фон, без тени на полу. Персонаж в полный рост, **вполоборота вправо**, ступни на одной линии у нижнего
края (отступ 40 px), рост одинаковый во всех его позах. Руки, крылья и хвост целиком в кадре.
```
Same character as in the reference image: identical face, colors, clothes, proportions and line weight. Hand-painted 2D cartoon for a
cozy winter fairy-tale adventure, 1930s animation charm, bold dark-brown ink outline, soft painted shading. Full body, standing,
three-quarter view facing RIGHT, feet on the same baseline.
POSE: <pose from the table>
FORBIDDEN: text, background, floor shadow, other characters, cropped limbs, new accessories.
```

| № | Файл | Образец | POSE |
|---|---|---|---|
| 47.1 | `samovarova_gesture_1.png` | `characters/samovarova_pour_sheet.webp` | throws both gloved hands up in alarm, mouth open, a puff of steam from under the cap |
| 47.2 | `samovarova_gesture_2.png` | тот же | wags one raised finger, other hand on her side, mouth open, scolding kindly |
| 47.3 | `fifa_gesture_1.png` | `characters/fifa_stand.png` | reaches one open paw forward, greedy excited smile, mouth open: "give it to me!" |
| 47.4 | `fifa_gesture_2.png` | тот же | both hands on hips, nose up, offended, mouth open |
| 47.5 | `beloper_stand.png` | `characters/beloper_tea_sheet.webp` | stands tall and proud, chest forward, wings folded, long tail folded behind, beak closed, no cup |
| 47.6 | `beloper_gesture_1.png` | 47.5 | one wing pressed to his chest, eyes half closed, beak open, dramatic |
| 47.7 | `beloper_gesture_2.png` | 47.5 | one wing swept wide to the side like an opera singer, beak wide open |
| 47.8 | `plombir_gesture_1.png` | `characters/plombir_fan_sheet.webp` | spreads both twig arms apart, puzzled, mouth open, panama hat on his head |
| 47.9 | `plombir_gesture_2.png` | тот же | holds his cheeks with both twig hands, embarrassed, mouth open, panama hat on his head |
| 47.10 | `ledenchik_stand.png` | `characters/ledenchik_sleep_sheet.webp` | awake, both eyes open, sly half-smile, arms relaxed at his sides |
| 47.11 | `ledenchik_gesture_1.png` | 47.10 | points forward with one finger, mouth open, eyes wide |
| 47.12 | `ledenchik_gesture_2.png` | 47.10 | hides both hands behind his back, looks away innocently, mouth open |
| 47.13 | `gromov_gesture_1.png` | готовая 46.1 `gromov_still.png` | one paw at the side of his mouth, whispering, leaning slightly forward, book under the other arm |
| 47.14 | `gromov_gesture_2.png` | готовая 46.1 `gromov_still.png` | raises one finger: "now comes the line", open book in the other paw |
| 47.15 | `lekha_gesture_1.png` | `characters/lekha_detective.webp` | waves a pencil high above her head, calling a friend over, mouth open, happy |

**Следи:** лицо и одежда как в образце; рост и линия ног одинаковые во всех позах персонажа; смотрит вправо; рот или клюв открыт в
каждом жесте.

## 47.16–47.18 Следы на столиках
1024×1024, прозрачный фон, без тени. Один предмет, вид чуть сверху, как на столе перед игроком, толстый тёмно-коричневый контур.

| № | Файл | Образец | Что нарисовать |
|---|---|---|---|
| 47.16 | `train_puddle.png` | `props/train_puddle.webp` | small flat puddle of melted snow, pale blue, two soft highlights |
| 47.17 | `train_cup.png` | `characters/beloper_tea_sheet.webp` (чашка в крыле) | the same porcelain cup on a saucer, tea left inside, no steam |
| 47.18 | `train_wrappers.png` | `props/train_wrappers.webp` | three crumpled candy wrappers: red, gold, green |

**Следи:** на картинках нет букв; лужица плоская; фантики пустые, конфет внутри нет.
