# The two other coats of every breed: key the flat green out and cut heads and bodies.
# python cut_coats.py   (run in design/2d/pets-gemini/coats)
# batch.png is eight 1344x756 Gemini images stacked: six head sheets (one per breed,
# top row its second coat, bottom row its third; calm / blink / laugh), then two strips
# of six sitting bodies (second coats, then third coats), breeds in BREEDS order.
# Writes ../game/<breed>/c1|c2/tile_{idle,blink,cheer}.png and body.png.
# Green, not the blue of the first set: a Russian blue and a blue point have blue fur.
import os
import numpy as np
from PIL import Image
from scipy import ndimage

GREEN = np.array([47, 184, 74], float)
LO, HI = 30.0, 85.0
IDS = ['marmalade', 'beagle', 'void', 'retriever', 'siamese', 'pug']
MOODS = ['idle', 'blink', 'cheer']


def key(im):
    p = np.asarray(im.convert('RGB'), float)
    greenness = p[..., 1] - np.maximum(p[..., 0], p[..., 2])
    a = np.clip((HI - greenness) / (HI - LO), 0, 1)
    # only green that reaches the border is background: green eyes stay
    lab, _ = ndimage.label(a < 1)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    inside = (a < 1) & ~np.isin(lab, list(edge))
    a[inside] = 1
    safe = np.maximum(a, 1e-3)[..., None]
    rgb = np.where(inside[..., None], p, np.clip((p - (1 - a[..., None]) * GREEN) / safe, 0, 255))
    rgb[a == 0] = 0
    return Image.fromarray(np.dstack([rgb, a * 255]).astype(np.uint8))


def figures(im, n):
    """the n largest separate figures, as (bbox, mask) in reading order"""
    A = np.asarray(im)[..., 3] > 20
    lab, k = ndimage.label(A)
    sizes = ndimage.sum(np.ones_like(lab), lab, range(1, k + 1))
    keep = 1 + np.argsort(sizes)[::-1][:n]
    out = []
    for l in keep:
        ys, xs = np.where(lab == l)
        out.append(((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1), lab == l))
    return out


def only(im, mask):
    arr = np.asarray(im).copy()
    arr[~mask] = 0
    return Image.fromarray(arr)


batch = Image.open('batch.png')
for i, b in enumerate(IDS):
    sheet = key(batch.crop((0, i * 756, 1344, i * 756 + 756)))
    figs = figures(sheet, 6)
    figs.sort(key=lambda f: (f[0][1] + f[0][3]) / 2)          # by row
    rows = [sorted(figs[:3], key=lambda f: f[0][0]), sorted(figs[3:], key=lambda f: f[0][0])]
    for c, row in enumerate(rows, 1):
        d = os.path.join('..', 'game', b, 'c%d' % c); os.makedirs(d, exist_ok=True)
        side = max(max(bb[2] - bb[0], bb[3] - bb[1]) for bb, _ in row) + 8
        for mood, (bb, m) in zip(MOODS, row):
            cx, cy = (bb[0] + bb[2]) // 2, (bb[1] + bb[3]) // 2
            only(sheet, m).crop((cx - side // 2, cy - side // 2, cx + side // 2, cy + side // 2)) \
                .resize((192, 192), Image.LANCZOS).save(os.path.join(d, 'tile_%s.png' % mood))

for c in (1, 2):
    y = (5 + c) * 756
    strip = key(batch.crop((0, y, 1344, y + 756)))
    figs = sorted(figures(strip, 6), key=lambda f: f[0][0])
    for b, (bb, m) in zip(IDS, figs):
        im = only(strip, m).crop(bb)
        im.thumbnail((400, 400), Image.LANCZOS)
        im.save(os.path.join('..', 'game', b, 'c%d' % c, 'body.png'))
        print(b, c, im.size)
print('ok')
