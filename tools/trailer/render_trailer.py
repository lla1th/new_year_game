#!/usr/bin/env python3
"""Трейлер игры (trailer.mp4) для Ксюши: без спойлеров, ≈60 с, 16:9.

Нарезка из готовых роликов public/assets/video/*.mp4 + плашки шрифтом игры (Shantell Sans) + тизеры
(экспресс, Призрак М.) + название и «Скоро!». Финальные ролики (звезда, полночь, слёзы, «Все дома»,
подарки Брюзгину) не используются — там развязка.

    python3 tools/trailer/render_trailer.py              # → output/trailer.mp4
    python3 tools/trailer/render_trailer.py --sheet      # + контактный лист output/trailer_sheet.jpg
Нужны: Python 3, Pillow, ffmpeg, fonttools+brotli (иначе шрифт плашек будет Pangolin).
"""
from __future__ import annotations

import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'cutscenes'))
import render_intro as R                                    # noqa: E402  шрифт и звуковые слова

ROOT = R.ROOT
VID = ROOT / 'public/assets/video'
IMG = ROOT / 'public/assets/img'
INTRO = ROOT / 'docs/cutscenes/intro'
MUSIC = ROOT / 'public/assets/audio/music/mus_fair.ogg'
OUT = ROOT / 'output/trailer.mp4'
W, H, FPS = 1600, 900, 24
CLIP_VOL, MUSIC_VOL = 0.30, 0.85

# ('clip', ролик, начало, длительность, плашка | None)
# ('card', картинка-фон | None, длительность, плашка, zoom: 1 → 1+zoom)
SEGMENTS = [
    ('clip', 'intro', 0.6, 5.4, None),                                  # городок Полночье
    ('clip', 'intro', 56.0, 3.2, None),                                 # тик… тик… 23:59
    ('clip', 'intro', 60.4, 4.4, None),                                 # «В 23:59 время остановилось»
    ('clip', 'intro', 68.0, 3.0, None),                                 # Ксюша: ?!
    ('card', None, 2.2, 'Только Ксюша может всё исправить', 0.0),
    ('clip', 'street', 0.6, 2.4, None),                                 # выбегает из дома
    ('clip', 'street', 14.0, 3.0, None),                                # бег со шпицем
    ('clip', 'fair_lights', 0.8, 1.7, None),                            # ЩЁЛК!
    ('clip', 'fair_lights', 11.6, 2.0, None),                           # огни ярмарки
    ('clip', 'fair_lights', 14.0, 3.0, 'Разбуди замёрзший город'),      # Света оттаивает
    ('clip', 'pryanya_ride', 10.0, 2.0, None),                          # Пряня: Дзынь!
    ('clip', 'pryanya_ride', 19.0, 2.4, None),                          # ВЖУ-У-УХ
    ('clip', 'pryanya_ride', 25.0, 1.6, None),                          # БУМ!
    ('clip', 'sleigh_park', 5.0, 3.0, None),                            # Ксюша на санях
    ('clip', 'cage_trap', 13.6, 2.8, None),                             # Тик и Так: по рукам!
    ('clip', 'cage_trap', 29.6, 1.6, None),                             # БДЫЩ!
    ('clip', 'street', 22.0, 2.8, 'Найди улики'),                       # шпиц учуял след
    ('clip', 'intro', 32.4, 3.4, ('Кто заморозил город?', 130)),               # театр теней
    ('card', INTRO / 'i04_station.png', 3.4, 'Убийство в Новогоднем экспрессе?..', 0.12),
    ('card', '__ghost', 3.0, 'За тобой кто-то следит…', 0.06),
    ('clip', 'intro', 79.8, 3.6, None),                                 # «Операция: Новый год»
    ('card', '__final', 3.6, None, 0.04),                               # Скоро!
]


def run(cmd: list[str]):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f'ffmpeg упал:\n{" ".join(cmd)}\n{r.stderr[-2000:]}')


def fit(im: Image.Image, w=W, h=H) -> Image.Image:
    """Обрезка по центру до w×h."""
    im = im.convert('RGBA')
    s = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def title_overlay(text: str, y: int = 760, size: int = 78) -> Image.Image:
    """Прозрачный кадр с большой надписью в стиле звуковых слов роликов."""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    word = R.sfx_word(text, size)
    if word.width > W - 120:                                  # длинная фраза — мельче
        word = word.resize((W - 120, round(word.height * (W - 120) / word.width)), Image.LANCZOS)
    # мягкая тёмная подложка, чтобы читалось на любом кадре
    band = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(band)
    d.ellipse((W / 2 - word.width * 0.62, y - word.height * 0.9, W / 2 + word.width * 0.62, y + word.height * 0.9),
              fill=(10, 6, 24, 150))
    band = band.filter(ImageFilter.GaussianBlur(40))
    im.alpha_composite(band)
    im.alpha_composite(word, (round(W / 2 - word.width / 2), round(y - word.height / 2)))
    return im


def ghost_bg() -> Image.Image:
    bg = fit(Image.open(IMG / 'backgrounds/bg_forest_t23.webp'))
    bg = Image.blend(bg, Image.new('RGBA', bg.size, (8, 14, 40, 255)), 0.35)
    m = Image.open(IMG / 'characters/m_shadow_peek.png').convert('RGBA')
    m = m.resize((round(m.width * 1.55), round(m.height * 1.55)), Image.LANCZOS)
    a = m.getchannel('A')
    glow = Image.new('RGBA', m.size, (150, 210, 255, 0))
    glow.putalpha(a.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(10)))
    x, y = W - m.width - 150, 560 - m.height // 2 - 40
    bg.alpha_composite(glow, (x, y))
    bg.alpha_composite(glow, (x, y))
    bg.alpha_composite(m, (x, y))
    return bg


