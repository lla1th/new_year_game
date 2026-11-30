# ART BIBLE — рисовка и задание на графику для ChatGPT

> Версия 2.6 (30.11.2026): куклы отменены полностью, все персонажи — листы кадров; панорамы; задачи T22–T24.
> Версия 2.5 (29.11.2026). Заменяет `docs/archive/ART_BIBLE.md` и `docs/archive/ASSET_REQUIREMENTS.md`.
> Статусы: **[APPROVED]** — решил автор; **[PROPOSED]** — предложение Claude.
> Картинки делает ChatGPT по этому файлу [APPROVED]. Анимирует **код игры** (§3, §4) [PROPOSED].
> Файл целиком загружается в ChatGPT как техническое задание: часть 0 — инструкция для него.

---

## Часть 0. Инструкция для ChatGPT — строгий порядок работы (прочитай первой)

**Роль.** Ты — художник браузерной point-and-click игры «Операция: Новый год» (подарок на Новый год).
**Цель.** Нарисовать всю графику игры в **одном стиле**, по задачам части 5, **ровно по этой спецификации**.
**Сейчас (30.11):** задачи **T22 → T23 → T24** (T01–T21 уже сделаны).

### 0.1 Обязательные эталоны
- **ЭТАЛОНЫ СТИЛЯ (главные)** — скриншоты квестов в `docs/refs/`: `PREVIEW_SCREENSHOT7_493907.png`, `images.jpg`
  (Deponia), `4d8bd55d4c61865f_1200xH.jpg`, `darkestville-castle-screenshot-file-c4eb7ea2.jpg.webp` (Darkestville Castle).
  **Вся** графика — и фоны, и персонажи — рисуется в этой манере, **ближе к Deponia**. Бери из них линию, покраску,
  проработку, пропорции персонажей, слои глубины. **Не копируй** конкретные места, предметы и персонажей этих игр.
- **ЭТАЛОН ВНЕШНОСТИ КСЮШИ** — `docs/refs/ksyusha_style_ref.png`. Это **только кто она**: волнистые медно-рыжие волосы,
  шапка с кошачьими ушками, розово-красный шарф, тёмно-коричневый пуховик, широкие серые джинсы, кеды, жемчужный чокер,
  карие глаза, добрая улыбка. **Стиль этой картинки (плоская «наклейка») не повторять.** Дизайн Ксюши можно
  дорабатывать под стиль мира, сохраняя узнаваемость (§1.6). [APPROVED 28.11]
- Позже к эталонам добавятся листы персонажей и фон площади (помечены «→ ЭТАЛОН» в задачах). С этого момента
  утверждённый лист персонажа главнее `ksyusha_style_ref.png`.

### 0.2 План работы (строго)
1. Задачи выполняются **только по порядку** (сейчас T22 → T23 → T24). Ничего не пропускай, не меняй порядок, не делай
   несколько задач сразу.
2. Внутри задачи рисуй **по одной картинке**. Промпт каждой картинки = набор **[CHAR]** или **[BG]** (§1.3–1.4) + текст задачи.
3. После каждой картинки пройди **самопроверку** (§0.3). Хоть один пункт не выполнен → переделай, прежде чем идти дальше.
4. Когда все картинки задачи готовы, отчитайся **в формате §0.4** и **сразу начинай следующую задачу**.
5. Если автор пишет «переделай …», выполни это **до** продолжения.
6. **Не придумывай** того, чего нет в задаче: новых персонажей, предметов, надписей, деталей одежды. Сомневаешься —
   спроси автора одним коротким вопросом и жди ответа.
7. **Не меняй дизайн** уже утверждённых персонажей: одежда, цвета, причёска, пропорции — как на эталоне, всегда.

### 0.3 Самопроверка каждой картинки (все пункты — «да»)
- [ ] Стиль как у эталонов-скриншотов: живая тушевая линия, расписанные мягкие тени, общий ночной свет; персонаж нарисован той же рукой, что фон.
- [ ] Нет текста, букв, цифр (кроме циферблата там, где это сказано), подписей, логотипов, водяных знаков.
- [ ] Персонаж / деталь / предмет — на **прозрачном** фоне (или ровный светло-серый, если прозрачность недоступна).
- [ ] На фоне сцены **нет персонажей** и нет предметов, которые в задаче вынесены отдельно.
- [ ] Ракурс и поза как в задаче (персонажи — **3/4 вправо**, если не сказано иное).
- [ ] Цвета персонажа совпадают с его палитрой (§1.5).
- [ ] Ничего из списка AVOID (§1.4).
- [ ] Имя файла точно как в задаче.

### 0.4 Формат отчёта после задачи
```
Задача Txx готова.
| Файл | Что на картинке | Самопроверка |
| ksyusha_head.png | голова Ксюши, 3/4 вправо | 8/8 |
Перехожу к Tyy.
```

### 0.5 Доступ к репозиторию
Если у тебя есть доступ к репозиторию игры, **сначала изучи** (только читать, ничего не менять):
- `docs/ART_BIBLE.md` — этот файл, главное задание;
- `docs/refs/ksyusha_style_ref.png` — эталон стиля и героини;
- для понимания мира и персонажей: `docs/VISION.md`, `docs/CHARACTERS.md`, `docs/WORLD_MAP.md`.

Задание берёшь **только из этого файла**. Остальные документы — для контекста; если они в чём-то расходятся с этим
файлом, прав этот файл. Папку `docs/archive/` не читай: там устаревшая концепция.

### 0.6 Файлы и лимиты
- Если умеешь работать с файлами (Python), **нарезай листы деталей на отдельные PNG с прозрачным фоном** и отдавай их
  с именами из задачи. Не умеешь — отдай лист целиком, автор нарежет сам.
- **Для автора:** у ChatGPT есть лимит картинок, поэтому работа займёт несколько чатов. В новом чате загрузи этот файл
  и все готовые ЭТАЛОНЫ и напиши: «Продолжай с задачи Txx. Соблюдай Часть 0». Отмечай готовое в чек-листе (часть 6).

---

## Часть 1. Стиль — спецификация

### 1.1 Суть [APPROVED 28.11: «больше как в Deponia», персонаж — часть мира, но выделяется видом]
**Один стиль на всё: расписанный вручную европейский мультяшный квест, ближе к Deponia.** Персонажи и фоны нарисованы
одним художником, одной линией и одной покраской, поэтому персонаж выглядит **частью мира**, а не наклейкой поверх.
Выделяется он **силуэтом, цветом и контрастом**, а не другим стилем рисования.

| Параметр | Как должно быть |
|---|---|
| **Контур** | Тёмный тушевой (`#1E0F08`), **живой, с переменной толщиной**: толще на внешнем силуэте и в тенях, тоньше внутри. У персонажей контур чуть толще, чем у фона |
| **Покраска** | **Расписано**: мягкие объёмные тени в 2–3 тона с плавным переходом, лёгкая фактура кисти, тёплые блики. Как у персонажей и фонов Deponia |
| **Свет** | Общий для всего мира: ночь, холодный синий заполняющий свет + тёплый янтарный от окон и фонарей. На персонажах **основной свет сверху-спереди** (не сбоку: персонажей будут зеркалить), плюс тёплый контровой свет (rim light) по краю силуэта |
| **Пропорции людей** | Мультяшные, вытянутые, как в Deponia: голова ≈ 1/5–1/6 роста, длинные ноги, выразительные кисти и стопы, утрированные, но симпатичные черты. Не чиби, не аниме |
| **Лица** | Выразительные: большие глаза с бликами, подвижные брови, крупная мимика. Эмоции читаются издалека |
| **Звери и жители** | Тот же стиль: характерные, смешные, утрированные силуэты (длинные, круглые, кривые), не страшные |
| **Фоны** | Много уютных деталей, кривая «пряничная» архитектура, 3–4 плана глубины (передний план, основа, дальний план, небо). Цвета **чуть приглушённее и темнее**, чем на персонажах |
| **Настроение** | Уютно, смешно, сказочно, никогда не жутко [APPROVED] |

### 1.2 Камера и композиция [PROPOSED]
- **Вид сбоку с лёгкой перспективой**, как в Deponia и Darkestville Castle (не изометрия).
- Пол, по которому ходит Ксюша, — нижние ~40% кадра; здания и горизонт — середина; небо — верх.
- Нижние ~15% кадра — без важных деталей (там интерфейс).
- На фоне **нет персонажей** и **нет предметов, которые берут или которые двигаются**: их рисуем отдельно (часть 4).

### 1.3 STYLE — вставлять в начало каждого промпта
Стиль один, но блоков два: общий (**STYLE**) и добавка по типу картинки (**CHAR** или **BG**).
- **[CHAR]** = `STYLE` + `CHAR` + `AVOID` + `AVOID_CHAR` — персонажи, детали кукол, головы, портреты, иконки предметов, интерфейс.
- **[BG]** = `STYLE` + `BG` + `AVOID` + `AVOID_BG` — фоны, передний план, крупные планы, предметы сцены (`anim_*`, `prop_*`).

```
STYLE: hand-painted 2D European cartoon point-and-click adventure game art, very close to the look of the attached
reference screenshots. Lively dark ink outlines with varying line weight, soft painted shading in 2-3 tones with
smooth transitions, subtle brush texture, warm saturated colors. Night lighting shared by the whole world: cool blue
ambient light plus warm amber light from windows and lanterns. Cozy, magical, funny winter night in a small
New Year fairy-tale town. Original designs only.
```

