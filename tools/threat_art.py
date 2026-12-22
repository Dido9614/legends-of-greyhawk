"""Картинки за заплахите: име -> (файл, (x0,y0,x1,y1) изрязване в части от 0 до 1). Резултатът е 640x800 в content/portraits.
Каквото не стига до 4:5, се допълва с пергамент; белият фон се слива с него."""
import sys, json, os
from PIL import Image, ImageChops
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PAR = (243, 234, 208)
def make(name, src, box=(0, 0, 1, 1), paper=False):
    im = Image.open(src).convert("RGBA"); W, H = im.size
    if im.getextrema()[3][0] < 250: paper = True
    bg = Image.new("RGBA", im.size, (255, 255, 255, 255)); bg.alpha_composite(im); im = bg.convert("RGB")
    im = im.crop([int(box[0] * W), int(box[1] * H), int(box[2] * W), int(box[3] * H)])
    if paper: im = ImageChops.multiply(im, Image.new("RGB", im.size, PAR))
    w, h = im.size
    if paper:
        s = min(640 / w, 800 / h); im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
        c = Image.new("RGB", (640, 800), PAR); c.paste(im, ((640 - im.width) // 2, (800 - im.height) // 2 if im.height > 700 else (640 - im.height) // 2 + 32))
    else:
        s = max(640 / w, 800 / h); im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
        x, y = (im.width - 640) // 2, (im.height - 800) // 2; c = im.crop((x, y, x + 640, y + 800))
    c.save(f"{R}/content/portraits/{name}.webp", quality=84, method=6)
if __name__ == "__main__":
    for j in json.load(open(sys.argv[1])): make(*j)
