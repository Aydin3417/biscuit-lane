# The irises of every calm head, as a mask the game tints to a bought eye colour.
# python eye_masks.py   (run in design/2d/pets-gemini/eyes; reads and writes ../../../../art)
# An eye is found by its two catchlights (the only near-white specks inside the face).
# The iris is everything round them, out to the dark outline, that is not the
# outline: grown from the catchlights over pixels that differ from the fur, inside
# a disc so it cannot leak.
import glob, os
import numpy as np
from PIL import Image
from scipy import ndimage

ART = os.path.join('..', '..', '..', '..', 'art')
sheet = []
for f in sorted(glob.glob(os.path.join(ART, 'pet-*-idle.png'))):
    im = Image.open(f).convert('RGBA'); a = np.asarray(im, float); H, W = a.shape[:2]
    rgb = a[..., :3]; al = a[..., 3]
    white = (rgb.min(-1) > 238) & (al > 250)
    lab, n = ndimage.label(white)
    specks = []
    for l in range(1, n + 1):
        ys, xs = np.where(lab == l)
        if not (3 <= len(ys) <= 120 and .3 * H < ys.mean() < .75 * H and .1 * W < xs.mean() < .9 * W):
            continue
        # a catchlight sits in a dark eye; a white blaze or muzzle sits in fur
        blob = lab == l
        ring = ndimage.binary_dilation(blob, iterations=3) & ~blob & ~white
        if rgb[ring].mean() < 120:
            specks.append((len(ys), xs.mean(), ys.mean()))
    eyes = []
    for side in (lambda x: x < W / 2, lambda x: x >= W / 2):
        s = sorted([p for p in specks if side(p[1])], reverse=True)[:2]
        eyes.append((np.mean([p[1] for p in s]), np.mean([p[2] for p in s])))
    # eye radius: the catchlights sit inside; the iris is about this big on every head
    gap = abs(eyes[1][0] - eyes[0][0])
    R = gap * .22
    yy, xx = np.mgrid[0:H, 0:W]
    mask = np.zeros((H, W), bool)
    lum = rgb.mean(-1)
    breed = os.path.basename(f).split('-')[1]
    for ex, ey in eyes:
        d2 = (xx - ex) ** 2 + (yy - ey) ** 2
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        if breed in ('marmalade', 'void', 'siamese'):
            # a cat's iris is green or blue, which no cat's fur is: take that
            # colour near the catchlights, then everything it encloses
            hue = (b > r + 30) & (b > g) if breed == 'siamese' else (g > r + 12) & (g > b + 12)
            cand = hue & (d2 <= (R * 1.6) ** 2) & (al > 200)
            lab2, _ = ndimage.label(ndimage.binary_closing(cand, iterations=2))
            sizes = ndimage.sum(np.ones_like(lab2), lab2, range(1, lab2.max() + 1))
            eye = lab2 == 1 + int(np.argmax(sizes)) if len(sizes) else cand
            eye = ndimage.binary_fill_holes(ndimage.binary_closing(eye, iterations=3))
        else:
            # a dog's iris is a brown near its fur: grow from the catchlights over
            # what differs from the fur round the eye, in a disc it cannot leave
            ann = (d2 >= (R * 1.5) ** 2) & (d2 <= (R * 1.9) ** 2) & (al > 200)
            fur = np.median(rgb[ann], axis=0)
            unlike = np.abs(rgb - fur).sum(-1) > 70
            lim = .92 if breed == 'pug' else 1.08     # a pug's eyes sit in dark patches
            cand = unlike & (d2 <= (R * lim) ** 2) & (al > 200)
            lab2, _ = ndimage.label(cand)
            seeds = set(lab2[(d2 <= (R * .5) ** 2) & cand].ravel()) - {0}
            eye = ndimage.binary_fill_holes(np.isin(lab2, list(seeds)))
        mask |= eye
    # feather the edge one pixel so the tint has no hard rim
    m = ndimage.gaussian_filter(mask.astype(float), .8)
    out = Image.fromarray((np.dstack([np.full((H, W, 3), 255.0), m * 255])).astype(np.uint8))
    name = os.path.basename(f).replace('-idle.png', '-eyes.png')
    out.save(os.path.join(ART, name))
    # preview: the head with the mask tinted blue
    prev = im.copy()
    tint = Image.new('RGBA', (W, H), (40, 120, 255, 0)); ta = np.asarray(tint).copy(); ta[..., 3] = (m * 150).astype(np.uint8)
    prev.alpha_composite(Image.fromarray(ta))
    sheet.append(prev)
    print(name, [(round(x), round(y)) for x, y in eyes], 'R', round(R, 1))
S = Image.new('RGBA', (192 * 6, 192 * 3), (245, 233, 218, 255))
for i, p in enumerate(sheet):
    S.alpha_composite(p, ((i % 6) * 192, (i // 6) * 192))
S.save('eyes_preview.png')
