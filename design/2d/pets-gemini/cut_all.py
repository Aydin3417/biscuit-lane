# Key out Gemini's flat blue and cut board tiles + room bodies for the five breeds.
# python cut_all.py   (run in design/2d/pets-gemini)
# Only blue that reaches the picture's border is removed, so the Siamese's blue
# eyes, which sit inside a closed outline, stay opaque.
import os
import numpy as np
from PIL import Image
from scipy import ndimage

BLUE = np.array([47, 110, 214], float)
LO, HI = 30.0, 85.0
BREEDS = ['beagle', 'void', 'retriever', 'siamese', 'pug']


def key(path):
    p = np.asarray(Image.open(path).convert('RGB'), float)
    blueness = p[..., 2] - np.maximum(p[..., 0], p[..., 1])
    a = np.clip((HI - blueness) / (HI - LO), 0, 1)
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


for b in BREEDS:
    d = os.path.join('game', b); os.makedirs(d, exist_ok=True)
    t = key('tiles_%s.png' % b)
    cells = {'idle': (0, 0), 'blink': (1, 0), 'cheer': (0, 1), 'excited': (1, 1)}
    crops = {n: t.crop((x * 512, y * 512, x * 512 + 512, y * 512 + 512)) for n, (x, y) in cells.items()}
    bbs = [solid(c) for c in crops.values()]
    side = max(max(bb[2] - bb[0], bb[3] - bb[1]) for bb in bbs) + 8
    for (n, c), bb in zip(crops.items(), bbs):
        cx, cy = (bb[0] + bb[2]) // 2, (bb[1] + bb[3]) // 2
        c.crop((cx - side // 2, cy - side // 2, cx + side // 2, cy + side // 2)) \
         .resize((256, 256), Image.LANCZOS).save(os.path.join(d, 'tile_%s.png' % n))

# bodies: five figures in one row, split at the empty columns between them
bod = key('bodies_blue.png')
# tails touch their neighbours, so cut at the thinnest column near each gap
cnt = (np.asarray(bod.getchannel('A')) > 128).sum(axis=0)
cuts = [0] + [g - 45 + int(np.argmin(cnt[g - 45:g + 45])) for g in (290, 545, 815, 1060)] + [bod.width]
runs = list(zip(cuts[:-1], cuts[1:]))
for b, (x0, x1) in zip(BREEDS, runs):
    im = bod.crop((x0, 0, x1, bod.height))
    # keep the biggest figure only: a neighbour's tail tip can poke into the strip
    arr = np.asarray(im).copy()
    lab, n = ndimage.label(arr[..., 3] > 20)
    if n > 1:
        big = 1 + int(np.argmax(ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))))
        arr[lab != big] = 0
        im = Image.fromarray(arr)
    im = im.crop(solid(im))
    im.thumbnail((400, 400), Image.LANCZOS)
    im.save(os.path.join('game', b, 'body_smile.png'))
    im.save(os.path.join('game', b, 'body_open.png'))
print('ok', runs)