```
CHAR: a cartoon character drawn by the same artist as the background references, so it belongs to that world:
same ink line, same painted shading, same lighting. Elongated cartoon proportions (head about 1/5 of the height),
expressive big eyes, exaggerated but likable features, strong readable silhouette. Main light from the top-front,
a warm rim light on the edges. The character stands out from the background by silhouette, saturated signature
colors and value contrast, not by a different drawing style. Transparent background, no ground shadow.
```

```
BG: point-and-click adventure game background, side view with slight perspective, landscape 3:2, no characters.
Whimsical crooked fairy-tale architecture with bulging rounded shapes, lots of cozy small details (garlands,
lanterns, signs without text, snow caps), clear depth layers: foreground framing objects, main walkable floor in the
lower 40%, background, sky. Slightly more muted and darker than the characters so they stand out on top.
```

### 1.4 AVOID — вставлять после STYLE
```
AVOID: photorealism, 3D render, CGI, anime / manga style, flat vector or sticker look, children's picture-book
flatness, copying places, objects or characters from existing games, horror, creepy or scary elements, gloomy
gritty mood, text, letters, numbers (except clock faces when asked), readable signs, logos, captions, speech bubbles,
signatures, watermarks, frames or borders.
```

```
AVOID_CHAR: chibi with a giant head, realistic anatomy, uniform sticker-like outline, white outline around the
character, flat colors without shading, light coming from the side, extra fingers or limbs, deformed hands,
cast shadows under the character, background scenery behind isolated characters or parts, multiple characters when
one is asked, changing an approved character's outfit, hairstyle or colors.
```

```
AVOID_BG: people, animals or any characters, empty or plain scenes, extreme fisheye distortion, isometric view,
top-down view, important details in the bottom 15% of the image, blocking the walkable floor with objects.
```

**Чего ещё нельзя (на русском — для самопроверки):**
- ❌ Менять одежду, причёску, цвета утверждённого персонажа, даже «для красоты».
- ❌ Добавлять надписи на вывески, газеты, билеты, циферблаты (кроме тех, где задача разрешает цифры).
- ❌ Рисовать персонажей на фонах и фон за персонажами.
- ❌ Рисовать тени под персонажем на прозрачном фоне (тень добавит код).
- ❌ Рисовать замёрзших персонажей отдельно (иней накладывает код, §4.3).
- ❌ Обрезать персонажа или деталь краем картинки: вокруг всегда пустое поле.
- ❌ Делать «страшно»: даже тёмный лес и пещера — уютные и красивые.

### 1.5 Палитры [Ксюша — по эталону внешности, оттенки можно подстроить под мир; остальное PROPOSED]

**Ксюша** (сняты с эталона, приблизительно):

| Деталь | Цвет | Тень |
|---|---|---|
| Волосы — длинные **волнистые** медно-рыжие | `#C95B3B` | `#893B20` |
| Кожа | `#F6CBA9` | `#D4A183` |
| Шапка с кошачьими ушками, куртка-пуховик | тёмно-коричневый `#4A332C` | `#2E1A12` |
| Шарф с бахромой | розово-красный, как на эталоне | на тон темнее |
| Джинсы широкие, подвёрнутые | серый `#8F7D78` | `#797174` |
| Кеды | кремовые `#F3E3CB` | на тон темнее |
| Контур | `#1E0F08` | — |

**Мир:** ночной синий `#1E2A4A` · тени `#3B5378` · тёплые окна `#F2A541` · праздничный красный `#B8323C` ·
хвоя `#2F6B4F` · золото `#D4A537` · снег `#F3E9D2` · иней `#BFE3F2`.

---

### 1.6 Как персонаж становится частью мира, но выделяется (как в Deponia) [PROPOSED]

**Частью мира его делает общее:**
1. **Одна рука:** у персонажа та же тушевая линия и та же покраска, что у фона. Никаких «наклеек» и белой обводки.
2. **Один свет:** холодный синий заполняющий + тёплый янтарный; на персонаже тёплый контровой свет, будто от окон.
3. **Общая палитра:** цвета персонажа взяты из палитры мира, только **насыщеннее**.
4. **Масштаб:** Ксюша ≈ 1/3 высоты экрана, жители — по росту относительно неё; двери и окна на фонах под этот масштаб.
5. **Код дотягивает остальное:** мягкая тень-эллипс под ногами, лёгкое тонирование персонажа под свет сцены (теплее
   у костра, синее в лесу), один и тот же лёгкий фильтр зерна на всём кадре.

**Выделяет его своё:**
1. **Силуэт:** у каждого героя узнаваемая форма даже чёрным пятном (у Ксюши — шапка с ушками, грива волос, шарф с бахромой).
2. **Фирменные цвета**, которых мало на фоне: у Ксюши медно-рыжий + розово-красный; на фонах эти цвета не
   использовать крупными пятнами.
3. **Контраст по светлоте:** фон держит средние тона, у персонажа самые светлые блики и самые тёмные тени кадра.
4. **Чистая зона за дорожкой:** там, где ходят персонажи, фон спокойнее и с меньшим числом мелких деталей; насыщенные
   детали — по краям и на переднем плане.

### 1.7 Ксюша: что сохраняем, что можно менять [APPROVED 28.11: дизайн не окончательный, можно доработать под стиль]

| Обязательно сохранить (узнаваемость) | Можно менять под стиль мира |
|---|---|
| Длинные волнистые медно-рыжие волосы | Пропорции (вытянуть под Deponia), форму головы, рисунок глаз |
| Шапка с кошачьими ушками | Фактуру и крой пуховика, длину шарфа, складки |
| Розово-красный шарф с бахромой | Детали: значки, варежки, сумка через плечо |
| Тёмно-коричневый пуховик, широкие серые джинсы, светлые кеды | Оттенки в пределах палитры мира |
| Жемчужный чокер, карие глаза, добрая ироничная улыбка | Позу, мимику, «характерность» силуэта |

### 1.8 Дизайны персонажей по сюжету [APPROVED 29.11: дизайн исходит из сюжета; детали — PROPOSED]

Правило: **внешность рассказывает историю персонажа**. Каждый узнаётся по силуэту и одной-двум «фишкам».
В последней колонке — позы и головы, нарисованные для прежней куклы; теперь это образцы для кадров (сколько кадров кому — §3.3).

