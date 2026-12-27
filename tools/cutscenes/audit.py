"""Проверка надписей по сетке: где стоит каждое звуковое слово, пузырь и стрелка, не режет ли их край и что они закрывают.

    python3 tools/cutscenes/audit.py cage pryanya        # отчёт в консоль + листы /tmp/audit_<ролик>_N.jpg с сеткой 16×9

Кадр каждой надписи берётся в момент, когда она видна целиком. «Закрыто» — доля рамки надписи, лежащая на вырезанном
персонаже или предмете (фоны не считаются). Лица глазами всё равно смотреть на листе: код не знает, где лицо.
"""
import importlib
import math
import subprocess
import sys
from multiprocessing import get_context

import numpy as np
from PIL import Image, ImageDraw

import render_intro as R

LABEL, CALLS = {}, []
real_blit = R.blit


def blit(dst, name, x, y, s, rot=0.0, anchor=(0.5, 0.5), alpha=1.0, mode='', flip=False, sx=1.0, sy=1.0):
    CALLS.append((dst, name, x, y, s, rot, anchor, alpha, mode, flip, sx, sy))
    return real_blit(dst, name, x, y, s, rot, anchor, alpha, mode, flip, sx, sy)


def tagged(fn, what):
    def wrap(*a, **k):
        im = fn(*a, **k)
        LABEL[f'__img{id(im)}'] = what or a[0]
        return im
    return wrap


R.blit = blit
R.sfx_word = tagged(R.sfx_word, None)


def load(name):
    mod = importlib.import_module(f'render_{name}') if name != 'intro' else R
    for attr, what in (('balloon', 'пузырь'), ('arrow_img', 'стрелка'), ('heart_balloon', 'пузырь ♥')):
        if attr in vars(mod):
            setattr(mod, attr, tagged(getattr(mod, attr), what))
    for attr in ('bubble', 'thought'):
        if attr in vars(mod):
            fn = getattr(mod, attr)

            def wrap(f, x, y, r, *a, _fn=fn, _round=attr == 'bubble', **k):
                alpha = a[0] if _round else a[2]
                h = r if _round else a[0]
                CALLS.append((f, '=облачко', x, y, r, h, None, alpha, '', False, 1, 1))
                return _fn(f, x, y, r, *a, **k)
            setattr(mod, attr, wrap)
    return mod


def solid(name):
    im = R._IMGS.get(name) or R.src(name)
    return im.getchannel('A').resize((40, 40)).getextrema()[0] > 200


def look(args):
    name, t = args
    CALLS.clear()
    film = FILMS[name]
    film._stage(t)
    i = max(j for j, s in enumerate(film.shots) if s[0] <= t)
    f = Image.new('RGBA', (R.W, R.H), (0, 0, 0, 255))
    film.shots[i][2](f, t - film.shots[i][0])
    calls, out = list(CALLS), []
    for c, (dst, nm, x, y, s, rot, anchor, alpha, *_r) in enumerate(calls):
        word = LABEL.get(nm) or (nm[1:] if nm[0] == '=' else None)
        if not word or alpha < 0.95:
            continue
        surf = isinstance(dst, R.Surf)
        w, h = dst.size
        if nm[0] == '=':
            box = (x - s, y - rot, x + s, y + rot)
        else:
            im = R._IMGS[nm]
            if not 0.95 < s / max(0.01, round(s, 2)) < 1.05:
                continue
            c_, s_ = abs(math.cos(math.radians(rot))), abs(math.sin(math.radians(rot)))
            bw, bh = (im.width * c_ + im.height * s_) * s / 2, (im.width * s_ + im.height * c_) * s / 2
            box = (x - bw, y - bh, x + bw, y + bh)
        m = Image.new('RGBA', (int(w), int(h)))
        for d2, n2, *rest in calls[:c]:
            if d2 is dst and n2[0] != '=' and n2 not in LABEL and not n2.startswith(('__img', '__blur')) and not solid(n2):
                real_blit(m, n2, *rest)
        x0, y0, x1, y1 = (max(0, round(box[0])), max(0, round(box[1])), min(int(w), round(box[2])), min(int(h), round(box[3])))
        cover = 0.0
        if x1 > x0 and y1 > y0:
            cover = float((np.array(m.getchannel('A').crop((x0, y0, x1, y1))) > 128).mean())
        cut = 1 - max(0, x1 - x0) * max(0, y1 - y0) / max(1, (box[2] - box[0]) * (box[3] - box[1]))
        view = (dst.im if surf else dst).convert('RGB').resize((round(480 * w / h), 480))
        k = 480 / h
        d = ImageDraw.Draw(view)
        for g in range(1, 16):
            d.line((view.width * g / 16, 0, view.width * g / 16, 480), fill=(255, 255, 255) if g % 4 == 0 else (120, 120, 150))
        for g in range(1, 9):
            d.line((0, 480 * g / 9, view.width, 480 * g / 9), fill=(120, 120, 150))
        d.rectangle([v * k for v in box], outline=(0, 255, 0), width=3)
        out.append((word, i, t, x / w, y / h, cut, cover, view))
    return out


def main(names):
    for n in names:
        FILMS[n] = load(n).FILM
    with get_context('fork').Pool(4) as pool:
        for n in names:
            film = FILMS[n]
            step = 0.6 if film.dur > 30 else 0.45
            best = {}
            for res in pool.imap(look, [(n, float(t)) for t in np.arange(0.1, film.dur, step)], chunksize=2):
                for r in res:
                    key = (r[0], r[1], round(r[3] * 4), round(r[4] * 4)) if r[0] != 'облачко' else (r[0], r[1])
                    if key not in best or r[5] + r[6] > best[key][5] + best[key][6]:
                        best[key] = r
            rows = sorted(best.values(), key=lambda r: r[2])
            for a in range(0, len(rows), 9):
                sheet = Image.new('RGB', (3 * 700, 3 * 440))
                for q, r in enumerate(rows[a:a + 9]):
                    v = r[7].copy()
                    v.thumbnail((690, 395))
                    sheet.paste(v, (q % 3 * 700, q // 3 * 440 + 40))
                    ImageDraw.Draw(sheet).text((q % 3 * 700 + 6, q // 3 * 440 + 4), f'{a + q + 1}. {r[0]}  t={r[2]:.1f}  ({r[3]:.2f}, {r[4]:.2f})  закрыто {r[6]:.0%}  срез {r[5]:.0%}',
                                               font=R.font(24, 700), fill=(255, 230, 120))
                sheet.save(f'/tmp/audit_{n}_{a // 9}.jpg', quality=85)
            print(f'== {n}')
            for q, r in enumerate(rows):
                print(f'{q + 1:2} {r[0]:14} кадр {r[1]} t={r[2]:5.1f} ({r[3]:.2f},{r[4]:.2f}) закрыто {r[6]:4.0%} срез {r[5]:4.0%}', '  <—' if r[6] > 0.12 or r[5] > 0.02 else '')


FILMS = {}
if __name__ == '__main__':
    if len(sys.argv) > 2:                                   # рендереры настраивают общий модуль под себя — каждому свой процесс
        for one in sys.argv[1:]:
            subprocess.run([sys.executable, __file__, one], check=True)
    else:
        main(sys.argv[1:])
