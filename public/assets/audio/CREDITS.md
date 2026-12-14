# Звук: источники и лицензии

Для каждого файла в `public/assets/audio/**` — одна строка: файл, источник (ссылка), автор, лицензия.
Предпочтительно CC0 (`docs/AUDIO_DESIGN.md` §3). Музыка — живые треки с OpenGameArt (не нейросеть); авторы CC-BY перечислены и в титрах игры
(`src/game/audio/musicCredits.ts`).

| Файл | Источник | Автор | Лицензия |
|---|---|---|---|
| `music/mus_menu.ogg`, `.m4a` | [Wintery Loop](https://opengameart.org/content/wintery-loop) | Emma_MA | CC0 |
| `music/mus_home.ogg`, `.m4a` | [Snowland (Snowland Loop)](https://opengameart.org/content/snowland-town) | Matthew Pablo, www.matthewpablo.com | CC-BY 3.0 |
| `music/mus_chapel.ogg`, `.m4a` | [Curious Critters (Extended)](https://opengameart.org/content/curious-critters), первые 2:00 с затуханием | Matthew Pablo, www.matthewpablo.com | CC-BY 3.0 |
| `music/mus_square.ogg`, `.m4a` | [winter wonderland](https://opengameart.org/content/winter-wonderland), первые 2:00 с затуханием | genaralskar | CC-BY 4.0 |
| `music/mus_fair.ogg`, `.m4a` | [Roll Up](https://opengameart.org/content/roll-up), первые 2:00 с затуханием | Yubatake | CC-BY 4.0 |
| `music/mus_factory.ogg`, `.m4a` | [Shake and Bake](https://opengameart.org/content/shake-and-bake) | Matthew Pablo, www.matthewpablo.com | CC-BY 3.0 |
| `music/mus_station.ogg`, `.m4a` | [Deliciously Sour](https://opengameart.org/content/deliciously-sour) | Matthew Pablo, www.matthewpablo.com | CC-BY 3.0 |
| `music/mus_express.ogg`, `.m4a` | [Trouble Makers (Cool/Riff-Jazz), Loopable](https://opengameart.org/content/trouble-makers-coolriff-jazz) | Matthew Pablo, www.matthewpablo.com | CC-BY 3.0 |
| `music/mus_forest.ogg`, `.m4a` | [Mushroom Dance](https://opengameart.org/content/mushroom-dance) | bart (ссылка на http://opengameart.org — по просьбе автора) | CC-BY 3.0 |
| `music/mus_cave.ogg`, `.m4a` | [Crystal Cave (Song18)](https://opengameart.org/content/crystal-cave-song18) | cynicmusic | CC0 |
| `music/mus_finale.ogg`, `.m4a` | [Lively Meadow (Song Loop B)](https://opengameart.org/content/lively-meadow-victory-fanfare-and-song) | Matthew Pablo, www.matthewpablo.com | CC-BY 3.0 |
| `sfx/voice_spitz.ogg`, `.m4a` | [Dog sounds](https://opengameart.org/content/dog-sounds), один лай (18,44–18,64 с) | pauliuw | CC0 |
| `sfx/voice_cat.ogg`, `.m4a` | [Meow](https://opengameart.org/content/meow) | ignasd | CC0 |
| `sfx/voice_crow.ogg`, `.m4a` | [Crow caw](https://opengameart.org/content/crow-caw) | zeroisnotnull | CC0 |
| `sfx/voice_grunt.ogg`, `.m4a` | [Dog Grunt](https://opengameart.org/content/dog-grunt) | qubodup | CC0 |
| `sfx/sfx_clock_tick.ogg` | Синтезирован для заставки L01 из затухающего сигнала | Проект | Собственный ассет проекта |
| `sfx/sfx_factory_door.ogg`, `sfx/sfx_factory_door.m4a` | Три синтезированные ноты для двери L04 | Проект | Собственный ассет проекта |
| `sfx/sfx_pipe_rotate.ogg`, `sfx/sfx_pipe_rotate.m4a` | Синтезированный щелчок трубы L04 | Проект | Собственный ассет проекта |
| `sfx/sfx_glaze_flow.ogg`, `sfx/sfx_glaze_flow.m4a` | Синтезированный звук пуска глазури L04 | Проект | Собственный ассет проекта |
| `sfx/sfx_train_horn.ogg`, `.m4a` | [Steam whistle](https://opengameart.org/content/steam-whistle) (`steam_whistle.wav`) + хвост реверберации | Bart Kelsey (bart) | CC0 |
| `sfx/sfx_steam_hiss.ogg`, `.m4a` | [Steam release sounds](https://opengameart.org/content/steam-release-sounds), маркеры 1 и 3 | Bart Kelsey (bart) | CC0 |
| `sfx/sfx_chuff_accel.ogg`, `.m4a` | Ритм «пых-пых» собран из [Steam release sounds](https://opengameart.org/content/steam-release-sounds) (маркер 2) и [Steam boiler sound loop](https://opengameart.org/content/steam-boiler-sound-loop) с синтезированным низким толчком | Bart Kelsey (bart); Проект | CC0 |
| `sfx/sfx_train_door.ogg`, `.m4a` | [100 CC0 metal and wood SFX](https://opengameart.org/content/100-cc0-metal-and-wood-sfx): `metal_slam_01`, `misc_02` | rubberduck | CC0 |
| `sfx/sfx_couplings.ogg`, `.m4a` | [100 CC0 metal and wood SFX](https://opengameart.org/content/100-cc0-metal-and-wood-sfx): `metal_hit_03/04`, `metal_sheet_01/05`, понижены | rubberduck | CC0 |
| `sfx/sfx_rails_clack.ogg`, `.m4a` | [100 CC0 metal and wood SFX](https://opengameart.org/content/100-cc0-metal-and-wood-sfx): `metal_hit_04`, понижен, ритм стыков | rubberduck | CC0 |
| `sfx/sfx_conductor_whistle.ogg`, `.m4a` | Синтезированный свисток кондуктора с трелью | Проект | Собственный ассет проекта |
| `sfx/sfx_wind_platform.ogg`, `.m4a` | Синтезированный ветер на перроне | Проект | Собственный ассет проекта |

Музыка: громкость приведена к −16 LUFS (пик ≤ −1,5 dBTP), длинные треки обрезаны до 2:00 с затуханием 3 с;
ogg — Vorbis q4, m4a — AAC 128 кбит/с. Изменений в самих композициях нет.

Звуки отправления экспресса собирает `tools/audio/build_express_departure.py` (исходники OpenGameArt скачиваются вручную, список — в шапке скрипта); превью всей сцены — `output/express_departure_preview.ogg`.
