# Where each coat's head picture sits on its body picture (see ../fit_heads.py):
# the same matching, at half size so twelve fits take minutes, not an hour.
# Prints one PET_HEAD line per breed and writes fit_coats.png to look at.
import numpy as np
from PIL import Image

IDS = ['marmalade', 'beagle', 'void', 'retriever', 'siamese', 'pug']
K = 2                                   # work at 1/K size
show = Image.new('RGBA', (12 * 220, 340), (245, 233, 218, 255))
res = {}
for i, b in enumerate(IDS):
    for c in (1, 2):
        body = Image.open('../game/%s/c%d/body.png' % (b, c)).convert('RGBA')
        head = Image.open('../game/%s/c%d/tile_idle.png' % (b, c)).convert('RGBA')
        sb = body.resize((body.width // K, body.height // K), Image.LANCZOS)
        BA = np.asarray(sb, float) / 255; H, W = BA.shape[:2]
        best = None
        for hw in np.arange(.50, .90, .01):
            n = int(round(hw * H)); h = np.asarray(head.resize((n, n), Image.LANCZOS), float) / 255
            m = h[..., 3] > .9
            for y in range(-n // 4, int(H * .40)):
                for x in range(int(W * .1) - n // 2, int(W * .9) - n // 2):
                    ys, xs = max(0, y), max(0, x); ye, xe = min(H, y + n), min(W, x + n)
                    if ye - ys < n * .6 or xe - xs < n * .8: continue
                    hm = m[ys - y:ye - y, xs - x:xe - x]
                    if hm.sum() < 30: continue
                    bb = BA[ys:ye, xs:xe]
                    d = np.abs(bb[..., :3] - h[ys - y:ye - y, xs - x:xe - x, :3]).sum(-1) + (bb[..., 3] < .5) * 3
                    e = d[hm].mean()
                    if best is None or e < best[0]: best = (e, hw, x, y, n)
        e, hw, x, y, n = best
        res[(b, c)] = (round((x + n / 2) / W, 3), round((y + n / 2) / H, 3), round(float(hw), 3))
        print(b, c, res[(b, c)], 'err %.3f' % e, flush=True)
        k = (i * 2 + c - 1) * 220
        cv = Image.new('RGBA', (220, 340), (0, 0, 0, 0))
        bw = body.copy(); bw.thumbnail((210, 330))
        s = bw.height / body.height
        cv.alpha_composite(bw, (5, 5))
        N = int(round(hw * body.height * s))
        cx, cy = 5 + res[(b, c)][0] * bw.width, 5 + res[(b, c)][1] * bw.height
        cv.alpha_composite(head.resize((N, N), Image.LANCZOS), (int(cx - N / 2), int(cy - N / 2)))
        show.alpha_composite(cv, (k, 0))
show.save('fit_coats.png')
for b in IDS:
    print("  %s: [%s, %s]," % (b, list(res[(b, 1)]), list(res[(b, 2)])))
