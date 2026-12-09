# Copy the cut Gemini pets into art/ for tools/art-embed.js:
#   art/pet-<breed>-{idle,blink,cheer}.png  (heads, 192 px: a tile face is under 100 device px)
#   art/pet-<breed>-body.png                (sitting body, 400 px tall at most)
# python to_art.py   (run in design/2d/pets-gemini)
import os
from PIL import Image
ART = os.path.join('..', '..', '..', 'art')
for b in ['marmalade', 'beagle', 'void', 'retriever', 'siamese', 'pug']:
    for k in ['idle', 'blink', 'cheer']:
        Image.open('game/%s/tile_%s.png' % (b, k)).resize((192, 192), Image.LANCZOS) \
             .save(os.path.join(ART, 'pet-%s-%s.png' % (b, k)))
    Image.open('game/%s/body_smile.png' % b).save(os.path.join(ART, 'pet-%s-body.png' % b))
print('ok')