| Персонаж | Кто он в истории | Якоря дизайна (силуэт, фишки, цвета) | Позы / головы |
|---|---|---|---|
| **Ксюша** | Героиня, больше всех верит в чудо | Утверждённый лист `ref_ksyusha_sheet.webp` | кадры — §3.3, T17–T18 |
| **Шпиц** | Хранитель Часов, паникёр; Улитка зовёт его «Замарашка» | Рыжий пушистый шар на коротких лапках, хвост бубликом; **шерсть чуть взъерошена, на боку пятнышко сажи** («Замарашка»); красная шапочка хранителя с золотым бубенчиком | головы: обычная, моргает, паника, счастье, чих, **лай**; позы: прячется под диваном, в урне (торчит хвост) |
| **Мудрая улитка** | Часовщица; говорит загадками, всё знает; **курит кальян, как Гусеница из «Алисы»** [APPROVED 29.11] | Раковина — латунный циферблат; лупа часовщика на глазу; **сидит на большой шестерёнке, как на грибе**, и курит **маленький латунный кальян, собранный из часовых деталей**; хитрая полуулыбка, прищур; **дым выходит фигурами-загадками** | тело на шестерёнке + головы: обычная, моргает, говорит, **затяжка** (щёки надуты), **выдох дыма**; спрайты дыма (§T07) |
| **Василиса** | Дворовая кошка, которую никто не любил; хотела стать важной | Худенькая серо-коричневая табби, **надорванное ухо**, свалявшаяся шерсть на боку, жёлто-зелёные глаза, осуждающий взгляд, за которым одиночество. Никакого ошейника — она ничья | см. T13; плюс `vasilisa_kitten_drawing.png` — её детский рисунок себя-котёнка у закрытой двери (для пещеры) |
| **Тик, Так и Маятник** | Озорные части механизма; захлопывают клетку | Тик и Так — две шестерёнки-близнецы с хитрыми рожицами (у одного зуб выщерблен, чтобы различать); Маятник — длинный и важный, с усами | каждый: обычный, говорит, **испуган** (от лая шпица) |
| **Ника** | Хозяйка ярмарки, тревожница | Фартук с чашками какао поверх пальто, варежки, термос; **приподнятые «домиком» брови**, из кармана торчит длинный свёрнутый список «что может пойти не так» | кукла-подруга; головы: обычная, моргает, говорит, тревога |
| **Лёха** | Хозяйка пряничной фабрики | Уверенная поза, засученные рукава, мука на щеках, бандана; **связка ключей на поясе** (хозяйка), скалка | кукла-подруга; головы: обычная, моргает, говорит, «боевая» |
| **Света** | Украшает ёлку; уронила звезду | Шарф из мишуры, сумка с игрушками, бант на запястье, **гирлянда через плечо как пулемётная лента**; стильная, перфекционистка | кукла-подруга; головы: обычная, моргает, говорит, восторг |
| **Кондитер** | Главный помощник Лёхи; вечно занят, ничего не замечает | Пухлый, высокий колпак, фартук; **карандаш за ухом, ворох бумажек в руках, взгляд всегда в бумаги** | тело + головы: обычная, говорит, **растерян**, растроган |
| **Пряня** | Пряничный работник; обижен, что его ни разу не поздравили | Пряничный человечек с глазурью, **на груди глазурью нарисован грустный значок**; держит вентиль | позы: **бастует** (сидит на мешке, обнимает вентиль), **счастлив с рулём** (финал); головы: обида, говорит, слёзы счастья |
| **Мармеладыч** | Желейный мастер, трусишка | Полупрозрачный зелёный, дрожит, комбинезон | тело + головы: дрожит, говорит, спокоен (после какао) |
| **Снеговик Морковкин** | Стесняется: вместо носа лампочка | Классический снеговик в шапке-ведре, лопата | головы: **с лампочкой-носом** (смущён), **с пробкой-носом** (гордится) |
| **Сова-бабушка** | Сторож ворот; подкармливала котёнка Василису | Очки, вязаная шаль, спицы с недовязанным шарфом, глуховата; **на шали — маленький вязаный котёнок-брошка** (намёк на Василису) | головы: спит, обычная, «ОРИТЕ!» (крыло у уха), добрая улыбка |
| **Брюзгин** | Одинокий ворчун, «жертва» | Твидовый костюм, кустистые брови, беруши, **большое красное пятно кетчупа на рубашке**, цепочка часов | позы: **замерший у окна** (иней — код), **оттаявший, с охапкой подарков**; головы: ворчит, растроган |
| **Самоварова** | Проводница-самовар | Латунный самовар, фуражка, пар из макушки, белые перчатки | тело + головы: обычная, говорит, «кипит» |
| **Фифа** | Обезьянка, любит блестящее, врёт по мелочи | Шляпка, увешанная блестяшками; хитрые глаза | головы: хитрит, говорит, **виновато извиняется** |
| **Маркиз Белопер** | Надменный белый павлин | Белоснежный распущенный хвост, монокль, шейный платок; голова всегда задрана; своя внешность | позы: обычная, **хвост веером**; головы: надменен, говорит, оскорблён |
| **Пломбир** | Снеговик-турист | Панамка, фотоаппарат, чуть подтаял от волнения | тело + головы |
| **Леденчик** | Мальчик-леденец, хулиган | Голова — круглый полосатый леденец, тело-палочка, липкие пальцы | тело + головы: «сплю» (один глаз подглядывает), говорит |
| **Морж-контролёр** | Замёрз у турникета | Форма, фуражка, усы-бивни | одна поза (замёрзший — иней кодом) |
| **Продавец тира, Блеск, Сплетников, ворона** | Жители для юмора | см. T08–T09 | тело + головы: обычная, говорит |
| **Тень «М.»** | Тайный помощник; **никогда не показан ясно** | Высокий тонкий силуэт в длинном пальто, **без лица и деталей**, полупрозрачная тёмно-синяя тень | `m_shadow.png` (стоит), `m_shadow_peek.png` (выглядывает из-за угла); в игру идёт только силуэт |
| **«Дух» (Василиса в костюме)** | Для рисунков-показаний свидетелей | Маленький силуэт в балахоне с бахромой, хвост, мешок | `spirit_small_silhouette.png` |

## Часть 2. Технические требования

| Тип | Размер | Формат | Правило |
|---|---|---|---|
| Фон, слой переднего плана | 1920×1080 | PNG (фон можно WebP) | Передний план — прозрачный PNG того же размера |
| Фон-панорама | 2880×1080 или 3840×1080 | PNG | Рисуется кусками с нахлёстом, склеивает код (§2.1) |
| Лист кадров персонажа | ячейки одинакового размера | PNG, прозрачность | Правила — §3.2 |
| Анимированный предмет / часть предмета | по месту | PNG, прозрачность | Отдельно от фона, §4.2 |
| Портрет для диалога | 256×256 | PNG | Голова и плечи |
| Иконка предмета | 128×128 | PNG, прозрачность | Читается мелко |

**Размер у ChatGPT** (насколько я знаю, проверь у себя): картинки выходят 3:2 (1536×1024), а не 16:9. Для фона:
обрезать по высоте до 1536×864 и увеличить до 1920×1080. Поэтому важное держим по центру, сверху и снизу оставляем запас.
Слой переднего плана режем **точно так же**, как фон, чтобы совпали.

### 2.1 Панорамы [APPROVED 30.11: часть экранов — широкие, камера едет за Ксюшей]
ChatGPT не рисует такие широкие картинки за раз, поэтому панорама собирается **из кусков 3:2 с нахлёстом**:
1. Кусок 1 — левая часть сцены; правый край открытый (ничего не «закрывает» кадр справа).
2. Каждый следующий кусок: `Continue this exact scene to the right as the next part of the panorama, landscape 3:2. The left quarter of the new image must repeat the right quarter of the attached previous part exactly (same objects, same positions, same light), then the scene continues: {CONTINUATION}.` — приложить предыдущий кусок.
3. Куски кладутся как `bg_<экран>_part1.png`, `_part2.png`, `_part3.png`; склеит и обрежет нахлёст код или Claude.
4. На панорамах **нарисованы опоры для жителей** (лавки, стойки, столики, ящики) — **без самих жителей**.

---

## Часть 3. Анимация кадрами, как в Deponia [APPROVED 29.11]

### 3.1 Решение
- Персонажи анимируются **кадрами**: каждый кадр — отдельный рисунок, как в Deponia и Darkestville. [APPROVED 29.11]
- **Куклы из деталей отменены полностью** — у всех персонажей, включая жителей и пассажиров. [APPROVED 30.11]
- **Ксюша, шпиц и главные герои** (Мудрая улитка, Ника, Лёха, Света, Василиса) — **полная анимация**.
  **Остальные жители** — **короткие петли**: покой 2–4 кадра, речь 2–3 кадра. [APPROVED 29.11, вариант «б»]
- Уже нарисованные детали кукол (тело/голова/руки) — **образцы внешности** для кадров. Новых деталей кукол не рисовать.
- Пока у персонажа нет кадров, игра показывает его прежнюю картинку тела или заглушку.
- **Жители не стоят просто так** [APPROVED 30.11]: у каждого своё **занятие** (сидит на лавке и сортирует письма, разливает
  какао, бастует на мешке). Петля занятия заменяет «покой». Список занятий — T22.
- **Порядок:** T17 → T18 → T19 → T20 сделаны; дальше **T22** (листы занятий всех жителей).

### 3.2 Как рисовать лист кадров (для ChatGPT)
1. Один лист = одно действие одного персонажа в одном направлении (например, «Ксюша идёт вправо»).
2. **Сетка из одинаковых ячеек** (размеры сетки — в задаче). Персонаж в каждой ячейке целиком, с полем вокруг.
3. **Ноги на одной линии** у нижнего края каждой ячейки; **один рост и масштаб** во всех кадрах.
4. **Дизайн не меняется ни в одном кадре**: лицо, причёска, одежда, цвета — как на утверждённом эталоне персонажа.
5. Цикл **замкнут**: после последнего кадра плавно идёт первый.
6. Свет сверху-спереди (код отражает лист для движения влево — §1.6), прозрачный фон, без теней на полу, без текста.
7. Волосы, шарф, хвосты, одежда **двигаются вместе с шагом** — в этом и смысл кадровой анимации.
8. Кадры одного действия идут по порядку: слева направо, сверху вниз.

9. **Размер ячейки:** персонажи — 384×384 (лист 8 кадров = 1536×768); высокие позы — 384×512, если это сказано в задаче;
   шпиц — 256×192. **Масштаб персонажа одинаков во всех его листах** — приложи его готовый лист как образец.
10. **Речь — в той же позе, что занятие:** лист `<id>_<занятие>_talk_sheet` повторяет позу `<id>_<занятие>_sheet`, двигаются
    только рот, брови и руки. Сидящий говорит сидя.
11. **Замёрзшая поза** `<id>_frozen.png` — один кадр **позы действия** в обычных цветах (иней наложит код): видно, на чём
    персонажа «остановило».

Код сам нарежет лист, выровняет кадры по ногам и подберёт скорость. Влево — зеркало, отдельно не рисовать.

### 3.3 Сколько кадров кому

| Кто | Действия и число кадров |
|---|---|
| **Ксюша** | ходьба вбок 16 · на камеру 16 · от камеры 16 · покой 8 · речь 8 · «взять» 4 · «хихик» 4 |
| **Шпиц** | бег вбок 16 · покой (виляет хвостом) 8 · лай 4 · чих 4 · из-под дивана 4 |
| **Главные герои**: Мудрая улитка, Ника, Лёха, Света, Василиса | покой 8 · речь 8 · + своё: Улитка — затяжка кальяна 6; Света — «водружает звезду» 6; Василиса — в пещере «замёрзла» (1 поза), «на руках» 4, «плачет и улыбается» 6, «гордо рядом со шпицем» покой 8 |
| **Остальные жители** (снеговик, пингвин, ворона, Тик, Так, Маятник, продавец тира, Блеск, гости ярмарки, Кондитер, Пряня, Мармеладыч, сова, Брюзгин, Самоварова, Фифа, Маркиз Белопер, Пломбир, Леденчик, контролёр) | **с 30.11:** занятие 8 · речь в той же позе 8 · «после события» — та же пара · ходячим (Кондитер, Самоварова) — ходьба вбок 8 · замёрзшим — 1 кадр позы. Полный список — T22 |

