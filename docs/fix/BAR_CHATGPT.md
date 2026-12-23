# Бар «Без пяти»: 8 картинок для ChatGPT

> Приложить: `docs/prompts/layouts/bar/refs/bar/` (6 файлов).
> Промпт целиком копируется одним сообщением.

```text
Нарисуй 8 картинок для новогодней сказочной игры-квеста. Одна генерация — одна картинка. Иди по порядку, вопросов не задавай, «ок» не жди. После каждой напиши её номер и имя файла. Проверь картинку по строке «Следи», при ошибке переделай, но не больше двух раз. Если за один ответ всё не поместилось, закончи строкой «Дальше: 51.N».

Приложены 6 образцов:
1_layout — где что стоит в баре. Бери только расположение, это черновик.
2_style_background — манера фонов. 3_style_portrait — манера героев и кадр портрета.
4_hmurych, 5_shkoda, 6_folga — кто эти герои. Это плоские черновики: сохрани облик и цвета, но перерисуй подробно и живо, в манере образца 3.

СТИЛЬ для всех картинок: hand-painted 2D cartoon art for a cozy winter fairy-tale point-and-click adventure. Lively dark-brown ink outline of varying weight, rich painted texture, soft shading, warm lantern light. Match references 2 and 3. Original characters, not resembling any existing cartoon or film character. AVOID: letters, numbers, UI, photorealism, 3D render, watermark.
Герои и предметы: настоящий прозрачный фон, без тени на полу и свечения вокруг, ничего не обрезано краем, кроме указанного среза.

51.1 bg_bar_t23.png — фон, 16:9, непрозрачный
Interior of a small grumpy cellar bar, straight front view, no characters. Positions exactly as in 1_layout: teal arched door with a round window on the left; wooden sign with a crossed-out fir tree; long wooden counter in the centre with an empty top; shelves of mismatched bottles with blank labels behind it; round wall clock showing five minutes to twelve, tick marks only; big stone stove with fire on the right; two teal hanging lamps. Dark wood panels, plank floor. No garlands, no festive decorations.
Следи: верхний край стойки на 56% высоты, низ стойки на 78%, пол перед ней пустой, на часах нет цифр.

51.2 hmurych_idle.png — бармен, 1024×1024
A stout old badger bartender, waist-up, facing the viewer. White face with two dark stripes over the eyes, small round ears, heavy pale eyebrows, tired bags under the eyes, downturned mouth, grey fur, plum-purple waistcoat with brass buttons over a cream shirt. Grumpy but likeable. He wipes a wooden mug with a cloth. The body is cut by one straight horizontal line at the waist.
Следи: нижний срез ровный, он встанет на край стойки.

51.3 shkoda_idle.png — саламандра-озорница, 1024×1024
A small mischievous fire salamander sitting upright, full body: smooth maroon skin with yellow spots, wide flat head, no ears, bulging yellow eyes with vertical pupils, wide toothless grin, orange tongue, pale orange belly, short legs, long curled tail. She holds a round cardboard coaster with a bite taken out of it.
Следи: ушей и шерсти нет, хвост виден целиком.

51.4 folga_idle.png — ёлочная игрушка-старушка, 1024×1536
An elderly talking Christmas ornament, full body: a walnut wrapped in crumpled gold foil, small metal hanging loop on top, sage-green polka-dot headscarf, round lilac glasses, thin wire arms and legs, lilac shoes. Kind and sly. She sits on a tall round red bar stool and raises a small wooden cup.
Следи: ножки табурета стоят на одной линии у нижнего края.

51.5 portrait_hmurych.png, 51.6 portrait_shkoda.png, 51.7 portrait_folga.png — портреты, 1024×1024, прозрачный фон
Head and shoulders of the character from 51.2, 51.3 and 51.4: same face, colours and clothes as in the finished picture. Large in frame like 3_style_portrait, cut straight by the bottom edge. Expressions: Hmurych sulks, Shkoda grins, Folga smiles knowingly.
Следи: это тот же герой, что на готовой фигуре; лицо читается в размере 150 пикселей.

51.8 prop_bar_coaster.png — подставка под кружку, 1024×1024
A round cardboard beer coaster lying flat, seen from a low angle, slightly worn, with a crossed-out green fir tree and a red rim. Fills most of the frame.
Следи: букв нет, перечёркнутая ёлка узнаётся сразу.
```
