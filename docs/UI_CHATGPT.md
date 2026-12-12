# Значки интерфейса и иконка игры — задание для ChatGPT (5 картинок)

> 11.12.2026. Статус: **[PROPOSED]**. Зачем: интерфейс переделан под телефон (кнопки HUD столбиком в поле
> сбоку от сцены) — подписи «Блокнот» и «Карта» туда не влезают, нужны значки. Шестерёнка паузы сейчас —
> растянутый курсор 32×32 (заменена временным векторным значком). Иконка игры для «На экран Домой» сейчас —
> кусок заставки меню.
> Всё остальное (вертикальная рамка инвентаря, раскладка, анимации) Claude сделал кодом — **рисовать не нужно**.

## 0. Для ChatGPT: что прочитать и откуда брать файлы

Репозиторий `lla1th/new_year_game`, **ветка `v0.0.2`**. Только читать, ничего не менять.
Прочитай только этот файл. **Не читай** `docs/archive/`.

**Эталоны стиля (открой и смотри на них, это главное):**
- `public/assets/img/ui/hud_highlight.png` — **готовый значок этого же набора** (лупа с искрой). Новые значки
  должны выглядеть как его братья: та же толщина тёмного контура, та же латунь, тот же объём и блик.
- `public/assets/img/ui/ui_inventory_bar.png`, `public/assets/img/ui/ui_dialog_frame.png` — латунь и винно-красный
  бархат интерфейса.
- `public/assets/img/ui/logo_bg.png` — заставка меню (для иконки игры).
- `docs/refs/ref_ksyusha_sheet.webp`, `docs/refs/ref_spitz_sheet.png` — Ксюша и шпиц (для иконки игры).

**Как работать.** Одна картинка за ответ → самопроверка по §3 → короткий отчёт (что нарисовано, что не получилось)
→ ждёшь «ок». Порядок 1 → 5. Нельзя писать в репозиторий — отдай PNG в чате с именем из заголовка, автор сохранит
сам в `docs/ui/` (Claude потом уменьшит и разложит по местам).

## 1. Общий блок промпта для значков 1–4

```
[UI_ICON]
STYLE: a single game UI icon from the same set as the attached reference icon (a brass magnifying glass with a
sparkle): hand-painted 2D cartoon style, bold dark-brown ink outline of even weight, polished warm brass / gold
metal with one soft highlight, deep wine-red and cream accents, soft painted shading in 2-3 tones. Cozy winter
fairy-tale toy look, like an icon of a European point-and-click adventure game.
FORMAT: square 1024x1024, fully TRANSPARENT background (alpha), the object centered, filling about 80% of the
canvas, slight 3/4 view like the reference. Must stay readable when shrunk to 48x48 px: one simple bold
silhouette, few details, strong contrast against a dark wine-red button.
AVOID: text, letters, numbers, background, frame, circle plate, drop shadow on the background, photorealism,
3D render, flat vector style, thin lines, many small details.
```

## 2. Картинки

### 1. `hud_pause.png` — пауза / настройки
`[UI_ICON]` + `SUBJECT: a single brass cogwheel (8 teeth) with a round hole in the center and a tiny snowflake
engraved on it.`
Где в игре: кнопка ⚙ справа сверху (на телефоне — внизу столбика кнопок).

### 2. `hud_notebook.png` — Блокнот (дневник, улики, цели)
`[UI_ICON]` + `SUBJECT: a small closed detective notebook with a wine-red leather cover, brass corners, a cream
paper edge, an elastic band and a short pencil tucked under the band.`
Где: кнопка «Блокнот». Обычный блокнот Ксюши в игре — `public/assets/img/props/prop_ksyusha_notebook.png`, значок
должен быть узнаваемо «тем же» блокнотом.

### 3. `hud_map.png` — карта города
`[UI_ICON]` + `SUBJECT: a folded paper town map in three panels, cream paper with a dotted red route and a tiny
brass pin with a red head stuck in it.`
Где: кнопка «Карта».

### 4. `hud_hint_frame.png` — рамка для портрета-подсказки шпица *(необязательно, если останется время)*
`[UI_ICON]` + `SUBJECT: an empty round brass medallion frame with a small bone-shaped ornament at the bottom, the
inside of the frame is fully TRANSPARENT (a hole), so a portrait can be placed under it.`
Где: кнопка-шпиц (подсказка). Сейчас там просто портрет шпица.

### 5. `app_icon.png` — иконка игры на экране телефона
Отдельный промпт (не `[UI_ICON]`):
```
STYLE: hand-painted 2D European cartoon adventure game art, same artist as the attached menu background and
character sheets; dark ink outlines, soft painted shading, warm saturated colors.
SUBJECT: app icon of the game. Close-up of the snowy clock tower from the attached menu background at night, the
clock face shows 23:59, warm golden windows, falling snow; in the front, bottom-left, the head and shoulders of
{KSYUSHA} looking up at the clock with a curious smile, and the fluffy cream spitz dog peeking next to her.
FORMAT: square 1024x1024, the background fills the whole square edge to edge (no transparency, no rounded corners
— the phone rounds them itself). Everything important stays inside the central circle of 80% diameter (Android
cuts the corners). Readable at 60x60 px: big shapes, strong silhouette of the tower, high contrast.
AVOID: text, letters, logo, numbers other than the clock face, frame, border, photorealism, 3D render, anime.
```
`{KSYUSHA}` — как в эталоне `docs/refs/ref_ksyusha_sheet.webp`: рыжие волнистые волосы, тёмная шапка с ушками,
розово-красный шарф, тёмная куртка; варежек нет.

## 3. Самопроверка перед отдачей

- Фон **прозрачный** (значки 1–4); на иконке 5 — фон до краёв, главное в центральном круге 80 %.
- Уменьши картинку мысленно до 48×48: силуэт читается? Нет мелочей, которые превратятся в кашу?
- Контур, латунь и блик — как у `hud_highlight.png`; значки 1–3 выглядят как один набор.
- Нет букв, цифр (кроме циферблата на иконке 5), подписей, водяных знаков.

## 4. Для Claude: куда положить картинки

| Картинка | Куда | Что поменять в коде |
|---|---|---|
| `hud_pause.png` | `public/assets/img/ui/hud_pause.png` (192×192) | `Hud.vue`: временный `<svg class="gear">` → `<img>` |
| `hud_notebook.png` | `public/assets/img/ui/hud_notebook.png` (192×192) | `Hud.vue`: `<svg class="glyph">` у Блокнота → `<img>` |
| `hud_map.png` | `public/assets/img/ui/hud_map.png` (192×192) | `Hud.vue`: `<svg class="glyph">` у Карты → `<img>` |
| `hud_hint_frame.png` | `public/assets/img/ui/hud_hint_frame.png` (192×192) | `Hud.vue`: рамка поверх портрета шпица |
| `app_icon.png` | `public/icons/icon-512.png`, `icon-192.png`, `apple-touch-icon.png` (180), `public/favicon.png` (32) | ничего: `manifest.webmanifest` и `index.html` уже ссылаются на эти файлы |
