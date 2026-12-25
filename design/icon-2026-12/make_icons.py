"""Three candidate app icons made from the game's own animal pictures.

    python design/icon-2026-12/make_icons.py

Writes a.png to e.png (1024 x 1024, opaque), sheet.png, which shows
each beside the shipped icon at the sizes a store and a home screen
draw them, and row60.png, the six in a row at search-result size. Candidates only: nothing here touches icons/, the
Android launcher set or the Xcode asset set (tools/icon.js makes those).

The heads are the 2 x 2 sheets the in-game pictures were cut from
(design/2d/pets-gemini), about 350 px a head, so a 1024 icon is a 2x
enlargement of them. That is as far as these sources go.
"""
import os
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
PX = 1024

def quadrant(path, q):
    im = Image.open(os.path.join(ROOT, path)).convert('RGBA')
    w, h = im.size
    x, y = (q % 2) * w // 2, (q // 2) * h // 2
    return im.crop((x, y, x + w // 2, y + h // 2))

def key_flat(im):
    """A head on a flat ground (the dog sheets): flood the ground from the
    corners, so a blue eye inside the head is not keyed with it."""
    rgb = im.convert('RGB')
    mark = (255, 0, 255)
    for xy in [(2, 2), (rgb.width - 3, 2), (2, rgb.height - 3), (rgb.width - 3, rgb.height - 3)]:
        ImageDraw.floodfill(rgb, xy, mark, thresh=60)
    alpha = Image.new('L', rgb.size, 255)
    px, ap = rgb.load(), alpha.load()
    for y in range(rgb.height):
        for x in range(rgb.width):
            if px[x, y] == mark: ap[x, y] = 0
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    out = im.copy(); out.putalpha(alpha)
    return out

def trim(im):
    box = im.split()[3].point(lambda v: 255 if v > 24 else 0).getbbox()
    return im.crop(box)

def fit(im, width):
    im = trim(im)
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)

def sticker(head, edge, colour=(255, 255, 255, 255)):
    """The head with a border round it, the way a sticker has one."""
    pad = edge * 2
    canvas = Image.new('RGBA', (head.width + pad * 2, head.height + pad * 2), (0, 0, 0, 0))
    canvas.alpha_composite(head, (pad, pad))
    a = canvas.split()[3]
    grown = a.filter(ImageFilter.GaussianBlur(edge * .55)).point(lambda v: 255 if v > 26 else 0).filter(ImageFilter.GaussianBlur(1.2))
    rim = Image.new('RGBA', canvas.size, colour); rim.putalpha(grown)
    rim.alpha_composite(canvas)
    return rim

def shadow_under(layer, blur, dy, strength):
    """The layer with a soft shadow a little below it. Composited at an
    offset rather than rolled: ImageChops.offset wraps, and the first
    sheet had the bottom of every shadow drawn as a line across the top."""
    pad = blur * 3 + dy
    big = Image.new('RGBA', (layer.width + pad * 2, layer.height + pad * 2), (0, 0, 0, 0))
    a = Image.new('L', big.size, 0)
    a.paste(layer.split()[3], (pad, pad + dy))
    a = a.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * strength))
    sh = Image.new('RGBA', big.size, (40, 30, 60, 255)); sh.putalpha(a)
    big.alpha_composite(sh)
    big.alpha_composite(layer, (pad, pad))
    return big

def radial(inner, outer, cx=.5, cy=.42, reach=.85):
    g = Image.new('RGB', (PX, PX))
    px = g.load()
    for y in range(PX):
        for x in range(PX):
            d = (((x / PX - cx) ** 2 + (y / PX - cy) ** 2) ** .5) / reach
            t = min(1, d) ** 1.25
            px[x, y] = tuple(round(inner[i] + (outer[i] - inner[i]) * t) for i in range(3))
    return g.convert('RGBA')

def paws(base, colour, alpha, spots):
    layer = Image.new('RGBA', base.size, (0, 0, 0, 0))
    for (cx, cy, s, rot) in spots:
        p = Image.new('RGBA', (s * 3, s * 3), (0, 0, 0, 0))
        d = ImageDraw.Draw(p); m = s * 1.5
        d.ellipse((m - s * .42, m - s * .11, m + s * .42, m + s * .61), fill=colour + (alpha,))
        for dx, dy in [(-.42, -.22), (-.15, -.48), (.15, -.48), (.42, -.22)]:
            d.ellipse((m + dx * s - s * .15, m + dy * s - s * .19, m + dx * s + s * .15, m + dy * s + s * .19), fill=colour + (alpha,))
        p = p.rotate(rot, resample=Image.BICUBIC)
        layer.alpha_composite(p, (round(cx * PX - m), round(cy * PX - m)))
    base.alpha_composite(layer)

