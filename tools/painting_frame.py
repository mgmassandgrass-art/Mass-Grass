"""The one oak frame every painting on the paintings page wears: a real photograph (Canva, holder page 65 of DAHWgLZfDEc; blank in
drafts/mockups/gallery/oak.jpg) cut to the wood -> web/assets/fr-oak.webp, used as a CSS border-image so any shape fits.
    python3 tools/painting_frame.py      prints the slice for the CSS"""
import os
from PIL import Image

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT, IN = (74, 70, 906, 905), (131, 126, 849, 849)   # the frame's outer edge and its opening, a hair inside the wood so no blank shows

Image.open(R + '/drafts/mockups/gallery/oak.jpg').convert('RGB').crop(OUT).save(R + '/web/assets/fr-oak.webp', quality=84, method=6)
print('slice t r b l:', IN[1] - OUT[1], OUT[2] - IN[2], OUT[3] - IN[3], IN[0] - OUT[0])