Замёрзших в инее не рисуем: игра накладывает иней сама (§1.2). Позу действия замёрзшего (`<id>_frozen`) рисуем, если она есть в T22; иначе игра берёт первый кадр покоя.

---

## Часть 4. Живой мир: из чего собирается каждая сцена

### 4.1 Слои сцены [PROPOSED]
Каждый экран — не одна картинка, а несколько слоёв:

| Слой | Что | Кто делает |
|---|---|---|
| 1. Фон | Здания, небо, пол | ChatGPT |
| 2. Анимированные предметы | Флажки, карусель, маятник, вывеска, фонарь, дым — **отдельными PNG** | ChatGPT |
| 3. Персонажи | Листы кадров (§3) | ChatGPT |
| 4. Передний план | То, что ближе Ксюши: столб, край прилавка, ветки, сугроб — прозрачный PNG 1920×1080, Ксюша проходит **за** ним | ChatGPT |
| 5. Эффекты | Снег, искры, свечение окон и гирлянд, пар, лучи света | **Код** (картинки не нужны) |

### 4.2 Что оживляет код, а что рисует ChatGPT
- **Код без картинок:** снежинки, мерцание гирлянд и окон (светящиеся точки поверх фона), дым и пар, светлячки-искры
  у Часовни, покачивание вывесок и фонарей, глубина при ходьбе Ксюши (передний план чуть смещается — параллакс).
- **ChatGPT рисует, код двигает:** предметы, которые меняют форму или вращаются: карусель (лошадка отдельно),
  маятник, шестерёнки, конвейер (лента и пряники отдельно), флажки, флюгер, колёса паровоза.
- **Жители:** петли кадров покоя и речи (§3.3).
- **Вписывание персонажей в сцену (код):** мягкая тень-эллипс под ногами; тонирование куклы под свет сцены (у костра
  теплее, в лесу синее, у окна — тёплый край); общий лёгкий фильтр зерна поверх всего кадра. [PROPOSED]

### 4.3 Правило «остановленного времени» для анимации [PROPOSED]
- **Замёрзшее** (люди-статуи, снег, дым, гирлянды до разморозки) — неподвижно, но слегка **искрится инеем**: мир красивый, а не мёртвый.
- **Незамёрзшие** жители двигаются, болтают, шутят: от них и идёт «жизнь».
- **После разморозки района** туда возвращается движение: на ярмарке зажигаются огни, крутится карусель, гуляют гости;
  на фабрике едет конвейер. Игрок видит результат своей помощи.
- **В полночь** движение возвращается везде: снег падает, дым идёт, гирлянды мерцают, салют.
- **Иней не рисуем:** код берёт `<id>_frozen` (или первый кадр покоя), накладывает голубой оттенок инея `#BFE3F2` и останавливает анимацию.

---

## Часть 5. Задачи для ChatGPT (по порядку)

> **30.11:** T17–T21 сделаны. **Дальше T22 → T23 → T24** (в конце части 5). Шаблоны «Персонаж-кукла» и «Головы-эмоции» больше не используются.
>
> **29.11:** задачи T01–T16 выполнены по прежней схеме (детали кукол, фоны, реквизит) — их картинки остаются в игре как фоны, реквизит и образцы внешности. **Анимация теперь кадрами: делай T17, затем T18–T20** (§3).

Шаблоны промптов. `[BG]` и `[CHAR]` — наборы блоков из §1.3–1.4. Ниже `[STYLE]` в шаблонах **фона, переднего
плана и анимированного предмета** означает `[BG]`, во **всех остальных** — `[CHAR]`.
К каждой картинке прикладывай эталоны стиля (скриншоты); к фонам с T02 — ещё фон площади T01; к персонажам — их утверждённые листы.
- **Фон:** `[STYLE] Side-view point-and-click adventure game background, slight perspective, landscape 3:2, no characters, walkable floor in the lower 40%, important details in the vertical middle. Time has stopped at 23:59 on New Year's Eve: snowflakes hang still in the air. {SCENE}`
- **Передний план:** `[STYLE] The foreground layer for the attached background, same composition and size, transparent background. Only these near objects, drawn exactly in place: {OBJECTS}.`
- **Анимированный предмет:** `[STYLE] A single object for animation, transparent background, same style as the attached background, drawn separately: {OBJECT}.`
- ~~**Персонаж-кукла**~~ (отменено 30.11): `[STYLE] Cutout animation rig sheet of {CHARACTER}, 3/4 view facing right, transparent background. Separate body parts laid out apart with generous spacing, all in the same scale: {PARTS}. Limbs hang straight down with the joint at the top center; rounded overlapping joint ends; the head has the neck at the bottom center. Next to the parts, the fully assembled character in a neutral standing pose for reference.`
- ~~**Головы-эмоции**~~ (отменено 30.11): `[STYLE] The head of {CHARACTER} from the attached rig sheet, identical design and size, 3/4 right, transparent background, neck at the bottom center, separate images: {EMOTIONS}.`

### T01. Тест стиля — площадь → ЭТАЛОН СТИЛЯ
- **Файл:** `bg_square.png`
- **Промпт:** фон + `{SCENE}` = `A small fairy-tale winter town square: a huge decorated Christmas tree in the center WITHOUT a star on top, cozy crooked little shops with warm glowing windows, unlit garlands, a clock tower in the background with the clock showing 11:59, snowy cobblestone floor.`
- **Проверка:** уютно, не мрачно; на ёлке нет звезды; пол свободен; проработка и глубина как у эталонов фонов (§0.1), но место своё, зимнее; фон выглядит как кадр из эталонных игр, но зимний и свой.
- Автор утверждает → это **ЭТАЛОН СТИЛЯ** для всех следующих картинок.

### T02. Ксюша в стиле мира — лист персонажа → ЭТАЛОН
- **Файл:** `ref_ksyusha_sheet.png` — **ГОТОВО, утверждён 29.11:** `docs/refs/ref_ksyusha_sheet.webp`. Приложи: эталоны стиля (скриншоты), эталон внешности `ksyusha_style_ref.png`, фон площади T01.
- **Задача:** **перерисовать Ксюшу в стиле мира**, как героиню этой игры: сохранить всё из левой колонки §1.7, остальное
  можно доработать.
- **Промпт:** `[CHAR] Character model sheet of the heroine of this game, redesigned in the style of the attached adventure game screenshots, keeping her identity from the attached character reference: long wavy copper-red hair, dark-brown knitted beanie with cat ears, pink-red knitted scarf with fringe, short dark-brown puffer jacket over a white top, wide grey jeans with rolled cuffs, light sneakers, pearl choker, warm brown eyes, kind ironic smile. Full body, three views side by side: front, 3/4 right, right profile. Same character in every view.`
- Затем **проверка вписанности:** `[CHAR] The same heroine standing on the attached town square background, 3/4 right, natural scale (about 1/3 of the image height)` — только для оценки, в игру не идёт.
- **Проверка:** узнаётся Ксюша с эталона; нарисована той же рукой, что фон; стоя на площади, выглядит частью мира
  и при этом сразу находится глазом.
- Автор утверждает → лист становится **главным эталоном Ксюши**.

### T03. Ксюша — три куклы: бок, анфас, спина
Детали каждой куклы — по правилам §3.3. Делай **три отдельных листа**, по одному на направление (§3.5).
- **Бок (3/4 вправо):** `ksyusha_side_rig_sheet.png` → `ksyusha_side_head.png`, `ksyusha_side_hair_back.png`,
  `ksyusha_side_torso.png`, `ksyusha_side_scarf_tail.png`, `ksyusha_side_upper_arm.png`, `ksyusha_side_forearm.png`,
  `ksyusha_side_thigh.png`, `ksyusha_side_shin.png`, `ksyusha_side_assembled.png`.
  `{PARTS}` = `head with hat, ears of the hat, face and earrings (without the back hair), the big back hair mass as a separate piece, torso in the dark-brown puffer jacket with the scarf around the neck and the pearl choker, the two hanging scarf ends as one separate piece, upper arm in a puffy jacket sleeve, forearm with the ribbed cuff and hand, upper half of a wide grey trouser leg (thigh), lower half of the trouser leg with the big rolled cuff and the light sneaker (shin)`. Основа — **средний ракурс 3/4** утверждённого листа `ref_ksyusha_sheet.webp`.
- **Анфас (на камеру):** `ksyusha_front_rig_sheet.png` → `ksyusha_front_head.png`, `ksyusha_front_hair_back.png`,
  `ksyusha_front_torso.png`, `ksyusha_front_upper_arm.png`, `ksyusha_front_forearm.png`, `ksyusha_front_thigh.png`,
  `ksyusha_front_shin.png`, `ksyusha_front_assembled.png`. Ракурс — **анфас**, как на эталоне.
- **Спина (от камеры):** `ksyusha_back_rig_sheet.png` → `ksyusha_back_head.png` (затылок, шапка с ушками, волосы),
  `ksyusha_back_torso.png`, `ksyusha_back_upper_arm.png`, `ksyusha_back_forearm.png`, `ksyusha_back_thigh.png`,
  `ksyusha_back_shin.png`, `ksyusha_back_assembled.png`. Ракурс — **строго со спины**.
- **Промпт:** шаблон «кукла», `{CHARACTER}` = `the heroine from the attached model sheet and style reference`, ракурс — как
  указано выше (в шаблоне замени `3/4 view facing right` на `front view` / `back view`).
