"""Hutengeneza icons zote za KarataPro kutoka tools/logo/*.svg
Run: python tools/make_icons.py   (needs: pip install playwright pillow && playwright install chromium)"""
import os
from playwright.sync_api import sync_playwright
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'logo')
OUT = os.path.join(HERE, '..', 'icons')
JOBS = [('any.svg', 'icon-512.png', 512), ('any.svg', 'icon-192.png', 192),
        ('mask.svg', 'icon-maskable-512.png', 512), ('mask.svg', 'icon-maskable-192.png', 192),
        ('sm_any.svg', 'favicon-48.png', 48), ('sm_any.svg', 'favicon-32.png', 32),
        ('sm_any.svg', 'favicon-16.png', 16), ('badge.svg', 'badge-96.png', 96)]

with sync_playwright() as p:
    b = p.chromium.launch()
    for svg, out, size in JOBS:
        s = open(os.path.join(SRC, svg)).read().replace('<svg ', f'<svg width="{size}" height="{size}" ', 1)
        pg = b.new_page(viewport={'width': size, 'height': size})
        pg.set_content(f'<body style="margin:0;background:transparent">{s}</body>')
        pg.screenshot(path=os.path.join(OUT, out), omit_background=True)
    b.close()
imgs = [Image.open(os.path.join(OUT, f'favicon-{s}.png')).convert('RGBA') for s in (48, 32, 16)]
imgs[0].save(os.path.join(OUT, '..', 'favicon.ico'), format='ICO', sizes=[(48, 48), (32, 32), (16, 16)], append_images=imgs[1:])
print('Imekamilika.')
