#!/usr/bin/env python3
"""
Тяжёлые PNG из манифеста → WebP (качество 90, прозрачность без потерь). Сжатие в 4–6 раз, игра грузится быстрее.

    python3 tools/assets/png_to_webp.py            # перегнать и поправить public/data/assets.json
    python3 tools/assets/png_to_webp.py --dry-run  # только показать, что будет перегнано

Перегоняются картинки (image / spritesheet / atlas) больше MIN_BYTES. PNG удаляется, путь в манифесте
меняется на .webp; JSON атласа лежит рядом под тем же именем и не меняется. Новые PNG от художника можно
класть как раньше — и снова запустить скрипт. Замена готовой картинки: положить новый PNG рядом с WebP под тем же
именем (`bg_square_t23.png` рядом с `bg_square_t23.webp`) и запустить скрипт — он перегонит PNG поверх WebP.

Миниатюры Дневника (`img/diary/*.webp`, ширина 640) делаются из фонов, перечисленных в DIARY.
"""
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / 'public/assets'
MANIFEST = ROOT / 'public/data/assets.json'
MIN_BYTES = 200_000
QUALITY = 90
DIARY_WIDTH = 640
# Картинки страниц Дневника (src/game/notebook/view.ts): имя миниатюры ← фон.
DIARY = {
    'home': 'bg_apartment_t23', 'snail': 'bg_chapel_t23', 'tower': 'bg_tower_mechanism_t23',
    'fair': 'fair_lit', 'factory': 'bg_factory_hall_wide', 'express': 'bg_train_dining_t23',
    'sveta': 'bg_square_tree_t23', 'forest': 'bg_forest_t23', 'cave': 'bg_cave_t23',
    'midnight': 'bg_square_midnight_t23',
}


def save_webp(im: Image.Image, out: Path) -> None:
    if im.mode not in ('RGB', 'RGBA'):
        im = im.convert('RGBA' if 'A' in im.getbands() or 'transparency' in im.info else 'RGB')
    # exact: цвет под прозрачными пикселями не портится — без тёмной каймы на краях спрайтов.
    im.save(out, 'WEBP', quality=QUALITY, method=6, exact=im.mode == 'RGBA')


def entry_blocks(raw: str):
    """Позиции объектов массива entries в тексте манифеста (чтобы править путь, не трогая форматирование)."""
    start = raw.index('[', raw.index('"entries"')) + 1
    depth, in_str, esc, s = 0, False, False, 0
    for i in range(start, len(raw)):
        c = raw[i]
        if in_str:
            if esc:
                esc = False
            elif c == '\\':
                esc = True
            elif c == '"':
                in_str = False
            continue
        if c == '"':
            in_str = True
        elif c == '{':
            if depth == 0:
                s = i
            depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0:
                yield s, i + 1
        elif c == ']' and depth == 0:
            return


def main(dry: bool) -> None:
    raw = MANIFEST.read_text(encoding='utf8')
    edits = []
    before = after = 0
    paths = []   # один файл может служить нескольким записям (позы одного листа)
    for s, e in entry_blocks(raw):
        entry = json.loads(raw[s:e])
        if entry['kind'] != 'audio' and entry['path'] not in paths:
            paths.append(entry['path'])
    for path in paths:
        if path.endswith('.webp'):
            # Замена готовой картинки: новый PNG положили рядом под тем же именем — перегоняем поверх WebP.
            png = (ASSETS / path).with_suffix('.png')
            if png.exists():
                print(f'{path} ← {png.name}')
                if not dry:
                    with Image.open(png) as im:
                        save_webp(im, ASSETS / path)
                    png.unlink()
            continue
        src = ASSETS / path
        if not path.endswith('.png') or not src.exists() or src.stat().st_size < MIN_BYTES:
            continue
        out = src.with_suffix('.webp')
        if out.exists():
            print(f'пропуск {path}: {out.name} уже есть', file=sys.stderr)
            continue
        before += src.stat().st_size
        if not dry:
            with Image.open(src) as im:
                save_webp(im, out)
            after += out.stat().st_size
            src.unlink()
        old = f'"path": "{path}"'
        assert raw.count(old) >= 1, old
        edits.append((old, f'"path": "{path[:-4]}.webp"'))
        print(path)
    for old, new in edits:
        raw = raw.replace(old, new)
    if not dry:
        json.loads(raw)
        MANIFEST.write_text(raw, encoding='utf8')
        diary = ASSETS / 'img/diary'
        diary.mkdir(exist_ok=True)
        for name, bg in DIARY.items():
            src = next((p for p in (ASSETS / 'img/backgrounds').glob(f'{bg}.*') if p.suffix in ('.png', '.webp')), None)
            if src is None:
                print(f'нет фона {bg} для миниатюры {name}', file=sys.stderr)
                continue
            with Image.open(src) as im:
                h = round(im.height * DIARY_WIDTH / im.width)
                save_webp(im.convert('RGB').resize((DIARY_WIDTH, h), Image.LANCZOS), diary / f'{name}.webp')
    print(f'{len(edits)} файлов: {before / 1e6:.1f} МБ → {after / 1e6:.1f} МБ' if not dry else f'{len(edits)} файлов, {before / 1e6:.1f} МБ')


if __name__ == '__main__':
    main('--dry-run' in sys.argv)