- **Проверка:** §3.3, все пункты; три собранные куклы — одна и та же девушка с эталона; одинаковый масштаб у всех трёх.

### T04. Ксюша — головы-эмоции, позы, портрет
- **Бок:** `ksyusha_side_head_blink.png`, `ksyusha_side_head_talk.png`, `ksyusha_side_head_hihik.png`, `ksyusha_side_head_surprised.png`.
- **Анфас:** `ksyusha_front_head_blink.png`, `ksyusha_front_head_talk.png`, `ksyusha_front_head_hihik.png`, `ksyusha_front_head_surprised.png`.
- **Промпт:** шаблон «головы», ракурс как у головы из T03: `eyes closed (blink)`, `mouth open mid-word (talking)`, `giggling with eyes squinted (hihik)`, `surprised, eyebrows up`.
  Голова должна **точно совпадать** по размеру и положению шеи с головой из T03, меняется только лицо.
- **Поза целиком:** `ksyusha_pose_use.png`: `[STYLE] The heroine from the attached sheet, full body, 3/4 right, transparent background, feet at the bottom center, reaching forward with one hand to pick something up`.
- **Портрет:** `portrait_ksyusha.png` 256×256, голова и плечи, лёгкая улыбка.

### T05. Шпиц → ЭТАЛОН + кукла
- **Файлы:** `ref_spitz_sheet.png`; `spitz_body.png`, `spitz_head.png`, `spitz_tail.png`, `spitz_leg.png`, `spitz_assembled.png`;
  головы `spitz_head_blink.png`, `spitz_head_panic.png`, `spitz_head_happy.png`, `spitz_head_sneeze.png`;
  поза `spitz_pose_hiding.png` (из-под дивана видны только нос и глаза); `portrait_spitz.png`.
- **Описание:** `a small fluffy orange Pomeranian spitz, round like a fluffy ball on tiny legs, curled tail, slightly tousled fur with a small soot smudge on the side, big expressive cartoon eyes, a tiny red keeper's cap with a small golden bell, panicky, loyal, a bit naive`.
- **Ещё:** голова `spitz_head_bark.png` (лает), поза `spitz_pose_trash.png` (из урны торчат только хвост и лапы). Шапочка с бубенчиком — знак хранителя Часов. [PROPOSED]

### T06. Пролог: квартира
- **Фон** `bg_apartment.png`: `A cozy small apartment living room: decorated Christmas tree, a wall clock showing 11:59, a sofa, a small kitchen table, a fridge, an empty glass terrarium on a shelf, a window with snow hanging motionless outside, warm lamp light, a front door.`
- **Передний план** `fg_apartment.png`: `the near armrest of the sofa and a houseplant in the corner`.
- **Предметы:** `prop_tangerine.png` (мандарин на столе), `prop_sausage.png` (колбаса), `prop_fridge_open.png` (открытый холодильник, крупно, полки с колбасой, 1920×1080).
- **Анимированное:** `anim_clock_pendulum.png` (маятник настенных часов).

### T07. Улица у дома, Часовня, Мудрая улитка
- **Фоны:** `bg_street_home.png`: `A narrow snowy street outside a cozy apartment house door, crooked lanterns, a path toward a clock tower in the distance.` · `bg_chapel.png`: `Inside a small clockmaker's chapel at the foot of a clock tower: workbenches with gears and springs, a gigantic stopped clock face on the back wall, brass pipes, warm candle light, cozy and magical.`
- **Передний план:** `fg_street_home.png` (`a lamp post and a snowdrift`), `fg_chapel.png` (`the edge of a workbench with tools`).
- **Анимированное:** `anim_chapel_gear_big.png`, `anim_chapel_gear_small.png` (крутятся от руки Улитки), `anim_lantern.png`.
- **Мудрая улитка** (кукла «тело + голова»): `snail_body.png` (сидит на большой шестерёнке с кальяном), `snail_head.png`, `snail_head_blink.png`, `snail_head_talk.png`, `snail_head_puff.png` (затяжка, щёки надуты), `snail_head_exhale.png` (выдыхает дым), `portrait_snail.png`.
  Описание: `a wise, lively, mysterious snail clockmaker in a whimsical riddle-telling fairy-tale mood: her shell looks like a brass clock face, a watchmaker's loupe over one eye, a knowing mischievous smile, bright curious eyes, a tiny screwdriver`. Не медлительная — загадочная, как Гусеница из «Алисы в стране чудес» (своя внешность, не копия). **Курит**: `sitting on a big brass gear like on a mushroom, smoking a small brass hookah assembled from clock parts, lazy smoke curls` [APPROVED 29.11].
- **Дым-загадки** (код выпускает их из кальяна, они медленно тают): `anim_smoke_ring.png`, `anim_smoke_question.png` (вопросительный знак), `anim_smoke_cat.png` (кошачьи уши — первая загадка), `anim_smoke_key.png`, `anim_smoke_cage.png` (клетка), `anim_smoke_tree.png` (ёлка — лес). Описание: `a single soft curl of grey-lilac smoke shaped like {SHAPE}, transparent background`.
- **Золотая клетка:** `prop_golden_cage_open.png` / `prop_golden_cage_closed.png` (`an ornate small golden birdcage-like cage big enough for a person to step in, with claw scratches on one bar`), `prop_cage_bar_loose.png` (выскочивший прут).
- **Тик, Так и Маятник**, каждый одной картинкой + головы «говорит» и «испуган»: `two small living mischievous gear twins with cheeky faces (one has a chipped tooth to tell them apart) and a tall pompous living pendulum with a moustache`.

### T08. Площадь (полностью) и её жители
- **Передний план** `fg_square.png`: `a street lamp post on the left and the edge of a snowy bench on the right`.
- **Предметы:** `prop_tree_star_lit.png` (горящая звезда точно для верхушки ёлки из T01), `prop_garland_lights.png` (гирлянды ёлки
  включены — прозрачный слой поверх фона, совпадает с T01).
- **Жители** (тело + головы neutral/blink/talk): снеговик Морковкин (`a snowman with a bucket hat and a snow shovel, a glowing golden light bulb instead of a carrot nose, a bit embarrassed`; вторая голова — `with a champagne cork as a nose, proud`), пробка `prop_champagne_cork.png` (в снегу у скамейки), пингвин Сплетников (`a gossipy penguin mailman with a mailbag, wide shocked eyes`), ворона-газетчица (`a crow newspaper seller with a bundle of newspapers, no readable text`).

### T09. Ярмарка (2 экрана) и её жители
- **Фоны:** `bg_fair_entrance.png` (`a winter fair at night with ALL lights OFF: stalls, a cocoa bar stall, a shooting gallery, an empty carousel platform, abandoned in a hurry`) и `bg_fair_entrance_lit.png` (то же, **все огни включены**, тёплый праздничный вечер — сделай правкой той же картинки, композиция не должна сдвинуться); `bg_fair_backyard.png` (`a wooden shed with a generator and a big lever switch, a storage tent with an open empty wooden chest, a small stage with a painted backdrop of a funny cartoon ghost`).
- **Передний план:** `fg_fair_entrance.png` (`the corner of a stall and hanging flags`), `fg_fair_backyard.png` (`stacked crates`).
- **Анимированное:** `anim_carousel_horse.png` (лошадка карусели), `anim_flags.png`, `anim_generator.png` (генератор отдельно, код трясёт его при запуске), `prop_lever_up.png` / `prop_lever_down.png`.
- **Персонажи:** Ника (кукла-подруга: `young woman who runs the winter fair, cozy apron with cocoa-cup patterns over a warm coat, mittens, a thermos of cocoa, worried raised eyebrows, a long rolled-up checklist sticking out of her pocket`), продавец тира (`cheerful barker, striped vest, straw boater, handlebar moustache`), шар Блеск (`a boastful living glass Christmas ornament ball with a face, smug grin`), гости ярмарки (2–3 простых жителя для «жизни» после разморозки).

### T10. Пряничная фабрика (2 экрана) и работники
- **Фоны:** `bg_factory_hall.png` (`a gingerbread factory hall: conveyor belt, big ovens, a glaze tank with pipes, flour sacks, everything stopped`), `bg_factory_storage.png` (`a flour storage room with a big freezer door, flour spilled on the floor with small paw prints leading to a small window`).
- **Передний план:** `fg_factory_hall.png` (`a pipe and a stack of trays`), `fg_factory_storage.png` (`flour sacks`).
- **Анимированное:** `anim_conveyor_belt.png` (полоса ленты, бесшовная по горизонтали), `anim_gingerbread_cookie.png`, `anim_oven_fire.png`.
- **Персонажи:** Лёха — **хозяйка фабрики** (`young woman, owner of the gingerbread factory, rolled-up sleeves, flour on her cheeks and apron, a bandana, energetic, a rolling pin`), Кондитер (`her chief assistant confectioner: a plump busy man in a tall chef's hat and apron, a pile of papers in his hands, a pencil behind his ear, eyes always on his papers, always rushing`; головы: обычная, говорит, растерян, растроган), Пряня (`a gingerbread man factory worker with icing details and a small sad icing badge on his chest, sulking on a flour sack hugging a big valve wheel, on strike`; вторая поза — `happy, crying with joy, holding a small sleigh steering wheel`), Мармеладыч (`wobbly translucent green jelly-candy man in overalls, trembling`).

