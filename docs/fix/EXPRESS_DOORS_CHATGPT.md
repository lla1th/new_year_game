# Запертые купе экспресса: 12 картинок для ChatGPT

> 23.12.2026. Репозиторий `lla1th/new_year_game`, **ветка `v0.0.3`** (в `master` этих файлов ещё нет). Только читай, ничего не меняй.
> Все пути ниже — от `public/assets/img/`. В игре сейчас временные рисунки, твои заменят их под теми же именами.

## Как работать
1. Иди по порядку от 45.1 до 45.12, вопросов не задавай, «ок» не жди. За один ответ сделай столько картинок, сколько сможешь.
2. Одна генерация — одна картинка. Проверь её по строке «Следи». Не вышло — переделай, не больше двух раз.
3. После каждой пиши строку `45.N <имя файла> — готово` или `— готово, но: <что не вышло>`.
4. В конце ответа: `Дальше: 45.N <имя файла>`. На слово «дальше» продолжай с этого места.
5. Отдавай PNG в чате под именем из таблицы. Не открылся образец — не рисуй наугад: напиши, какой путь не открылся, и иди дальше.

## Предметы (45.1–45.9)
**Образец манеры:** `items/inventory/item_gift_bell.webp`. **Образец формы:** `items/inventory/<то же имя>.webp`.
Размер 1024×1024, настоящий прозрачный фон, без шахматки.

```
STYLE: hand-painted 2D cartoon item for a cozy winter fairy-tale adventure. Bold dark-brown ink outline of even weight, soft
painted shading in 2-3 tones, warm light. One object, centered, fills 85% of the frame, readable at 64 px.
FORBIDDEN: text, letters, background, floor shadow, hands, extra objects.
SUBJECT: <строка из таблицы>
```

| № | Файл | SUBJECT |
|---|---|---|
| 45.1 | `item_bucket.png` | small tin bucket with a red cross on the side, empty, arched handle |
| 45.2 | `item_bucket_snow.png` | THE SAME bucket as 45.1, heaped with fluffy white snow |
| 45.3 | `item_bucket_water.png` | THE SAME bucket as 45.1, full of clear melt water, one tiny piece of carrot floating |
| 45.4 | `item_peacock_key.png` | ornate golden key, its bow shaped like an open peacock tail |
| 45.5 | `item_heater.png` | red rubber hot-water bottle in a knitted zigzag cover, a little steam |
| 45.6 | `item_feather.png` | one elegant white peacock feather with a pale golden eye |
| 45.7 | `item_icicle.png` | long smooth icicle, curved at the top like a cane |
| 45.8 | `item_cane.png` | red-and-white striped candy cane with a green bow, same curve as the icicle |
| 45.9 | `item_candy_key.png` | key licked out of red-and-white striped candy, heart-shaped bow, two teeth, glossy |

**Следи:** 45.2 и 45.3 — правка 45.1: ведёрко то же самое, меняется только содержимое. Сосулька и трость похожи
силуэтом, на этом держится шутка.

## Закрытые двери (45.10–45.12)
Это **правка** временного рисунка. Дверь стоит прямо, без перспективы. Силуэт, пропорции и скруглённый верх — как у образца,
дерево и золотые рамки — как у дверей на фоне. Дверь заполняет кадр целиком, вне её силуэта — настоящая прозрачность.
Дверного косяка, стены и пола на картинке нет.

| № | Файл | Образец | Дверь на фоне | Пропорции | Что на двери |
|---|---|---|---|---|---|
| 45.10 | `train_door_peacock_closed.png` | `props/train_door_peacock_closed.webp` | `backgrounds/bg_train_corridor_rear.webp`, первая слева | 143:319 | кремовая табличка на золотом шнуре, надпись «Маркиз не принимает» |
| 45.11 | `train_door_plombir_closed.png` | `props/train_door_plombir_closed.webp` | `backgrounds/bg_train_corridor_rear.webp`, вторая слева | 167:319 | ручка и замок в толстом прозрачном льду, сосульки сверху, снег у порога; надписей нет |
| 45.12 | `train_door_fifa_closed.png` | `props/train_door_fifa_closed.webp` | `backgrounds/bg_train_corridor_t23.webp`, третья слева | 152:317 | золотой навесной замок и розовая записка, надпись «В поезде ВОРЫ!» |

Высота каждой двери — не меньше 1200 px.

**Следи:** русские буквы без ошибок; кроме двух надписей, текста нигде нет; пропорции двери совпадают с таблицей.
