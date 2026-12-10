# Copy the cut Gemini pets into art/ for tools/art-embed.js:
#   art/pet-<breed>-{idle,blink,cheer}.png       first coat, heads (192 px: a tile face is under 100 device px)
#   art/pet-<breed>-body.png                     first coat, sitting body (400 px tall at most)
#   art/pet-<breed>-c1-*.png, art/pet-<breed>-c2-*.png   the other two coats (coats/cut_coats.py)
# python to_art.py   (run in design/2d/pets-gemini)
import os
from PIL import Image
ART = os.path.join('..', '..', '..', 'art')
for b in ['marmalade', 'beagle', 'void', 'retriever', 'siamese', 'pug']:
    for k in ['idle', 'blink', 'cheer']:
        Image.open('game/%s/tile_%s.png' % (b, k)).resize((192, 192), Image.LANCZOS) \
             .save(os.path.join(ART, 'pet-%s-%s.png' % (b, k)))
    Image.open('game/%s/body_smile.png' % b).save(os.path.join(ART, 'pet-%s-body.png' % b))
    for c in (1, 2):
        d = 'game/%s/c%d/' % (b, c)
        for k in ['idle', 'blink', 'cheer']:
            Image.open(d + 'tile_%s.png' % k).save(os.path.join(ART, 'pet-%s-c%d-%s.png' % (b, c, k)))
        Image.open(d + 'body.png').save(os.path.join(ART, 'pet-%s-c%d-body.png' % (b, c)))
print('ok')
