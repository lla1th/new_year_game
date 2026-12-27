#!/usr/bin/env python3
"""
Картинки ChatGPT из `docs/chatgpt_out/` → игра: обрезка, нарезка листов на ровные кадры, WebP, записи в assets.json.

    python3 tools/assets/import_chatgpt.py            # всё
    python3 tools/assets/import_chatgpt.py pz_gears   # только имена с этим началом

Загадки и крупные планы помечены в манифесте `"levels": ["demand"]`: они грузятся, когда экран открывается,
и выгружаются при закрытии (`OverlayScene`), поэтому не занимают память района. После скрипта запусти
`tools/assets/make_mobile.py` — он сделает копии для телефона.

Лист (`SHEETS`): каждая клетка обрезается по краю рисунка, все уменьшаются в одно число раз и встают в кадры одного
размера — по центру (`c`) или на нижний край (`b`).
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageFilter
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'docs/chatgpt_out'
IMG = ROOT / 'public/assets/img'
MANIFEST = ROOT / 'public/data/assets.json'
QUALITY = 90

BACKGROUNDS = ['gears', 'signals', 'bake', 'verdict', 'deduce', 'frost', 'wires', 'sacks', 'hide', 'lock', 'tracks']
CLUES = ['snowflake', 'hatbox', 'snapshot', 'ticket', 'tea', 'salt', 'slippers', 'cracker', 'watch']
# имя: (столбцы, строки, ширина кадра, высота кадра, выравнивание)
SHEETS = {
    'pz_signals_lamp': (2, 1, 240, 360, 'c'),
    'pz_bake_cookies': (3, 3, 240, 240, 'c'),
    'pz_bake_cutters': (3, 1, 200, 200, 'c'),
    'pz_frost_pieces': (3, 2, 128, 128, 'c'),
    'pz_frost_ice': (2, 1, 160, 160, 'c'),
    'pz_frost_tools': (3, 1, 160, 160, 'c'),
    'pz_wires_bulbs': (3, 2, 160, 240, 'c'),
    'pz_sacks_set': (3, 2, 300, 300, 'b'),
    'pz_tracks_prints': (3, 2, 200, 256, 'c'),
    'pz_verdict_cards': (2, 2, 480, 320, 'c'),
    'pz_hide_cookies': (6, 2, 184, 416, 'b'),
    'pz_hide_pryanya': (3, 1, 256, 512, 'b'),
    'pz_gallery_posters': (3, 1, 320, 640, 'c'),
}
# имя: (папка, наибольшая ширина, наибольшая высота) — одна вещь, обрезана по краю рисунка
SINGLES = {
    'pz_bake_tray': ('puzzles', 1100, 520),
    'pz_lock_plate': ('puzzles', 1000, 1000),
    'pz_ask_notebook': ('puzzles', 1200, 1100),
    'ui_btn_gold': ('ui', 700, 200),
    'ui_btn_red': ('ui', 700, 200),
    'ui_btn_round': ('ui', 288, 288),
    'ui_slot': ('ui', 256, 256),
    'hud_bag': ('ui', 192, 192),
    'hud_bark': ('ui', 192, 192),
    'ui_checkpoint': ('ui', 192, 192),
    'ui_scroll_thumb': ('ui', 96, 400),
    'ui_slider_knob': ('ui', 128, 128),
    'ui_icon_close': ('ui', 128, 128),
    'ui_icon_next': ('ui', 128, 128),
}
# Из интерфейса канвасу нужны только эти; остальное берёт CSS.
CANVAS_UI = {'ui_btn_gold', 'ui_btn_red', 'ui_btn_round', 'ui_icon_close'}


def alpha_box(im: Image.Image):
    return im.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()


def save(im: Image.Image, rel: str) -> str:
    out = IMG / rel
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, 'WEBP', quality=QUALITY, method=6, exact=im.mode == 'RGBA')
    return f'img/{rel}'


def fit(im: Image.Image, w: int, h: int) -> Image.Image:
    k = min(w / im.width, h / im.height, 1)
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)


def sheet(name: str) -> Image.Image:
    cols, rows, fw, fh, align = SHEETS[name]
    src = Image.open(SRC / f'{name}.png').convert('RGBA')
    cells = []
    for r in range(rows):
        for c in range(cols):
            cell = src.crop((src.width * c // cols, src.height * r // rows, src.width * (c + 1) // cols, src.height * (r + 1) // rows))
            box = alpha_box(cell)
            cells.append(cell.crop(box) if box else None)
    pad = 2
    k = min(min((fw - 2 * pad) / c.width, (fh - 2 * pad) / c.height) for c in cells if c)
    out = Image.new('RGBA', (cols * fw, rows * fh), (0, 0, 0, 0))
    for i, cell in enumerate(cells):
        if cell is None:
            continue
        cell = cell.resize((round(cell.width * k), round(cell.height * k)), Image.LANCZOS)
        y = fh - pad - cell.height if align == 'b' else (fh - cell.height) // 2
        out.paste(cell, (i % cols * fw + (fw - cell.width) // 2, i // cols * fh + y))
    return out


def hide_runner(im: Image.Image) -> Image.Image:
    """Снимок Пломбира: беглец за окном — тёмный силуэт. На рисунке видна мордочка, а это разгадка."""
    k = im.width / 1672
    box = tuple(round(v * k) for v in (646, 226, 838, 362))
    part = im.crop(box)
    a = np.array(part).astype(np.int16)
    figure = Image.fromarray(((a[..., 2] - a[..., 0] < 62) * 255).astype(np.uint8))
    mask = figure.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.6))
    part.paste(Image.new('RGB', part.size, (14, 18, 48)), (0, 0), mask)
    im.paste(part, box[:2])
    return im


def scroll_parts() -> None:
    """Бегунок тянется по высоте, а снежинка — нет: гладкая капсула и снежинка отдельно."""
    im = Image.open(IMG / 'ui/ui_scroll_thumb.webp').convert('RGBA')
    y0, y1 = round(im.height * .36), round(im.height * .64)
    save(im.crop((0, y0, im.width, y1)), 'ui/ui_scroll_flake.webp')
    row = im.crop((0, y0 - 4, im.width, y0 - 3)).resize((im.width, y1 - y0))
    im.paste(row, (0, y0))
    save(im, 'ui/ui_scroll_thumb.webp')


def star_give() -> str:
    """Фифа со звездой — в той же рамке, что `fifa_stand` (вдвое крупнее), ступни на том же месте."""
    im = Image.open(SRC / 'fifa_star_give.png').convert('RGBA')
    im = fit(im.crop(alpha_box(im)), 340, 616)
    out = Image.new('RGBA', (340, 616), (0, 0, 0, 0))
    out.paste(im, (340 - im.width - 2, 616 - im.height))
    return save(out, 'characters/fifa_star_give.webp')


def main(prefix: str) -> None:
    entries: dict = {}

    def add(key: str, path: str, level: str = 'demand', **more) -> None:
        entries[key] = {'key': key, 'path': path, 'kind': 'spritesheet' if more else 'image', 'levels': [level], **more}

    for key, folder in [(f'pz_{n}_bg', 'puzzles') for n in BACKGROUNDS] + [(f'clue_close_{n}', 'clues') for n in CLUES]:
        if key.startswith(prefix):
            im = Image.open(SRC / f'{key}.png').convert('RGB')
            add(key, save(hide_runner(im) if key == 'clue_close_snapshot' else im, f'{folder}/{key}.webp'))
    for key, (_, _, fw, fh, _) in SHEETS.items():
        if key.startswith(prefix):
            add(key, save(sheet(key), f'puzzles/{key}.webp'), frameWidth=fw, frameHeight=fh)
    for key, (folder, w, h) in SINGLES.items():
        if not key.startswith(prefix):
            continue
        im = Image.open(SRC / f'{key}.png').convert('RGBA')
        path = save(fit(im.crop(alpha_box(im)), w, h), f'{folder}/{key}.webp')
        if folder == 'puzzles':
            add(key, path)
        elif key in CANVAS_UI:
            add(key, path, 'common')
        elif key == 'ui_scroll_thumb':
            scroll_parts()
    if 'fifa_star_give'.startswith(prefix):
        add('fifa_star_give', star_give(), 'STATION')

    raw = MANIFEST.read_text(encoding='utf8')
    known = {e['key'] for e in json.loads(raw)['entries']}
    new = [json.dumps(e, ensure_ascii=False) for k, e in entries.items() if k not in known]
    if new:
        end = raw.rindex('}', 0, raw.rindex(']')) + 1
        raw = raw[:end] + ',\n  ' + ',\n  '.join(new) + raw[end:]
        json.loads(raw)
        MANIFEST.write_text(raw, encoding='utf8')
    print(f'картинок {len(entries)}, новых записей {len(new)}')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '')
