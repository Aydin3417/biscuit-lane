# The three cats again, with the head fixed (no longer puffed out): key out the blue,
# then write the board tiles and room bodies into ../game/<breed>/.
# python cut_cats.py   (run in design/2d/pets-gemini/cats2); the previous ones are in old/
# batch.png is the four Gemini images stacked: three 1024 head grids, then the 1344x756 bodies.
import os
import numpy as np
from PIL import Image
from scipy import ndimage

BLUE = np.array([47, 110, 214], float)
LO, HI = 30.0, 85.0
CATS = ['marmalade', 'void', 'siamese']


def key(im):
    p = np.asarray(im.convert('RGB'), float)
    blueness = p[..., 2] - np.maximum(p[..., 0], p[..., 1])
    a = np.clip((HI - blueness) / (HI - LO), 0, 1)
    # only blue that reaches the border is background: the Siamese's eyes stay
    lab, _ = ndimage.label(a < 1)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    inside = (a < 1) & ~np.isin(lab, list(edge))
    a[inside] = 1
    safe = np.maximum(a, 1e-3)[..., None]
    rgb = np.where(inside[..., None], p, np.clip((p - (1 - a[..., None]) * BLUE) / safe, 0, 255))
    rgb[a == 0] = 0
    return Image.fromarray(np.dstack([rgb, a * 255]).astype(np.uint8))


def solid(im):
    return im.getchannel('A').point(lambda v: 255 if v > 128 else 0).getbbox()


def biggest(im):
    arr = np.asarray(im).copy()
    lab, n = ndimage.label(arr[..., 3] > 20)
    if n > 1:
        big = 1 + int(np.argmax(ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))))
        arr[lab != big] = 0
    return Image.fromarray(arr)


batch = Image.open('batch.png')
for i, b in enumerate(CATS):
    d = os.path.join('..', 'game', b); os.makedirs(d, exist_ok=True)
    t = key(batch.crop((0, i * 1024, 1024, i * 1024 + 1024)))
    t.save('tiles_%s.png' % b)
    cells = {'idle': (0, 0), 'blink': (1, 0), 'cheer': (0, 1), 'excited': (1, 1)}
    crops = {n: biggest(t.crop((x * 512, y * 512, x * 512 + 512, y * 512 + 512))) for n, (x, y) in cells.items()}
    bbs = [solid(c) for c in crops.values()]
    side = max(max(bb[2] - bb[0], bb[3] - bb[1]) for bb in bbs) + 8
    for (n, c), bb in zip(crops.items(), bbs):
        cx, cy = (bb[0] + bb[2]) // 2, (bb[1] + bb[3]) // 2
        c.crop((cx - side // 2, cy - side // 2, cx + side // 2, cy + side // 2)) \
         .resize((256, 256), Image.LANCZOS).save(os.path.join(d, 'tile_%s.png' % n))

bod = key(batch.crop((0, 3072, 1344, 3828)))
bod.save('bodies_blue_keyed.png')
# three figures with wide gaps: cut at the emptiest column near each third
cnt = (np.asarray(bod.getchannel('A')) > 128).sum(axis=0)
cuts = [0] + [g - 80 + int(np.argmin(cnt[g - 80:g + 80])) for g in (448, 896)] + [bod.width]
runs = list(zip(cuts[:-1], cuts[1:]))
for b, (x0, x1) in zip(CATS, runs):
    im = biggest(bod.crop((x0, 0, x1, bod.height)))
    im = im.crop(solid(im))
    im.thumbnail((400, 400), Image.LANCZOS)
    im.save(os.path.join('..', 'game', b, 'body_smile.png'))
    im.save(os.path.join('..', 'game', b, 'body_open.png'))
print('ok', runs, [int(cnt[c]) for c in cuts[1:-1]])