### T11. Вокзал и Новогодний экспресс (3 экрана) + пассажиры
- **Фоны:** `bg_station.png` (`a small fairy-tale railway station platform at night: a turnstile, a steam locomotive with its steam frozen in the air, a decorated passenger train`), `bg_train_corridor.png` (`a cozy vintage sleeper car corridor with compartment doors, warm lamps, red carpet, frozen snowflakes outside the windows`), `bg_train_dining.png` (`a vintage dining car with small tables, lamps, an empty cork board on the wall`).
- **Крупные планы** (1920×1080): `close_compartment.png` (купе Брюзгина: столик, чашка и **струя чая, застывшая в воздухе**, подушка), `close_clue_board.png` (пустая пробковая доска с булавками и красными нитками).
- **Анимированное:** `anim_loco_wheel.png` (колесо паровоза, для финала), `anim_steam_puff.png`.
- **Предметы:** `prop_trash_bin.png` (урна на перроне), `prop_hotdog.png` (надкусанный хот-дог с кетчупом).
- **Персонажи (тело + головы):** Брюзгин (`lonely grumpy old gentleman, bushy eyebrows, tweed suit, earplugs, pocket watch chain, a big red ketchup stain on his shirt`; вторая поза — `thawed, shyly smiling, arms full of small gifts`), Мадам Самоварова (`a living brass samovar as a fussy conductor lady, little cap, puffing steam, tiny arms with white gloves`), Фифа (`a small mischievous monkey in a tiny hat decorated with shiny trinkets, sly eyes`; голова «виновато извиняется»), Маркиз Белопер (`an arrogant, graceful, self-absorbed white peacock aristocrat with a magnificent white tail fan, a monocle and a cravat; original design`), Пломбир (`a friendly snowman tourist in a panama hat with a camera`), Леденчик (`a naughty boy made of candy: a round striped lollipop head on a stick-like body, sticky fingers, pretending to sleep standing, one eye peeking`), контролёр (`a walrus ticket inspector in uniform and cap`).

### T12. Света, ворота, сова
- **Света** (кукла-подруга): `young woman who loves decorating: a tinsel scarf, a garland worn across her shoulder like a bandolier, a bag of Christmas ornaments, a ribbon bow on her wrist, stylish perfectionist`.
- **Ворота:** `prop_town_gate_closed.png` / `prop_town_gate_open.png` (ставятся на край площади; рисуй в масштабе фона T01).
- **Сова-сторож — бабушка:** `an old granny owl gate keeper: round glasses, a knitted shawl with a small knitted kitten brooch, knitting needles with a scarf in progress, slightly deaf, kind but grumpy, sitting on a gate post` + головы neutral/blink/talk/asleep/«ОРИТЕ!» (рука-крыло у уха).

### T13. Лес, пещера, Василиса
- **Василиса — ЭТАЛОН:** `ref_vasilisa_sheet.png`: `a small skinny grey-brown striped tabby street cat, a torn ear, slightly matted scruffy fur, no collar, yellow-green eyes, a judging sarcastic look hiding loneliness, vulnerable`, виды спереди, 3/4, профиль.
- **Позы Василисы** (цельные, прозрачный фон): `vasilisa_costume.png` (`in a child-size "evil spirit" costume: ragged black hooded cloak with black tinsel fringe, a cardboard mask with a frowning face and icicle horns, carrying a sack`), `vasilisa_curled_sad.png` (`curled up beside a sack, apathetic, a single tear`), `vasilisa_in_arms.png` (`held in the arms of the heroine, thawing, looking up`), `vasilisa_crying_happy.png` (`sitting, crying with relief and smiling`), `vasilisa_proud.png` (`standing proudly next to the spitz, for the finale`); `portrait_vasilisa.png`.
- **Фоны:** `bg_forest.png` (`a dark snowy forest path at night, tall pines, a faint golden star glow lighting the path, calm and beautiful, not scary`), `bg_cave.png` (`a small cozy hidden cave: a blanket nest, scattered cat toys, a sack in the corner, an empty board on the rock, soft blue icy light`).
- **Предметы пещеры:** `prop_plan_board.png` (доска с планом: 5 рисунков лапкой — костюм, ярмарка во тьме, мешок, кошка прогоняет духа, кошка в короне — **без букв**), `prop_drawing_keeper.png` (детский рисунок: кошка у часов с медалью), `vasilisa_kitten_drawing.png` (её рисунок: котёнок у закрытой двери, без букв).
- **Тень «М.» и «Дух»:** `m_shadow.png`, `m_shadow_peek.png` (`a tall slim faceless silhouette in a long coat, semi-transparent dark blue shadow, no details`); `spirit_small_silhouette.png` (`a small silhouette in a fringed hooded cloak with a tail and a sack`).
- **Передний план:** `fg_forest.png` (`dark pine branches at the edges`).

### T14. Финал
- `bg_square_midnight.png`: площадь T01, `the star on the tree shines, garlands lit, fireworks in the sky, snow falling` — правкой T01, композиция та же.
- `bg_apartment_end.png`: квартира T06, **праздник дома у Ксюши**, персонажи прямо на картинке: Ника, Лёха, Света, шпиц, Василиса, Мудрая улитка в праздничном колпаке, Брюзгин с подарками, Пряня, обезьянка Фифа (статичный последний кадр).
- `prop_gift_box_empty.png` (открытая пустая коробка, бант), `prop_gift_box_closed.png`.

### T15. Предметы и улики (иконки 128×128)
Шаблон: `[STYLE] A single game inventory icon, centered, transparent background, thick ink outline, readable at small size: {ITEM}`.
Полный список — `QUESTS.md` §4:
`item_tangerine` мандарин · `item_sausage` колбаса · `item_loupe` лупа часовщика · `item_cork` пробка от шампанского · `item_bulb` стеклянная лампочка-предохранитель ·
`item_shovel` лопата для снега · `item_hook` крюк-багор · `item_cocoa` термос какао · `item_sleigh_key` ключ от саней (с брелоком-колокольчиком) ·
`item_valve` вентиль-колесо · `item_storage_key` большой ключ от склада ·
`item_turnstile_key` ключ турникета · `item_star` звезда на ёлку ·
`item_spring` / `item_gear` / `item_hands` пружина / шестерёнка / стрелки Часов.
**Иконки улик для Блокнота:** `clue_fur` клок полосатой шерсти · `clue_tag` бирка от костюма (без текста) · `clue_paw` мучной след лапы ·
`clue_tinsel` нитка чёрной мишуры · `clue_witnesses` силуэты маленькой и высокой фигуры · `clue_cave` пещера на детском рисунке ·
`clue_tea` струя чая в воздухе · `clue_snowflake` снежинка на ресницах · `clue_watch` карманные часы на 11:59 · `clue_salt` солонка ·
`clue_earplugs` беруши · `clue_cracker` целая хлопушка · `clue_boots` ботинки · `clue_hotdog` надкусанный хот-дог с кетчупом · `clue_cage` царапины когтей вокруг щеколды золотой клетки · `clue_cat_hat` шапка с кошачьими ушками (загадка Улитки).


### T17. Проверка: кадровая ходьба Ксюши вбок (16 кадров)
- **Файл:** `ksyusha_walk_side_sheet.png`, сетка 4×4. Приложи эталон `docs/refs/ref_ksyusha_sheet.webp`.
- **Промпт:** `[CHAR] Sprite sheet: a walking cycle of the heroine from the attached model sheet, side view, walking to the right. 16 frames in a 4×4 grid, all cells exactly the same size, transparent background. The feet stand on the same baseline at the bottom of every cell; the same height and scale in every frame. The cycle loops: after frame 16 comes frame 1 again (frame 1 = right foot forward contact, frame 9 = left foot forward contact). The same design in every frame: beanie with cat ears, wavy copper hair, pink scarf with fringe, dark-brown puffer jacket, wide grey jeans with rolled cuffs, light sneakers. Style and painting exactly like the reference; hair and scarf move with the steps.`
- **Проверка:** во всех 16 кадрах одна и та же Ксюша; ноги на одной линии; кадр 16 плавно переходит в кадр 1.
- После T17 — **стоп**: автор и код смотрят результат в игре. Только если кадры приняты — дальше.

### Общий промпт для листов T18–T20
`[CHAR] Sprite sheet of {CHARACTER} from the attached model sheet: {ACTION}. {N} frames in a {GRID} grid, all cells exactly the same size, transparent background. Feet (or base) on the same baseline at the bottom of every cell, the same height and scale in every frame. The cycle loops smoothly. The same design in every frame, exactly like the reference; hair, clothes and tails move naturally.`
Сетки: 16 кадров — 4×4; 8 — 4×2; 6 — 3×2; 4 — 4×1; 3 — 3×1; 2 — 2×1. Имя файла: `<персонаж>_<действие>_<направление>_sheet.png`
(направление только у ходьбы: `side`, `front`, `back`).

### T18. Ксюша и шпиц — полная анимация (после принятия T17)
- Ксюша: `ksyusha_walk_front_sheet` (`walking toward the camera`, 16), `ksyusha_walk_back_sheet` (`walking away from the camera, seen from behind`, 16), `ksyusha_idle_sheet` (`standing, breathing, small natural sway, 3/4 right`, 8), `ksyusha_talk_sheet` (`talking with lively hand gestures, 3/4 right`, 8), `ksyusha_use_sheet` (`reaching forward to take something and pulling the hand back`, 4), `ksyusha_hihik_sheet` (`giggling with a hand over her mouth`, 4).
- Шпиц: `spitz_walk_side_sheet` (`running to the right, fluffy bouncy trot`, 16), `spitz_idle_sheet` (`standing, wagging the curled tail`, 8), `spitz_bark_sheet` (4), `spitz_sneeze_sheet` (4), `spitz_crawl_out_sheet` (`crawling out from under a sofa, only the nose first`, 4).

