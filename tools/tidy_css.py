# Еднократна чистка на site/app.css по правилата на Hallmark и unslop:
# цветовете минават през токени в :root, отстъпите са на стъпка 4px, html и body режат хоризонталното преливане.
import re, sys, colorsys
p = sys.argv[1]
css = open(p, encoding="utf-8").read()

# --- 1. токени за цветовете ---
root_m = re.search(r":root\{[^}]*\}", css)
root = root_m.group(0)
tokens = dict(re.findall(r"(--[\w-]+):(#[0-9a-fA-F]{3,8})", root))
def rgb(h):
    h = h.lstrip("#")
    if len(h) == 3: h = "".join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def dist(a, b): return sum((x - y) ** 2 for x, y in zip(a, b)) ** .5
NAMES = {}
new = []
def name_for(r, g, b):
    hh, ll, ss = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    tone = "ink" if ll < .3 else "paper" if ll > .85 else "mid"
    hue = int(hh * 360)
    fam = "red" if hue < 25 or hue > 340 else "amber" if hue < 60 else "green" if hue < 170 else "blue" if hue < 260 else "violet"
    if ss < .12: fam = "grey"
    base = f"--{fam}-{tone}"
    n = base; i = 2
    while n in NAMES.values() or n in tokens: n = f"{base}-{i}"; i += 1
    return n
def tok_hex(h):
    c = rgb(h)
    best = min(tokens.items(), key=lambda kv: dist(rgb(kv[1]), c), default=None)
    if best and dist(rgb(best[1]), c) < 14:
        return f"var({best[0]})"
    key = "#%02x%02x%02x" % c
    if key not in NAMES:
        NAMES[key] = name_for(*c); new.append((NAMES[key], key))
    return f"var({NAMES[key]})"
def tok_rgba(m):
    r, g, b, a = m.group(1), m.group(2), m.group(3), m.group(4)
    key = "#%02x%02x%02x" % (int(r), int(g), int(b))
    v = tok_hex(key)
    return f"color-mix(in srgb,{v} {round(float(a) * 100)}%,transparent)"
head, body = css[:root_m.end()], css[root_m.end():]
# не пипаме цветовете вътре в SVG data: адресите (шума на хартията и корка)
parts = re.split(r'(url\("data:[^"]*"\))', body)
for i in range(0, len(parts), 2):
    s = parts[i]
    s = re.sub(r"rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)", tok_rgba, s)
    s = re.sub(r"#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-fA-F])(?=[^{]*;|[^{]*\})", lambda m: tok_hex(m.group(0)) if not re.match(r"#[0-9a-fA-F]{8}$", m.group(0)) else m.group(0), s)
    # #rrggbbaa → color-mix
    s = re.sub(r"#([0-9a-fA-F]{6})([0-9a-fA-F]{2})\b", lambda m: f"color-mix(in srgb,{tok_hex('#' + m.group(1))} {round(int(m.group(2), 16) / 2.55)}%,transparent)", s)
    s = re.sub(r"#([0-9a-fA-F]{3})([0-9a-fA-F])\b(?![0-9a-fA-F])", lambda m: f"color-mix(in srgb,{tok_hex('#' + m.group(1))} {round(int(m.group(2) * 2, 16) / 2.55)}%,transparent)", s)
    parts[i] = s
body = "".join(parts)
root2 = root[:-1] + ";" + ";".join(f"{n}:{h}" for n, h in new) + "}"
root2 = root2.replace(";;", ";")
css = head.replace(root, root2) + body
# чистото бяло в токените → леко затоплено
css = re.sub(r"(--[\w-]+):#fff(?:fff)?\b", r"\1:#fffdf8", css)

# --- 2. отстъпи на стъпка 4px ---
def snap(v):
    n = int(v)
    if n <= 2: return str(n)
    return str(max(4, round(n / 4) * 4))
def fix_decl(m):
    prop, val = m.group(1), m.group(2)
    val = re.sub(r"(?<![\w.])(-?)(\d+)px", lambda k: k.group(1) + snap(k.group(2)) + "px", val)
    return f"{prop}:{val}"
css = re.sub(r"((?:margin|padding|gap|row-gap|column-gap)(?:-(?:top|right|bottom|left|inline|block)(?:-start|-end)?)?):([^;}]+)", fix_decl, css)
open(p, "w", encoding="utf-8").write(css)
print("нови токени:", len(new))
