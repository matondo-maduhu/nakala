"""Generates all PWA icons / favicons into ./icons (run: python tools/make_icons.py).
Needs: pip install pillow numpy"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons')
os.makedirs(OUT, exist_ok=True)
S = 1024  # master canvas; everything is drawn on a 512 grid and scaled x2


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(size, c1, c2, c3=None):
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    t = np.clip((x + y) / (2 * (size - 1)), 0, 1)[..., None]
    c1, c2 = np.array(c1, np.float32), np.array(c2, np.float32)
    if c3 is None:
        arr = c1 + (c2 - c1) * t
    else:
        c3 = np.array(c3, np.float32)
        arr = np.where(t < .55, c1 + (c2 - c1) * (t / .55), c2 + (c3 - c2) * ((t - .55) / .45))
    return Image.fromarray(arr.astype(np.uint8), 'RGB').convert('RGBA')


def rr(d, box, r, fill):
    d.rounded_rectangle([v * 2 for v in box], radius=r * 2, fill=fill)


def layer():
    return Image.new('RGBA', (S, S), (0, 0, 0, 0))


def shadow(img, blur=14, dy=10, alpha=90):
    a = img.split()[3].point(lambda v: int(v * alpha / 255))
    sh = Image.new('RGBA', img.size, (4, 12, 24, 0))
    sh.putalpha(a)
    sh = sh.filter(ImageFilter.GaussianBlur(blur * 2))
    out = Image.new('RGBA', img.size, (0, 0, 0, 0))
    out.paste(sh, (0, dy * 2), sh)
    return out


FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fonts', 'Montserrat-Variable.ttf')


def font(px, weight=800):
    from PIL import ImageFont
    f = ImageFont.truetype(FONT, px)
    try:
        f.set_variation_by_axes([weight])
    except Exception:
        pass
    return f


def text_center(d, xy, txt, fnt, fill):
    """Draw txt so its INK (not its line box) is centred on xy."""
    l, t, r, b = d.textbbox((0, 0), txt, font=fnt)
    d.text((xy[0] - (l + r) / 2, xy[1] - (t + b) / 2), txt, font=fnt, fill=fill)


def artwork(simple=False):
    """Blandi Online Enterprises mark: bold 'B' monogram + gold dollar coin badge (coin omitted in simple/favicon)."""
    art = layer()
    d = ImageDraw.Draw(art)
    if simple:
        text_center(d, (S / 2, S / 2 + 8), 'OE', font(560, 900), (255, 255, 255, 255))
        return art
    # monogram
    mono = layer()
    md = ImageDraw.Draw(mono)
    text_center(md, (420, 400), 'OE', font(450, 900), (255, 255, 255, 255))
    art.alpha_composite(shadow(mono, 12, 8, 70))
    art.alpha_composite(mono)
    # coin badge with $
    badge = layer()
    bd = ImageDraw.Draw(badge)
    cx, cy, r = 700, 700, 190
    bd.ellipse([cx - r - 22, cy - r - 22, cx + r + 22, cy + r + 22], fill=(255, 255, 255, 255))
    g = Image.new('RGBA', (S, S))
    y, x = np.mgrid[0:S, 0:S].astype(np.float32)
    dist = np.sqrt((x - (cx - 60)) ** 2 + (y - (cy - 70)) ** 2) / (r * 1.75)
    t = np.clip(dist, 0, 1)[..., None]
    c1, c2, c3 = np.array((255, 243, 176), np.float32), np.array((245, 179, 1), np.float32), np.array((168, 90, 7), np.float32)
    arr = np.where(t < .5, c1 + (c2 - c1) * (t / .5), c2 + (c3 - c2) * ((t - .5) / .5))
    g = Image.fromarray(arr.astype(np.uint8), 'RGB').convert('RGBA')
    m = Image.new('L', (S, S), 0)
    ImageDraw.Draw(m).ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    badge.paste(g, (0, 0), m)
    bd = ImageDraw.Draw(badge)
    bd.ellipse([cx - r + 26, cy - r + 26, cx + r - 26, cy + r - 26], outline=(138, 75, 8, 150), width=8)
    text_center(bd, (cx, cy + 4), '$', font(250, 800), (124, 58, 5, 255))
    art.alpha_composite(shadow(badge, 10, 8, 80))
    art.alpha_composite(badge)
    return art


def fit(art, scale, dx=0, dy=0):
    """Scale artwork about the canvas centre."""
    n = int(S * scale)
    a = art.resize((n, n), Image.LANCZOS)
    out = layer()
    out.alpha_composite(a, ((S - n) // 2 + dx, (S - n) // 2 + dy))
    return out


def background(radius_frac=None):
    bg = gradient(S, (13, 20, 64), (42, 67, 214), (91, 124, 255))
    hl = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(hl).ellipse([-260, -420, 800, 480], fill=(120, 150, 255, 40))
    bg.alpha_composite(hl.filter(ImageFilter.GaussianBlur(80)))
    if radius_frac:
        mk = Image.new('L', (S, S), 0)
        ImageDraw.Draw(mk).rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * radius_frac), fill=255)
        bg.putalpha(mk)
    return bg


def save(img, name, size):
    img.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name), optimize=True)


art, art_simple = artwork(), artwork(simple=True)

# any-purpose (rounded, transparent corners)
base = background(0.225)
base.alpha_composite(fit(art, 1.0, 0, 6))
save(base, 'icon-512.png', 512)
save(base, 'icon-192.png', 192)

# maskable: full-bleed, content inside the 80% safe zone
mk = background()
mk.alpha_composite(fit(art, 0.74, 0, 4))
save(mk, 'icon-maskable-512.png', 512)
save(mk, 'icon-maskable-192.png', 192)

# iOS home screen icon: opaque, no transparency (iOS rounds it itself)
ap = background()
ap.alpha_composite(fit(art, 0.9, 0, 4))
save(ap.convert('RGB').convert('RGBA'), 'apple-touch-icon.png', 180)

# favicons: simplified art, bigger on the tile
fv = background(0.22)
fv.alpha_composite(fit(art_simple, 1.12, -6, 8))
save(fv, 'favicon-32.png', 32)
save(fv, 'favicon-16.png', 16)
save(fv, 'favicon-48.png', 48)
fv.resize((256, 256), Image.LANCZOS).save(os.path.join(OUT, '..', 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])

# notification badge: MUST be monochrome (white on transparent) - Android uses only the alpha channel
badge = layer()
text_center(ImageDraw.Draw(badge), (S / 2, S / 2 + 10), 'OE', font(640, 900), (255, 255, 255, 255))
save(badge, 'badge-96.png', 96)

# social / splash style large image used in notifications & share previews
print('OK ->', sorted(os.listdir(OUT)))