def place(base, layer, cx, cy):
    base.alpha_composite(layer, (round(cx * PX - layer.width / 2), round(cy * PX - layer.height / 2)))

cat = quadrant('design/2d/pets-gemini/cats2/tiles_marmalade.png', 3)      # eyes open, laughing
dog = key_flat(quadrant('design/2d/pets-gemini/tiles_retriever.png', 3))

# A — the animal, alone and large, on the sky the game's blue tiles are
a = radial((214, 240, 255), (92, 164, 232))
paws(a, (255, 255, 255), 54, [(.13, .87, 92, 24), (.88, .14, 74, -28), (.87, .86, 62, -16)])
place(a, shadow_under(sticker(fit(cat, 760), 16), 22, 18, .34), .5, .535)
a.convert('RGB').save(os.path.join(HERE, 'a.png'))

# B — a cat and a dog, because the name on the store says both
b = radial((224, 250, 236), (88, 190, 160))
paws(b, (255, 255, 255), 50, [(.5, .1, 70, 0), (.1, .9, 64, 20), (.9, .9, 64, -20)])
place(b, shadow_under(sticker(fit(dog, 600), 14), 20, 16, .32), .70, .56)
place(b, shadow_under(sticker(fit(cat, 590), 14), 20, 16, .32), .325, .52)
b.convert('RGB').save(os.path.join(HERE, 'b.png'))

# C — the face on its own tile: this is a board game, and the tile says so
c = radial((84, 74, 150), (38, 34, 84), cy=.5)
tile = Image.new('RGBA', (PX, PX), (0, 0, 0, 0))
d = ImageDraw.Draw(tile)
box = (132, 142, 892, 902)
d.rounded_rectangle((box[0], box[1] + 26, box[2], box[3] + 26), 190, fill=(176, 92, 22, 255))          # the tile's lower edge
d.rounded_rectangle(box, 190, fill=(255, 168, 62, 255))
d.rounded_rectangle((box[0] + 30, box[1] + 26, box[2] - 30, box[1] + 330), 150, fill=(255, 198, 112, 255))  # the light on its top half
tile = tile.filter(ImageFilter.GaussianBlur(1.2))
place(c, shadow_under(tile, 26, 22, .5), .5, .5)
place(c, shadow_under(fit(cat, 640), 14, 10, .28), .5, .5)
c.convert('RGB').save(os.path.join(HERE, 'c.png'))

# D and E — the basket on the step, drawn for this purpose (Gemini, 24 Dec
# 2026, the chat the animals were made in; the pair came down as one file).
# The game's first sentence is "Someone left a basket on the step": this
# is that basket, which no other match-3 has, with the face still large.
pair = Image.open(os.path.join(HERE, 'gemini-basket-pair.png')).convert('RGB')
pair.crop((0, 0, 1024, 1024)).save(os.path.join(HERE, 'd.png'))
pair.crop((1024, 0, 2048, 1024)).save(os.path.join(HERE, 'e.png'))

# the sheet: the shipped icon and the five, at 300, 180, 120 and 60 points
def rounded(im, size):
    im = im.convert('RGBA').resize((size, size), Image.LANCZOS)
    mask = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size * 4, size * 4), round(size * 4 * .225), fill=255)
    im.putalpha(mask.resize((size, size), Image.LANCZOS))
    return im

shipped = Image.open(os.path.join(ROOT, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'))
cols = [('shipped', shipped)] + [(n.upper(), Image.open(os.path.join(HERE, n + '.png'))) for n in 'abcde']
sizes = [300, 180, 120, 60]
STEP = 350
W = 50 + len(cols) * STEP
sheet = Image.new('RGBA', (W, 60 + sum(s + 36 for s in sizes) + 20), (246, 246, 248, 255))
dr = ImageDraw.Draw(sheet)
for i, (name, im) in enumerate(cols):
    x0 = 50 + i * STEP
    dr.text((x0, 18), name, fill=(40, 40, 50, 255))
    y = 60
    for s in sizes:
        sheet.alpha_composite(rounded(im, s), (x0, y)); y += s + 36
sheet.convert('RGB').save(os.path.join(HERE, 'sheet.png'))

# and the question the icon is really asked: which of these is found at a glance, at 60 points, in a row
row = Image.new('RGBA', (50 + len(cols) * 110, 130), (255, 255, 255, 255))
for i, (name, im) in enumerate(cols):
    row.alpha_composite(rounded(im, 76), (40 + i * 110, 27))
row.convert('RGB').save(os.path.join(HERE, 'row60.png'))
print('wrote a-e.png, sheet.png, row60.png in', HERE)
