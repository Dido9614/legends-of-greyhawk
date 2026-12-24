"""Събира използваните силуети от game-icons.net (CC BY 3.0) в data/icons.json. Пуска се ръчно при нова икона:
   python3 tools/icons.py <път до @iconify-json/game-icons>/icons.json
Символите с „@“ са рисувани за сайта."""
import json, math, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
G = json.load(open(sys.argv[1]))["icons"]
L = lambda n: json.load(open(f"{R}/data/{n}.json", encoding="utf-8"))
b = lambda k: G[k]["body"]
at = lambda k, x, y, s, c="currentColor", extra="": f'<g transform="translate({x} {y}) scale({s})"{extra}>{b(k)}</g>'
ln = lambda pts, w=22, c="currentColor", f="none": f'<path d="{pts}" fill="{f}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def star(cx, cy, r):
    return "M" + "L".join(f"{cx + (r if i % 2 == 0 else r * .42) * math.sin(i * math.pi / 5):.1f} {cy - (r if i % 2 == 0 else r * .42) * math.cos(i * math.pi / 5):.1f}" for i in range(10)) + "z"
rot = lambda s, a: f'<g transform="rotate({a} 256 256)">{s}</g>'
RED, GREEN = "#e2523f", "#8fc36a"
arrow = "M256 60V400M200 330l56 80 56-80M222 60l34 34 34-34"
spiral = "M256 256" + "".join(f"L{256 + (12 + t * 5.1) * math.cos(t * .42):.1f} {256 + (12 + t * 5.1) * math.sin(t * .42):.1f}" for t in range(0, 40))
bone = '<path d="M150 236h212a30 30 0 1 1 34 20 30 30 0 1 1-34 20H150a30 30 0 1 1-34-20 30 30 0 1 1 34-20z" fill="currentColor"/>'
OWN = {
 "elemental": ln("M256 70L466 434H46z", 30) + ln("M256 70V312M46 434L256 312M466 434L256 312", 26),
 "Беори": f'<circle cx="256" cy="256" r="180" fill="{GREEN}"/><circle cx="256" cy="256" r="206" fill="none" stroke="currentColor" stroke-width="16"/>',
 "Бокоб": ln("M256 50L476 436H36z", 28) + at("crystal-cluster", 156, 205, .39),
 "Инкаболус": ln("M256 30L482 256 256 482 30 256z", 26) + at("beast-eye", 120, 120, .53),
 "Истус": '<path d="M236 40h40v70c50 40 60 90 60 146s-10 106-60 146v70h-40v-70c-50-40-60-90-60-146s10-106 60-146z" fill="currentColor"/>' + ln("M336 220c70-10 90-70 130-70M336 256c70 0 90 0 130 0M336 292c70 10 90 70 130 70", 14) + '<path d="M182 215h148M176 256h160M182 297h148" stroke="#0007" stroke-width="12"/>',
 "Селестиан": f'<circle cx="256" cy="256" r="210" fill="none" stroke="currentColor" stroke-width="20"/><path d="' + "".join(star(256 + 140 * math.cos(math.radians(a)), 300 + 140 * -math.sin(math.radians(a)), 36) for a in range(0, 181, 30)) + '" fill="currentColor"/>',
 "Кътбърт": "".join(rot(ln("M256 30V130" if i % 2 else "M256 66V130", 20), i * 22.5) for i in range(16)) + '<circle cx="256" cy="256" r="92" fill="none" stroke="currentColor" stroke-width="24"/><circle cx="256" cy="256" r="34" fill="currentColor"/>',
 "Фарлангн": '<circle cx="256" cy="256" r="200" fill="none" stroke="currentColor" stroke-width="24"/>' + ln("M66 220q190-90 380 0M58 276q198-70 396 0M92 356q164-50 328 0", 20),
 "Хекстор": "".join(f'<g transform="rotate({a} 256 90) scale(1 1)">{ln(arrow, 16)}</g>' for a in (-50, -30, -10, 10, 30, 50)),
 "Корд": "".join(rot('<path d="M249 256V90l-22 0 29-60 29 60h-22v166z" fill="currentColor"/>' if i % 2 else '<path d="M247 256V120h18v136zM222 50h68l10 34-10 40h-68l-10-40z" fill="currentColor"/>', i * 45) for i in range(8)),
 "Обад-Хай": at("oak-leaf", 10, 0, .8) + at("acorn", 270, 270, .44),
 "Фолтус": b("sun") + '<circle cx="256" cy="256" r="92" fill="currentColor"/><circle cx="290" cy="236" r="78" fill="#2b2118"/>',
 "Ралишаз": rot(bone, 90) + rot(bone, 30) + rot(bone, -30),
 "Тариздун": ln(spiral, 26),
 "Улаа": b("mountains") + f'<path d="M256 292l52 44-52 84-52-84z" fill="{RED}" stroke="currentColor" stroke-width="10"/>',
 "Векна": b("hand") + '<path d="M229 343q86-92 172 0q-86 92-172 0z" fill="#2b2118"/><circle cx="315" cy="343" r="26" fill="currentColor"/>',
 "Уии Жас": f'<g color="{RED}">{b("burning-skull")}</g>',
 "Иуз": ln("M256 46L379 425 57 191H455L133 425z", 18) + '<path d="M166 262q90-84 180 0q-90 84-180 0z" fill="currentColor"/><circle cx="256" cy="262" r="28" fill="#2b2118"/>',
 "Прокан": '<g transform="translate(0 -40) rotate(-135 256 256)">' + b("trident") + '</g>' + ln("M40 380q54-60 108 0t108 0 108 0 108 0M40 440q54-60 108 0t108 0 108 0 108 0", 24),
 "Норебо": at("dice-eight-faces-eight", 0, 20, .62) + at("dice-eight-faces-eight", 196, 180, .62),
}
SAME = {"Нерул": "reaper-scythe", "Пелор": "sun", "Рао": "hearts", "Берей": "wheat", "Ехлонна": "unicorn", "Еритхнул": "drop", "Хейронеус": "power-lightning", "Олидамара": "duality-mask",
        "Сирул": "snake-tongue", "Тритерон": "heavy-thorny-triskelion", "Зилкус": "swap-bag", "Ксербо": "tortoise", "Загиг": "jester-hat"}
out = {k if k == "elemental" else "б-" + k: v for k, v in OWN.items()}
out |= {"б-" + k: (f'<g color="{RED}">{b(v)}</g>' if k == "Еритхнул" else b(v)) for k, v in SAME.items()}
UI = ["castle", "open-book", "treasure-map", "hood", "hamburger-menu", "crossed-swords", "shield-reflect", "dragon-head", "sun", "scroll-unfurled", "conversation", "trophy", "spider-web", "bookshelf", "calendar", "hourglass", "abacus", "smartphone", "peanut", "two-coins", "camping-tent", "plain-dagger", "lyre", "warlock-eye"]
used = set(UI) | {x["икона"] for x in L("factions")["фракции"] + L("threats")["заплахи"] + L("gods")["сили"] + L("peoples")["народи"]}
for k in sorted(used):
    if k[0] != "@":
        out[k] = b(k)
json.dump({"_за_какво": "Силуети от game-icons.net (Lorc, Delapouite и др., CC BY 3.0). Прави се от tools/icons.py", "икони": out}, open(f"{R}/data/icons.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "икони", os.path.getsize(f"{R}/data/icons.json") // 1024, "KB")
