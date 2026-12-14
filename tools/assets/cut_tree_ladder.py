"""Вырезать высокую стремянку из последнего кадра ролика «Звезда на ёлке» (t09) для экрана ёлки.

Разница с пустым фоном bg_square_tree_t23 + цвет дерева на задней ноге; без лишнего — только связная область.
    python3 -I tools/assets/cut_tree_ladder.py . public/assets/img/props/prop_tree_ladder.webp
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
root = sys.argv[1]; out = sys.argv[2]
bg = np.array(Image.open(f'{root}/public/assets/img/backgrounds/bg_square_tree_t23.webp').convert('RGB')).astype(int)
t9 = np.array(Image.open(f'{root}/docs/cutscenes/star_tree/t09_square_final.png').convert('RGB')).astype(int)
X0, Y0, X1, Y1 = 600, 460, 870, 875
c = t9[Y0:Y1, X0:X1]; b = bg[Y0:Y1, X0:X1]
hull = Image.new('L', (X1 - X0, Y1 - Y0), 0)
ImageDraw.Draw(hull).polygon([(50, 14), (187, 14), (240, 378), (188, 392), (136, 398), (24, 394)], fill=255)
hull = np.array(hull) > 0
diff = np.abs(c - b).sum(2) > 45
# задняя нога (узкая полоса): по цвету дерева, на фоне кирпичей разница слабая
leg = Image.new('L', hull.shape[::-1], 0)
ImageDraw.Draw(leg).polygon([(158, 40), (176, 40), (228, 384), (204, 388)], fill=255)
wood = (np.array(leg) > 0) & (c[..., 0] - c[..., 1] > 45) & (c[..., 0] - c[..., 2] > 45)
dark = c.sum(2) < 150
m = (diff | wood) & hull
mi = Image.fromarray((m * 255).astype(np.uint8))
mi = mi.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
mi = mi.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
m = np.array(mi) > 0
# просвет между передней и задней ногой ниже распорки — там только фон
gap = Image.new('L', hull.shape[::-1], 0)
ImageDraw.Draw(gap).polygon([(174, 210), (186, 210), (214, 362), (160, 362)], fill=255)
m &= ~(np.array(gap) > 0)
# раскрытие: убрать бахрому хвои и мелкие крошки по краям
op = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
m &= np.array(op) > 0
# тёмный контур вокруг дерева
near = np.array(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
m = m | (near & dark & hull)
# только связная область стремянки (от середины ступени)
mi = Image.fromarray((m * 255).astype(np.uint8))
ys, xs = np.nonzero(m)
k = np.argmin((xs - 120) ** 2 + (ys - 150) ** 2)
mi = mi.copy()  # fromarray делит память с массивом — floodfill без копии не срабатывает
ImageDraw.floodfill(mi, (int(xs[k]), int(ys[k])), 128)
m = np.array(mi) == 128
a = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
im = Image.fromarray(np.dstack([c, np.array(a)]).astype(np.uint8))
bb = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
im = im.crop(bb)
im.save(out, 'WEBP', quality=92, method=6)
print('bbox in frame', (bb[0] + X0, bb[1] + Y0, bb[2] + X0, bb[3] + Y0), im.size)
