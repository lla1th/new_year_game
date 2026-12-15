#!/usr/bin/env python3
"""
Лёгкие копии картинок и роликов для телефона (`public/assets/m/`) и их список `public/data/assets-mobile.json`.

    python3 tools/assets/make_mobile.py            # досоздать недостающие и устаревшие копии
    python3 tools/assets/make_mobile.py --force    # пересоздать все

Зачем: в видеопамяти картинка лежит распакованной (ширина × высота × 4 байта), фон 2880×1080 — 12 МБ,
а размер файла на это не влияет. iPhone закрывает страницу, когда ей не хватает памяти, и игра «сама
перезапускается». На телефоне игра грузит копии в SCALE от размера (памяти нужно в 2,25 раза меньше),
а движок растягивает их обратно до прежних размеров — координаты сцен и кадры анимаций не меняются
(`src/game/assets/mobile.ts`).

- image — уменьшается целиком;
- spritesheet — каждый кадр уменьшается отдельно и кладётся в ту же сетку (кадры не наползают друг на друга);
- atlas — уменьшается целиком, JSON атласа остаётся прежним (координаты в нём — в полном размере);
- маленькие картинки (меньше MIN_PIXELS) не трогаются: памяти почти не занимают, а мельчить их жалко;
- ролики — 1280×720: на телефоне они держатся в памяти целиком (`src/game/assets/preload.ts`).

Копия пересоздаётся, когда меняется исходный файл (в JSON записан его хэш; проверяет
tests/assets/mobileVariants.test.ts). Заменили картинку или ролик — запустите скрипт снова.
"""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / 'public/assets'
MANIFEST = ROOT / 'public/data/assets.json'
OUT_JSON = ROOT / 'public/data/assets-mobile.json'
MOBILE_DIR = 'm'
SCALE = 2 / 3
MIN_PIXELS = 512 * 512
QUALITY = 88
VIDEO_HEIGHT = 720
VIDEO_CRF = '28'


def digest(path: Path) -> str:
    return hashlib.sha1(path.read_bytes()).hexdigest()[:12]


def mobile_path(path: str) -> str:
    return f'{MOBILE_DIR}/{Path(path).with_suffix(".webp").as_posix()}'


def save_webp(im: Image.Image, out: Path) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    if im.mode not in ('RGB', 'RGBA'):
        im = im.convert('RGBA' if 'A' in im.getbands() or 'transparency' in im.info else 'RGB')
    im.save(out, 'WEBP', quality=QUALITY, method=6, exact=im.mode == 'RGBA')


def scaled(n: int) -> int:
    return max(1, round(n * SCALE))


def make_picture(entry: dict, src: Path, out: Path) -> dict:
    """Пишет копию и возвращает её описание (размеры исходника — те, что увидит движок)."""
    im = Image.open(src)
    im.load()
    w, h = im.size
    if entry['kind'] == 'spritesheet':
        fw, fh = entry['frameWidth'], entry['frameHeight']
        cols, rows = w // fw, h // fh
        mw, mh = scaled(fw), scaled(fh)
        sheet = Image.new(im.mode if im.mode in ('RGB', 'RGBA') else 'RGBA', (cols * mw, rows * mh), (0, 0, 0, 0))
        for r in range(rows):
            for c in range(cols):
                frame = im.crop((c * fw, r * fh, (c + 1) * fw, (r + 1) * fh)).resize((mw, mh), Image.LANCZOS)
                sheet.paste(frame, (c * mw, r * mh))
        save_webp(sheet, out)
        # Движок видит сетку целиком: без остатка справа/снизу, который в кадры не попадает.
        return {'width': cols * fw, 'height': rows * fh, 'frameWidth': mw, 'frameHeight': mh}
    save_webp(im.resize((scaled(w), scaled(h)), Image.LANCZOS), out)
    return {'width': w, 'height': h}


def make_video(src: Path, out: Path) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([
        'ffmpeg', '-v', 'error', '-y', '-i', str(src),
        '-vf', f'scale=-2:{VIDEO_HEIGHT}', '-c:v', 'libx264', '-preset', 'slow', '-crf', VIDEO_CRF,
        '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
        '-c:a', 'aac', '-b:a', '96k', str(out),
    ], check=True)


def main() -> None:
    force = '--force' in sys.argv
    old = json.loads(OUT_JSON.read_text()) if OUT_JSON.exists() else {}
    old_pictures, old_videos = old.get('pictures', {}), old.get('videos', {})
    pictures: dict = {}
    videos: dict = {}
    made = 0

    for entry in json.loads(MANIFEST.read_text())['entries']:
        if entry['kind'] == 'audio' or entry['path'] in pictures:
            continue
        src = ASSETS / entry['path']
        if not src.exists():
            continue
        with Image.open(src) as im:
            w, h = im.size
        if w * h < MIN_PIXELS:
            continue
        rel = mobile_path(entry['path'])
        out = ASSETS / rel
        sha = digest(src)
        prev = old_pictures.get(entry['path'])
        if not force and prev and prev.get('source') == sha and out.exists():
            pictures[entry['path']] = prev
            continue
        info = make_picture(entry, src, out)
        pictures[entry['path']] = {'path': rel, **info, 'source': sha}
        made += 1
        print(f'{entry["path"]} → {rel}')

    for src in sorted((ASSETS / 'video').glob('*.mp4')):
        rel = f'{MOBILE_DIR}/video/{src.name}'
        out = ASSETS / rel
        sha = digest(src)
        if not force and old_videos.get(src.stem) == sha and out.exists():
            videos[src.stem] = sha
            continue
        make_video(src, out)
        videos[src.stem] = sha
        made += 1
        print(f'video/{src.name} → {rel}')

    # Копии, исходников которых больше нет, — удалить, чтобы не ехали на сервер.
    keep = {ASSETS / p['path'] for p in pictures.values()} | {ASSETS / MOBILE_DIR / 'video' / f'{v}.mp4' for v in videos}
    for f in (ASSETS / MOBILE_DIR).rglob('*'):
        if f.is_file() and f not in keep:
            f.unlink()
            print(f'удалено {f.relative_to(ASSETS)}')

    data = {'scale': round(SCALE, 4), 'pictures': dict(sorted(pictures.items())), 'videos': dict(sorted(videos.items()))}
    OUT_JSON.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
    print(f'готово: пересоздано {made}, картинок {len(pictures)}, роликов {len(videos)}')


if __name__ == '__main__':
    main()
