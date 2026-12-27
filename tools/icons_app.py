# Иконите на приложението: гербът на Свободния град върху пергамент.  python3 tools/icons_app.py <герб.png с прозрачен фон>
import sys
from PIL import Image, ImageDraw, ImageFilter
S = 2048
crest = Image.open(sys.argv[1]).convert("RGBA"); crest = crest.crop(crest.getbbox())
def paper():
    g = Image.radial_gradient("L").resize((S, S), Image.BICUBIC)  # светло в средата, по-тъмно към ръба
    return Image.composite(Image.new("RGB", (S, S), "#d9c48f"), Image.new("RGB", (S, S), "#fbf7ea"), g).convert("RGBA")
def icon(part, rounded):
    im = paper(); h = round(S * part); w = round(crest.width * h / crest.height); c = crest.resize((w, h), Image.LANCZOS)
    at = ((S - w) // 2, (S - h) // 2 + round(S * .012))
    sh = Image.new("RGBA", (S, S)); sh.paste((60, 35, 10, 120), (at[0], at[1] + 26), c.getchannel("A")); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(34))); im.alpha_composite(c, at)
    if rounded:
        m = Image.new("L", (S, S)); ImageDraw.Draw(m).rounded_rectangle((0, 0, S - 1, S - 1), S * .2, fill=255); im.putalpha(m)
    return im
for name, part, rounded, size in (("gerb-192", .82, True, 192), ("gerb-512", .82, True, 512), ("gerb-mask", .62, False, 512), ("gerb-180", .76, False, 180), ("gerb-48", .9, True, 48)):
    im = icon(part, rounded).resize((size, size), Image.LANCZOS)
    (im if rounded else im.convert("RGB")).save(f"site/{name}.png", optimize=True)
