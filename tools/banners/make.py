#!/usr/bin/env python3
"""Рисува банерите на местата от картата в content/banners и пише data/banners.json.
Нужни са cairocffi, opencv и numpy. Готовите картинки са в хранилището – build.py само ги копира.
  python3 tools/banners/make.py            всички липсващи
  python3 tools/banners/make.py --all      всички наново
  python3 tools/banners/make.py "Велуна"   само тези места
Собствена картина: сложи я в content/banners и впиши името ѝ в data/banners.json срещу мястото; полето "свои" я пази."""
import json, os, sys, zlib
os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ".")
from draw import *
from scenes import N
from street import scene
R = "../.."
MK = json.load(open(f"{R}/data/markers.json")); Q = json.load(open(f"{R}/data/regions.json"))["квартали"]
J = f"{R}/data/banners.json"; D = json.load(open(J)) if os.path.exists(J) else {"места": {}, "свои": [], "гербове": {}}
only = [a for a in sys.argv[1:] if a != "--all"]; seen = {}; todo = []
for m in MK + [dict(q, m="city", t="Quarter") for q in Q]:
    k = f"{m['m']}|{m['n']}"; i = seen[k] = seen.get(k, 0) + 1
    key = k if i == 1 else f"{k}#{i}"; z = zlib.crc32((m["n"] if m["m"] in ("world", "environs") else key).encode())
    if key in D["свои"]: continue
    f = "%08x.webp" % z; D["места"][key] = f
    if (m["n"] in only) if only else ("--all" in sys.argv or not os.path.exists(f"{R}/content/banners/{f}")): todo.append((m, f, z % 100000))
done = set()
for m, f, z in todo:
    if f in done: continue
    done.add(f)
    if m["m"] in ("world", "environs"):
        if m["n"] not in N: print("няма сцена за", m["n"]); del D["места"][f"{m['m']}|{m['n']}"]; continue
        k, fn = N[m["n"]]; s = Scene(k, z); fn(s)
    else: s = scene(m["n"], m.get("t"), m["m"], z)
    cv2.imwrite(f"{R}/content/banners/{f}", cv2.cvtColor(s.done(), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, 76])
json.dump(D, open(J, "w"), ensure_ascii=False, indent=1)
print(len(done), "нарисувани,", len(D["места"]), "места с банер")
