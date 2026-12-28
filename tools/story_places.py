#!/usr/bin/env python3
"""The paintings at the head of the months of "Places in Gaza" (web/assets/gz-MM.webp), cut out for the story page: sp-MM.webp.
The small printed place name on the edge of each painting stays out of the cut."""
import os
from PIL import Image
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'assets')
for m in range(1, 13):
    im = Image.open(os.path.join(A, f'gz-{m:02d}.webp')).convert('RGB')
    im.crop((14, 26, 614, 588)).save(os.path.join(A, f'sp-{m:02d}.webp'), quality=86, method=6)