def final_bg(tmp: Path) -> Image.Image:
    still = tmp / 'final_still.png'
    run(['ffmpeg', '-v', 'error', '-y', '-ss', '83.3', '-i', str(VID / 'intro.mp4'), '-frames:v', '1', str(still)])
    bg = Image.open(still).convert('RGBA').resize((W, H), Image.LANCZOS)
    word = R.sfx_word('Скоро!', 120, fill=(255, 214, 120))
    bg.alpha_composite(word, (W // 2 - word.width // 2, 620))
    sub = R.sfx_word('Только для одной сыщицы', 64, fill=(240, 236, 255))
    bg.alpha_composite(sub, (W // 2 - sub.width // 2, 790))
    return bg


ENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-pix_fmt', 'yuv420p', '-r', str(FPS),
       '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-b:a', '160k']


def render_clip(i, name, start, dur, text, tmp: Path) -> Path:
    out = tmp / f'seg{i:02d}.mp4'
    cmd = ['ffmpeg', '-v', 'error', '-y', '-ss', str(start), '-t', str(dur), '-i', str(VID / f'{name}.mp4')]
    vf = f'[0:v]scale={W}:{H},fps={FPS},setsar=1[v0]'
    if text:
        ov = tmp / f'ov{i:02d}.png'
        text, y = text if isinstance(text, tuple) else (text, 760)
        title_overlay(text, y=y, size=88).save(ov)
        cmd += ['-loop', '1', '-t', str(dur), '-i', str(ov)]
        vf += f';[1:v]format=rgba,fade=in:st=0.15:d=0.35:alpha=1[t];[v0][t]overlay=0:0[v]'
    else:
        vf += ';[v0]null[v]'
    cmd += ['-filter_complex', vf + f';[0:a]aresample=48000,apad,atrim=0:{dur}[a]', '-map', '[v]', '-map', '[a]',
            '-t', str(dur), *ENC, str(out)]
    run(cmd)
    return out


def render_card(i, src, dur, text, zoom, tmp: Path) -> Path:
    out = tmp / f'seg{i:02d}.mp4'
    if src is None:
        bg = Image.new('RGBA', (W, H), (12, 14, 38, 255))
        d = ImageDraw.Draw(bg)
        for k in range(160):                                  # звёздное небо, как у титула вступления
            x, y = (k * 7919) % W, (k * 104729) % H
            r = 1 + (k % 3)
            d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 230, 120 + (k * 37) % 120))
    elif src == '__ghost':
        bg = ghost_bg()
    elif src == '__final':
        bg = final_bg(tmp)
    else:
        bg = fit(Image.open(src))
    if text:
        bg.alpha_composite(title_overlay(text, y=H // 2 if src is None else 760, size=110 if src is None else 88))
    still = tmp / f'card{i:02d}.png'
    big = bg.convert('RGB').resize((W * 2, H * 2), Image.LANCZOS)   # запас под плавный зум
    big.save(still)
    n = round(dur * FPS)
    z = f"1+{zoom}*on/{n}"
    vf = (f"zoompan=z='{z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s={W}x{H}:fps={FPS},"
          f"fade=in:st=0:d=0.25,fade=out:st={dur - 0.25}:d=0.25,setsar=1")
    run(['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-i', str(still),
         '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo',
         '-vf', vf, '-t', str(dur), '-map', '0:v', '-map', '1:a', *ENC, str(out)])
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--sheet', action='store_true', help='сделать контактный лист')
    args = ap.parse_args()
    if 'Pangolin' in R.font_path():
        print('[trailer] внимание: нет fonttools/brotli, плашки будут шрифтом Pangolin', file=sys.stderr)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        parts = []
        for i, seg in enumerate(SEGMENTS):
            parts.append(render_clip(i, *seg[1:], tmp) if seg[0] == 'clip' else render_card(i, *seg[1:], tmp))
            print(f'[trailer] {i + 1}/{len(SEGMENTS)}', file=sys.stderr)
        lst = tmp / 'list.txt'
        lst.write_text(''.join(f"file '{p}'\n" for p in parts))
        joined = tmp / 'joined.mp4'
        run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-c', 'copy', str(joined)])
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0',
                                    str(joined)], capture_output=True, text=True).stdout)
        af = (f'[0:a]volume={CLIP_VOL}[c];'
              f'[1:a]atrim=0:{dur},asetpts=N/SR/TB,volume={MUSIC_VOL},afade=in:d=1,afade=out:st={dur - 3}:d=3[m];'
              f'[c][m]amix=inputs=2:normalize=0,alimiter=limit=0.9[a]')
        run(['ffmpeg', '-v', 'error', '-y', '-i', str(joined), '-i', str(MUSIC),
             '-filter_complex', af + f';[0:v]fade=out:st={dur - 0.6}:d=0.6[v]',
             '-map', '[v]', '-map', '[a]', '-t', str(dur), *ENC, '-movflags', '+faststart', str(OUT)])
    print(f'[trailer] готово: {OUT} ({dur:.1f} с)')
    if args.sheet:
        sheet = OUT.with_name('trailer_sheet.jpg')
        run(['ffmpeg', '-v', 'error', '-y', '-i', str(OUT), '-vf',
             "fps=1,scale=320:-1,drawtext=text='%{pts\\:hms}':x=5:y=5:fontsize=18:fontcolor=yellow:box=1:boxcolor=black,"
             'tile=6x11', '-frames:v', '1', str(sheet)])
        print(f'[trailer] контактный лист: {sheet}')


if __name__ == '__main__':
    main()
