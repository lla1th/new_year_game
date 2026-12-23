# Вывеска бара «Без пяти» на площади: 2 картинки для ChatGPT

> Приложить: `docs/prompts/layouts/bar/refs/sign/` (3 файла).
> Промпт целиком копируется одним сообщением. Готовые PNG положить в `docs/chatgpt_out/`.
> В игре вывеска висит над бирюзовой дверью. До победы в дуэли с Хмурычем она погашена, после — загорается.
> Покачивание, мерцание фонариков и пар над кружкой сделает код, листы анимации не нужны.

```text
Нарисуй 2 картинки для новогодней сказочной игры-квеста: вывеску маленького ворчливого бара. Одна генерация — одна картинка. Иди по порядку, вопросов не задавай, «ок» не жди. После каждой напиши её номер и имя файла. Проверь по строке «Следи», при ошибке переделай, но не больше двух раз.

Приложены 3 образца:
1_place — дом на площади. Розовая рамка показывает, где вывеска будет висеть и какого она размера. Саму рамку, дом и гирлянду не рисуй.
2_house — тот же дом без рамки: бери отсюда манеру, контур, дерево, металл и свет.
3_bar — бар внутри: бери отсюда характер, бирюзовый цвет ламп и часы, на которых без пяти двенадцать.

СТИЛЬ: hand-painted 2D cartoon art for a cozy winter fairy-tale point-and-click adventure. Lively dark-brown ink outline of varying weight, rich painted texture, soft shading. Match references 2 and 3. AVOID: any letters or numbers, UI, photorealism, 3D render, watermark, characters, faces, festive decorations.

ФОН ОБЕИХ КАРТИНОК: настоящий прозрачный, без шахматки, без тени и без светового ореола вокруг вывески. Размер 1536×1024.

53.1 bar_sign_off.png — вывеска погашена
A small hanging pub sign, straight front view, no perspective. A sturdy dark wooden board with a carved, slightly crooked arched top and a brass rim hangs on two short iron chains. The chains go straight up and end at two small iron hooks at the very top of the picture. On the board there is ONE big carved and painted emblem: a wooden beer mug with brass hoops, and the front of the mug is a round cream clock face. Clock face: twelve short tick marks, no numerals. The long minute hand points to 11, the short hour hand points almost to 12. Teal painted background behind the mug. On each side edge of the board there is one tiny teal lantern, both switched off, dark glass. A thin cap of snow on the top edge, one small icicle. One lower corner of the board is bitten off by small round teeth. Muted night colours, no glow.
Следи: стрелки показывают без пяти двенадцать; букв и цифр нет; кружка занимает больше половины доски и узнаётся в размере 80 пикселей; обе цепи целы и доходят до верхнего края; вокруг прозрачно.

53.2 bar_sign_on.png — вывеска горит. Это правка готовой 53.1
Edit picture 53.1. Keep everything in exactly the same place, same size and same outline: board, chains, mug, clock hands, snow, icicle, bitten corner. Change ONLY the light: both tiny lanterns are lit with warm amber light, the clock face glows softly from inside, warm highlights appear on the wood, the brass hoops and the snow next to the lanterns. No light halo outside the outline of the sign.
Следи: если наложить 53.2 на 53.1, контуры совпадают; изменился только свет; вокруг по-прежнему прозрачно.
```

## Для подключения (Claude)

- Спрайт на площади `bar_sign_square`, верх цепей в точке (380, 452), ширина примерно 150–160 px; рамка в образце — x 300–460, y 452–556.
- Погашена до `SQUARE_BAR_DUEL_WON`, затем горит. Ось качания — верхний край. Проверить, что вывеска не закрывает щелчок по двери.
