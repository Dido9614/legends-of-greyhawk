# Нарязва големите карти на плочки 768x768 по нива (за картата в сайта).
# Градът в сайта е от „Images/Грейхоук/Грейхоук без етикети.webp“, наместен върху TheFreeCityofGreyhawk (4926x6991), за да паснат щифтовете.
import sys, os, json, io, base64
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
SRC = "/mnt/user-data/uploads/Legends of Greyhawk/_Система/Assets/Maps/"
MAPS = {"world": ("GreyhawkWorld.webp", 0.6), "environs": ("GreyhawkCityEnvirons.webp", 1.0),
        "city": ("TheFreeCityofGreyhawk.webp", 1.0), "hommlet": ("Хомлет.webp", 1.0)}
T = 768; out = sys.argv[1]; cfg = {"T": T, "maps": {}}
for key, (fn, top) in MAPS.items():
    im = Image.open(SRC + fn).convert("RGB"); W, H = im.size
    levels = []; p = top
    while True:
        w, h = max(1, round(W * p)), max(1, round(H * p))
        lv = im.resize((w, h), Image.LANCZOS) if p != 1 else im
        c, r = -(-w // T), -(-h // T)
        d = f"{out}/{key}/{len(levels)}"; os.makedirs(d, exist_ok=True)
        for j in range(r):
            for i in range(c):
                lv.crop((i * T, j * T, min(w, (i + 1) * T), min(h, (j + 1) * T))).save(f"{d}/{j}-{i}.webp", quality=78, method=4)
        levels.append(dict(p=p, w=w, h=h, c=c, r=r))
        if c == 1 and r == 1: break
        p /= 2
    lq = lv.copy(); lq.thumbnail((360, 360)); b = io.BytesIO(); lq.save(b, "webp", quality=45, method=6)  # малка картина под плочките, за да няма празно
    cfg["maps"][key] = dict(W=W, H=H, levels=levels, lq="data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()); print(key, W, H, len(levels), flush=True)
json.dump(cfg, open(out + "/tiles.json", "w"))