### T19. Главные герои — полная анимация
Для каждого: `<имя>_idle_sheet` (`standing, breathing, small natural movements`, 8) и `<имя>_talk_sheet` (`talking with expressive gestures`, 8), плюс:
- Мудрая улитка (`snail`): `snail_puff_sheet` (`a long puff of the hookah and a lazy exhale of smoke`, 6).
- Ника (`nika`), Лёха (`lekha`) — только покой и речь.
- Света (`sveta`): `sveta_star_sheet` (`placing a golden star on top of a big tree, standing on tiptoe`, 6).
- Василиса (`vasilisa`): `vasilisa_curled` (одна поза, свернулась у мешка), `vasilisa_in_arms_sheet` (`held in the heroine's arms, slowly thawing and looking up`, 4), `vasilisa_cry_smile_sheet` (`crying with relief and smiling`, 6), `vasilisa_idle_sheet` (`standing proudly`, 8), `vasilisa_talk_sheet` (8), `vasilisa_costume_run_sheet` (`running in the evil-spirit costume with a sack`, 8 — для показаний свидетелей и катсцен).

### T20. Остальные жители — короткие петли
Для каждого: `<имя>_idle_sheet` (`standing, breathing, a blink`, 4) и `<имя>_talk_sheet` (`talking`, 3); особые позы — по 1–2 кадра:
снеговик (`snowman`; `snowman_cork_idle_sheet` — с носом-пробкой, 4) · пингвин (`penguin`) · ворона (`crow`) · Тик (`tik`) · Так (`tak`) · Маятник (`pendulum`) · продавец тира (`fair_barker`) · шар Блеск (`blesk`) · гости ярмарки (`fair_guest_1`, `fair_guest_2`) · Кондитер (`konditer`) · Пряня (`pryanya`; `pryanya_strike`, `pryanya_happy_wheel` — по 2) · Мармеладыч (`marmeladych`) · сова (`owl`; `owl_asleep` 2, `owl_shout` 2) · Брюзгин (`bryuzgin`; `bryuzgin_frozen` 1, `bryuzgin_gifts` 2) · Самоварова (`samovarova`) · Фифа (`fifa`; `fifa_sorry` 2) · Маркиз Белопер (`beloper`; `beloper_fan` 2) · Пломбир (`plombir`) · Леденчик (`ledenchik`) · контролёр (`walrus_inspector`).

### T21. Недостающий реквизит актов 2–3 (после сборки ярмарки и фабрики, 29.11)
Всё ниже — отдельные PNG с прозрачным фоном, в масштабе фонов T09/T10 (если не сказано иначе), рисовка — `[STYLE]`.
- `prop_shed_snowdrift.png` — `a big snowdrift heaped against a wooden shed door, a few icicles` (закрывает дверь сарая на `bg_fair_backyard`, слева; исчезает после лопаты).
- `prop_ornament_hook.png` — `a small iron hook for Christmas ornaments sticking out of the snow` (задворки ярмарки, на земле у палатки).
- - `prop_sleigh_stuck.png` — `a delivery sleigh frozen across a narrow alley entrance, a crate of cocoa thermoses on it, no reindeer` (площадь, переулок к фабрике, `bg_square` x≈580–750) и `prop_sleigh_moved.png` — те же сани, отъехавшие в сторону.
- **Крупные планы головоломок** (1920×1080, середина спокойная — код рисует поверх сетку/кнопки):
  `close_generator.png` — `a close-up of an old fair generator panel: three glass bulbs on top, brass terminals on the right, a dark empty wiring board in the centre`;
  `close_sacks.png` — `a close-up of three flour sacks on a wooden floor in a factory storage, blank cardboard tags hanging on strings (no letters)`.
- **Иконки T15** для ярмарки и фабрики — в первую очередь: `item_cork`, `item_bulb`, `item_shovel`, `item_hook`, `item_cocoa`, `item_sleigh_key`, `item_valve`, `item_storage_key`; улики `clue_fur`, `clue_tag`, `clue_paw`.

### T22. Листы занятий всех жителей + новые действия Ксюши и шпица [APPROVED 30.11]
Общий промпт — «Общий промпт для листов T18–T20» плюс правила §3.2 п. 9–11. К каждому персонажу прикладывай его
готовый лист (`<id>_idle_sheet.png`), иначе `docs/refs/<id>_assembled.png` или `<id>_body.png` + `<id>_head.png` из
`public/assets/img/characters/`. Все листы 8 кадров — сетка 4×2, ячейка 384×384, если не сказано иное.
В `{ACTION}` пиши занятие из скобок; для `_talk_sheet` — `the same pose as <занятие>, talking`.

**Ксюша и шпиц (эпизод в клетке, §5 спеки 2026-11-30).** Приложи `prop_golden_cage_closed.png`.
- `ksyusha_caged_sheet` (`sitting on the floor inside a golden birdcage, holding two bars, bored and annoyed; draw ONLY the girl, the cage is separate`, 4×1) · `ksyusha_caged_talk_sheet` (4×1) · `ksyusha_unlatch_sheet` (`still sitting, pushes her hand out between the bars and flicks a latch upward, then smiles`, 4×1).
- Шпиц, ячейка 256×192, 4×1: `spitz_sniff_sheet` (`sniffing the ground, nose down, tail wagging`) · `spitz_push_sheet` (`pushing a box with his nose and chest, paws braced`) · `spitz_climb_sheet` (`crouch, leap up onto a step, land`) · `spitz_pull_sheet` (`tugging something with his teeth, growling playfully`) · `spitz_fall_sheet` (`slips and tumbles into a fluffy ball, dizzy`).

**Часовня.**
- Тик: `tik_shelf_sheet` (`sits on the edge of a shelf, swinging his legs, mischievous`) · `tik_shelf_talk_sheet` · `tik_panic_sheet` (`jumps up in panic, arms flailing`, 4×1).
- Так: `tak_shelf_sheet` (`sits on a shelf edge, tossing a little nut up and catching it`) · `tak_shelf_talk_sheet` · `tak_panic_sheet` (`jumps up in panic, holding his head`, 4×1).
- Маятник: `pendulum_swing_sheet` (`hangs and slowly swings side to side, sulky face`) · `pendulum_swing_talk_sheet`.

**Площадь.**
- Снеговик: `snowman_sweep_sheet` (`a light bulb for a nose, leans on a snow shovel and sweeps snow lazily`) · `snowman_sweep_talk_sheet` · `snowman_cork_admire_sheet` (`a champagne cork for a nose, WITHOUT a shovel, proudly admires his reflection, turning his head`) · `snowman_cork_admire_talk_sheet`.
- Пингвин: `penguin_sort_sheet` (`SITS on a bench and sorts letters from his bag, glancing around suspiciously`) · `penguin_sort_talk_sheet`.
- Ворона: `crow_shout_sheet` (`perches as on top of a lamp post holding a newspaper without text, shouting headlines`) · `crow_shout_talk_sheet`.
- Света (ячейка 384×512): `sveta_frozen` (1 кадр: `stands on the top step of a stepladder reaching up high with empty hands; only the girl, no ladder`) · `sveta_sit_sheet` (`sits on top of a stepladder, only the girl, looking up happily at a tree, swinging one foot`) · `sveta_sit_talk_sheet`. Реквизит `prop_stepladder.png` (`a wooden painted stepladder for decorating a Christmas tree, side view`).

**Ярмарка.**
- Ника: `nika_frozen` (1 кадр: `stands beside a counter pouring cocoa from a big thermos, missing the mug, worried; only the girl and the thermos`) · `nika_pour_sheet` (`happily pours cocoa from the thermos into a mug, steam rises`) · `nika_pour_talk_sheet`.
- Зазывала тира: `fair_barker_polish_sheet` (`polishes a toy rifle and yawns`) · `fair_barker_polish_talk_sheet`.
- Шар Блеск: `blesk_sulk_sheet` (`sits in a wooden box of ornaments hugging a golden light bulb, sulking; draw the ball and the box`) · `blesk_sulk_talk_sheet` · `blesk_hung_sheet` (`hangs from a hook by his loop, swinging slightly and shining proudly`) · `blesk_hung_talk_sheet`.
- Гости: `fair_guest_1_cocoa_sheet` (`drinks cocoa from a mug, steam`) · `fair_guest_1_cocoa_talk_sheet` (4×1) · `fair_guest_2_dance_sheet` (`dances happily to music`) · `fair_guest_2_dance_talk_sheet` (4×1).

**Фабрика.**
- Лёха: `lekha_frozen` (1 кадр: `in flour, has just bitten a gingerbread and grimaces at the salty taste`).
- Кондитер: `konditer_walk_side_sheet` (`hurries to the right with papers in his hands`) · `konditer_papers_sheet` (`standing, frantically shuffles papers, too busy to look up`) · `konditer_papers_talk_sheet` · `konditer_calm_sheet` (`stands calmly, looks around warmly, hands behind his back`) · `konditer_calm_talk_sheet`.
- Пряня: `pryanya_strike_sheet` (`SITS on a flour sack holding a valve wheel, arms crossed, turning away offended`) · `pryanya_strike_talk_sheet` · `pryanya_sleigh_sheet` (`rides a small delivery sleigh, waving joyfully; draw him with the sleigh`).
- Мармеладыч: `marmeladych_hide_sheet` (`crouches and peeks out, trembling like jelly`) · `marmeladych_hide_talk_sheet` · `marmeladych_chew_sheet` (`sits on a crate, calm, chewing marmalade`) · `marmeladych_chew_talk_sheet`.

