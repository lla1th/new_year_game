#!/usr/bin/env python3
"""
Страницы комиксов Альбома: `docs/comics/pages/<id>.png` → `public/assets/img/comics/<id>.webp` (1536×1024, WebP q90).

    python3 tools/comics/import_comics.py            # перегнать все страницы, что лежат в docs/comics/pages/
    python3 tools/comics/import_comics.py shadow     # только эти id
    python3 tools/comics/import_comics.py --check    # ничего не писать, только отчёт

`<id>` — id ачивки из `src/game/achievements/achievements.ts` (alarm, tangerine, … shadow, bowl, newyear).
Страница должна быть 3:2; при отклонении больше 3% скрипт срезает лишнее по центру и предупреждает — тогда
проверь глазами, не обрезались ли панели. Игре больше ничего не нужно: Альбом сам берёт картинку по id, а без неё
показывает заглушку. Порядок и проверка картинки — `docs/COMICS.md` §5.
"""
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PAGES = ROOT / 'docs/comics/pages'
OUT = ROOT / 'public/assets/img/comics'
SIZE = (1536, 1024)
QUALITY = 90
TOLERANCE = 0.03


def achievement_ids() -> list[str]:
    src = (ROOT / 'src/game/achievements/achievements.ts').read_text(encoding='utf8')
    return re.findall(r"\{ id: '([a-z]+)'", src)


def fit(im: Image.Image) -> tuple[Image.Image, str | None]:
    w, h = im.size
    target = SIZE[0] / SIZE[1]
    ratio = w / h
    note = None
    if abs(ratio - target) / target > TOLERANCE:
        note = f'пропорции {w}×{h} не 3:2 — срезано по центру, проверь панели'
        if ratio > target:
            nw = round(h * target)
            im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
        else:
            nh = round(w / target)
            im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    return im.convert('RGB').resize(SIZE, Image.LANCZOS), note


def main(argv: list[str]) -> int:
    check = '--check' in argv
    wanted = [a for a in argv if not a.startswith('--')]
    ids = achievement_ids()
    unknown = [p.stem for p in PAGES.glob('*.png') if p.stem not in ids] if PAGES.exists() else []
    for stem in unknown:
        print(f'?  {stem}.png — нет ачивки с таким id, пропущено')
    bad = [i for i in wanted if i not in ids]
    if bad:
        print(f'Нет таких id: {", ".join(bad)}. Есть: {", ".join(ids)}')
        return 1
    done = 0
    for cid in wanted or ids:
        src = PAGES / f'{cid}.png'
        if not src.exists():
            if wanted:
                print(f'-  {cid}: нет {src.relative_to(ROOT)}')
            continue
        im, note = fit(Image.open(src))
        out = OUT / f'{cid}.webp'
        if not check:
            OUT.mkdir(parents=True, exist_ok=True)
            im.save(out, 'WEBP', quality=QUALITY, method=6)
        print(f'ok {cid}: {src.relative_to(ROOT)} → {out.relative_to(ROOT)}' + (f'  ⚠ {note}' if note else ''))
        done += 1
    have = sorted(p.stem for p in OUT.glob('*.webp')) if OUT.exists() else []
    print(f'Готово: {done}. В игре есть комиксы: {len(have)}/{len(ids)}'
          + (f'; ждём: {", ".join(i for i in ids if i not in have)}' if len(have) < len(ids) else ''))
    return 1 if wanted and done < len(wanted) else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
