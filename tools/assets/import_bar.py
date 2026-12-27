#!/usr/bin/env python3
"""
Картинки бара и мини-игры «Ворчливая кружка» (`docs/fix/BAR_CHATGPT.md`, `BAR_DUEL_CHATGPT.md`) → игра.

    python3 tools/assets/import_bar.py     # потом tools/assets/make_mobile.py

Исходники — в `output/`: зал и гость из `masquerade`, Тётя Фольга из `folga-masquerade`, стойка мини-игры из `52-counter`.
Листы пришли 2×2 кадра; здесь кадры выстраиваются в ряд, покой и речь одного героя получают общую рамку, чтобы он не прыгал.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'output'
IMG = ROOT / 'public/assets/img'
WIDTH = 2880


def save(im: Image.Image, rel: str) -> None:
    im.save(IMG / rel, 'WEBP', quality=90, method=6, exact=im.mode == 'RGBA')
    print(rel, im.size)


def solid(im: Image.Image) -> tuple[int, int, int, int]:
    return im.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()


def cells(rel: str, cols: int = 2, rows: int = 2) -> list[Image.Image]:
    im = Image.open(SRC / rel).convert('RGBA')
    w, h = im.width // cols, im.height // rows
    return [im.crop((c * w, r * h, c * w + w, r * h + h)) for r in range(rows) for c in range(cols)]


def frame_box(images: list[Image.Image]) -> tuple[int, int, int, int]:
    b = [solid(i) for i in images]
    return min(x[0] for x in b), min(x[1] for x in b), max(x[2] for x in b), max(x[3] for x in b)


def row(images: list[Image.Image], box: tuple[int, int, int, int], height: int, rel: str) -> None:
    k = height / (box[3] - box[1])
    w = round((box[2] - box[0]) * k)
    out = Image.new('RGBA', (w * len(images), height))
    for n, im in enumerate(images):
        out.paste(im.crop(box).resize((w, height), Image.LANCZOS), (n * w, 0))
    print('  кадр', w, height)
    save(out, rel)


def actor(name: str, folder: str, height: int, flat: bool = False) -> None:
    """`flat` — срез по поясу: у покоя и речи он на разной высоте, режем обоих по более короткому."""
    idle, talk = cells(f'{folder}/{name}_idle_sheet.png'), cells(f'{folder}/{name}_talk_sheet.png')
    a, b = frame_box(idle), frame_box(talk)
    left, top = min(a[0], b[0]), 0
    right = max(a[2], b[2])
    # Макушки на одной высоте; ширина плеч у листов совпадает, масштаб не трогаем.
    tall = (min if flat else max)(a[3] - a[1], b[3] - b[1])
    for images, box, kind in ((idle, a, 'idle'), (talk, b, 'talk')):
        top = box[1]
        row(images, (left, top, right, top + tall), height, f'characters/{name}_{kind}.webp')


def main() -> None:
    hall = Image.open(SRC / 'masquerade/hall.png').convert('RGB')
    hall = hall.resize((WIDTH, round(hall.height * WIDTH / hall.width)), Image.LANCZOS)
    save(hall.crop((0, 60, WIDTH, 1140)), 'backgrounds/bg_bar_t23.webp')

    actor('hmurych', '51', 460, flat=True)
    actor('shkoda', '51', 260)
    actor('folga', 'folga-masquerade', 520)
    guest = cells('masquerade/strip.png', 6, 1)
    row(guest, frame_box(guest), 480, 'characters/bar_guest.webp')

    for name, src in (('hmurych', '51'), ('shkoda', '51'), ('folga', 'folga-masquerade')):
        save(Image.open(SRC / f'{src}/portrait_{name}.png').convert('RGBA').resize((512, 512), Image.LANCZOS), f'portraits/portrait_{name}.webp')
    save(guest[5].crop((160, 0, 370, 210)).resize((512, 512), Image.LANCZOS), 'portraits/portrait_bar_guest.webp')

    plush = Image.open(SRC / 'bar-preview/grinch_plush.png').convert('RGBA')
    plush = plush.crop(solid(plush))
    save(plush.resize((round(plush.width * 300 / plush.height), 300), Image.LANCZOS), 'props/prop_bar_plush.webp')

    coaster = Image.open(SRC / '51/prop_bar_coaster.png').convert('RGBA')
    coaster = coaster.crop(solid(coaster))
    old = Image.open(IMG / 'props/prop_bar_coaster.webp')
    save(coaster.resize((old.width, round(coaster.height * old.width / coaster.width)), Image.LANCZOS), 'props/prop_bar_coaster.webp')

    save(Image.open(SRC / '52-counter/duel_bg.png').convert('RGB'), 'puzzles/duel_bg.webp')
    for prop in ('set_down', 'hand', 'snack_hand', 'sleeve'):
        save(Image.open(SRC / f'52/duel_{prop}.png').convert('RGBA'), f'puzzles/duel_{prop}.webp')
    counter = Image.open(SRC / '52-counter/duel_counter.png').convert('RGBA')
    box = solid(counter)
    print('  стойка сверху на', box[1])
    save(counter.crop(box), 'puzzles/duel_counter.webp')
    mug = Image.open(SRC / '52/duel_mug.png').convert('RGBA')
    mug = mug.crop(mug.getchannel('A').getbbox())
    save(mug.resize((round(mug.width * 360 / mug.height), 360), Image.LANCZOS), 'puzzles/duel_mug.webp')
    for prop, width in [('plate', 576), ('toast', 320)]:
        image = Image.open(SRC / f'52/duel_{prop}.png').convert('RGBA')
        save(image.resize((width, round(image.height * width / image.width)), Image.LANCZOS), f'puzzles/duel_{prop}.webp')

    # По четыре кадра на позу. Ниже 480 — срез, его закрывает стойка.
    poses = ['1_polish', '2_sniff', '3_yawn', '4_away', '5_watch', '6_asleep', '7_won', '8_sip']
    out = Image.new('RGBA', (4 * 512, len(poses) * 480))
    for r, pose in enumerate(poses):
        for c, im in enumerate(cells(f'52/duel_{pose}_sheet.png')):
            out.paste(im.crop((0, 0, 512, 480)), (c * 512, r * 480))
    save(out, 'puzzles/duel_hmurych.webp')


if __name__ == '__main__':
    main()