**Вокзал и экспресс.** Внешность — §1.8 и тела из T11.
- Контролёр: `walrus_frozen` (1 кадр: `frozen in the middle of a huge yawn`) · `walrus_tickets_sheet` (`checks tickets with a puncher`) · `walrus_tickets_talk_sheet`.
- Брюзгин: `bryuzgin_frozen` (1 кадр: `stands at a train window, 3/4 from behind, a red ketchup stain on his shirt`) · `bryuzgin_gifts_sit_sheet` (`sits with gifts on his lap, touched, smiling`) · `bryuzgin_gifts_sit_talk_sheet`.
- Самоварова: `samovarova_walk_side_sheet` (`walks to the right carrying a tray of tea glasses, puffing steam`) · `samovarova_pour_sheet` (`standing, pours tea from her own tap into a glass`) · `samovarova_pour_talk_sheet`.
- Фифа: `fifa_sit_sheet` (`SITS at a table admiring her hat in the reflection of a spoon`) · `fifa_sit_talk_sheet` · `fifa_sorry_sheet` (`seated, guilty, apologising`, 4×1).
- Маркиз Белопер: `beloper_sing_sheet` (`stands, tail half fanned, warming up his voice silently, arrogant`) · `beloper_sing_talk_sheet` · `beloper_fan_sheet` (`fans his tail fully`, 4×1).
- Пломбир: `plombir_fan_sheet` (`SITS and fans himself with his panama hat, too warm`) · `plombir_fan_talk_sheet`.
- Леденчик: `ledenchik_sleep_sheet` (`"sleeps" standing up, peeking with one eye`) · `ledenchik_sleep_talk_sheet`.

**Ворота.** Сова-бабушка (§1.8: очки, шаль, вязание): `owl_sleep_sheet` (`asleep with knitting in her wings, snoring softly`, 4×1) · `owl_knit_sheet` (`awake, knitting`) · `owl_knit_talk_sheet` · `owl_shout_sheet` (`leans forward and shouts, hand at her ear`, 4×1).

- **Проверка:** §0.3 + во всех листах персонажа один рост; речь в той же позе, что занятие; у замёрзших поза читается
  («на чём остановило»). Уже готовые листы покоя не удаляются.

### T23. Фоны-панорамы [APPROVED 30.11: часть экранов — панорамы]
Как рисовать — §2.1. Приложи эталоны стиля и **прежний фон этого экрана** (композицию сохраняем, сцену расширяем).
На фоне нарисованы опоры для жителей — **без жителей**.

| Файл | Ширина / куски | `{SCENE}` и продолжения |
|---|---|---|
| `bg_square` | 3840 / 3 | Слева дорога к дому, лавка (место снеговика), переулок к фабрике с санями; в центре огромная ёлка **без звезды** и место под стремянку; справа почтовый ящик с лавкой (место пингвина), фонарный столб над стопкой газет, выход к Часовне, городские ворота, выход на ярмарку |
| `bg_train_dining` | 2880 / 2 | Длинный вагон-ресторан: столики **в два ряда** (у окон и ближе к проходу), стулья, одно открытое окно у столика, пробковая доска улик, угол с багажной полкой, дверь в коридор слева |
| `bg_fair_entrance` + `bg_fair_entrance_lit` | 2880 / 2+2 | Какао-бар со стойкой слева, тир, ящик с игрушками на земле, карусель, сцена с крюком сверху, проход на задворки справа. `_lit` — то же со светом гирлянд, рисуй после тёмной, прикладывая её |
| `bg_factory_hall` | 2880 / 2 | Печи слева, стол с бумагами, длинный конвейер, бак глазури, мешки у стены, ворота к вокзалу справа, дверь склада слева, выход на площадь внизу |
| `bg_station` | 2880 / 2 | Турникет и будка контролёра, урна, киоск с газетами, длинный экспресс вдоль перрона с дверью вагона, застывший пар паровоза, проход к фабрике слева |

- **Проверка:** куски совпадают в нахлёсте; горизонт и линия пола на одной высоте во всех кусках; нет жителей.

### T24. Второй этаж башни, головоломки, реквизит [APPROVED 30.11]
Шаблон — «Фон» или «Анимированный предмет» (часть 5, начало). По одной картинке.
- `bg_tower_mechanism.png` — фон: `the inside of a clock tower behind a giant clock face seen from behind (glowing, mirrored, no numbers), a huge brass clock mechanism on the wall with THREE clearly empty places outlined in dust (a big spring, a big gear, a pair of clock hands), a small wooden keeper's cabinet with a brass handle, a narrow gap at the bottom of the wall, a spiral staircase going down on the left`.
- `close_gears.png` — крупный план 16:9: `an old brass gear-drive panel: a crank on the left, a round brass lock with an arrow on the right, a dark empty board with small pegs in the centre (keep the centre calm and empty)`.
- `prop_spare_gear_s/m/l.png` — `single brass gears, front view, three sizes with radius ratio 1:2:3`.
- `prop_clock_box_s/m/l.png` — `wooden clock boxes, side view, three sizes, a small dog could climb them like steps`.
- `prop_cage_stopper.png` — `a small brass gear-shaped stopper pin`.
- `prop_shovel_in_drift.png` — `a snow shovel stuck upright in a big snowdrift`.
- `prop_bulb_red.png`, `prop_bulb_gold.png`, `prop_bulb_blue.png` — `old glass light bulbs with red / golden / icy-blue glass`.
- `bg_forest.png` — фон: `a dark snowy forest path lit by a soft star glow that splits into THREE paths: left, straight ahead into the depth, right. Not scary`.
- `prop_branch_snowfall_sheet.png` — 4 кадра 4×1: `snow falling off a fir branch`.
- **Проверка:** на `bg_tower_mechanism` три пустых места читаются сразу; у шестерёнок и коробок одинаковая рисовка и разные размеры.

### T16. Интерфейс
`ui_note.png` (записка «М.»: сложенный листок кремовой бумаги, без текста) · `ui_dialog_frame.png` и `ui_inventory_bar.png`
(рамки в духе титров старого кино, орнамент, кремовая бумага, середина пустая) · `ui_courier_window.png` (рамка старинного
бланка телеграммы, праздничная, пустая) · `cursor_*.png` 32×32 (рука, лупа, шестерёнка, облачко речи, стрелка выхода) ·
`logo_bg.png` (фон для логотипа; надпись «Операция: Новый год» наберём шрифтом в игре — ChatGPT путает буквы).

---

## Часть 6. Чек-лист автора

- [ ] T01 площадь — ЭТАЛОН СТИЛЯ утверждён
- [ ] T02 Ксюша-эталон · [ ] T03 три куклы (бок, анфас, спина) · [ ] T04 головы и позы
- [ ] T05 шпиц
- [ ] T06 квартира · [ ] T07 улица, Часовня, Улитка
- [ ] T08 площадь · [ ] T09 ярмарка · [ ] T10 фабрика · [ ] T11 экспресс
- [ ] T12 Света, ворота · [ ] T13 лес, пещера, Василиса · [ ] T14 финал
- [ ] T15 предметы · [ ] T16 интерфейс
- [x] T17 · [x] T18 Ксюша и шпиц · [x] T19 главные герои · [ ] T20 остальные жители · [x] T21 реквизит
- [ ] T22 занятия жителей (Ксюша+шпиц · Часовня · площадь · Света · ярмарка · фабрика · экспресс · сова)
- [ ] T23 панорамы (площадь · ресторан · ярмарка · цех · перрон)
- [ ] T24 башня, головоломки, реквизит, лес

**Сейчас главное — T22, затем T23 и T24.** Если лимит картинок кончился — новый чат: загрузи этот файл, эталоны и
напиши «Продолжай с задачи T22 (раздел <персонаж>). Соблюдай Часть 0».

---

## Приложение. Куда класть файлы (для автора и кода)

```
public/assets/img/
  backgrounds/   bg_*.png, fg_*.png, close_*.png
  characters/    <персонаж>_*_sheet.png, <персонаж>_frozen.png (листы кадров)
  props/         prop_*.png, anim_*.png
  portraits/     portrait_*.png     (256×256)
  items/         item_*.png, clue_*.png (128×128)
  ui/            ui_*.png, cursor_*.png, logo_bg.png
refs/ (не в игру)  ref_*_sheet.png, *_rig_sheet.png, *_assembled.png — эталоны
```
Ключи в `public/data/assets.json` код подключит при переходе на v2.

## Открытые вопросы

| ID | Вопрос | Предложение Claude |
|---|---|---|
| AB-1 | Вид сбоку вместо изометрии | Да (§1.3) |
| AB-2 | Анимация куклой из деталей вместо кадров | Да (§3) — проверить на Ксюше первой |
| AB-3 | Внешность подруг | По роли; если есть фото — по фото |
| AB-4 | Образ Ксюши | Решено 28.11: по эталону `docs/refs/ksyusha_style_ref.png` (волнистые волосы, тёмно-коричневый пуховик) |
