# Where a tile head sits on its body picture: find it by matching, then show it.
# Prints per breed (hx, hy, hw): head centre as fractions of the body picture's
# width/height, head picture width as a fraction of the body picture's height.
import sys, numpy as np
from PIL import Image
IDS = ['marmalade', 'beagle', 'void', 'retriever', 'siamese', 'pug']
out = Image.new('RGBA', (6 * 300, 2 * 420), (245, 233, 218, 255))
res = {}
for i, b in enumerate(IDS):
    body = Image.open('game/%s/body_smile.png' % b).convert('RGBA')
    head = Image.open('game/%s/tile_idle.png' % b).convert('RGBA')
    BA = np.asarray(body, float) / 255; H, W = BA.shape[:2]
    best = None
    for hw in np.arange(.40, .80, .01):
        n = int(round(hw * H)); h = np.asarray(head.resize((n, n), Image.LANCZOS), float) / 255
        m = h[..., 3] > .9
        for y in range(-n // 4, int(H * .45), 3):
            for x in range(int(W * .1) - n // 2, int(W * .9) - n // 2, 3):
                ys, xs = max(0, y), max(0, x); ye, xe = min(H, y + n), min(W, x + n)
                if ye - ys < n * .6 or xe - xs < n * .8: continue
                hm = m[ys - y:ye - y, xs - x:xe - x]
                bb = BA[ys:ye, xs:xe]
                if hm.sum() < 50: continue
                d = np.abs(bb[..., :3] - h[ys - y:ye - y, xs - x:xe - x, :3]).sum(-1)
                d = d + (bb[..., 3] < .5) * 3        # head over empty space is wrong
                e = d[hm].mean()
                if best is None or e < best[0]: best = (e, hw, x, y, n)
    e, hw, x, y, n = best
    res[b] = (round((x + n / 2) / W, 3), round((y + n / 2) / H, 3), round(hw, 3))
    print(b, res[b], 'err %.3f' % e); sys.stdout.flush()
    for j, show in enumerate([body, None]):
        canvas = Image.new('RGBA', (300, 420), (0, 0, 0, 0))
        canvas.alpha_composite(body, ((300 - W) // 2, 10))
        if j: canvas.alpha_composite(head.resize((n, n), Image.LANCZOS), ((300 - W) // 2 + x, 10 + y))
        out.alpha_composite(canvas, (i * 300, j * 420))
out.save('fit_heads.png')
