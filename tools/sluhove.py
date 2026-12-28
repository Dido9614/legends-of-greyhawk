"""Обновява „Слухове по кръчмите“ на сайта от бележките на ДМ-а.
   python3 tools/sluhove.py "<Слухове по кръчмите (DM).md>" "<data.json на Calendarium>"
Влизат само слуховете до днешната дата в играта и само колоните „Слух“ и „Къде се чува“. Колоната „DM“ и бъдещите слухове никога не се записват тук.
Накрая пише колко нови слуха има; „няма промяна“ значи, че няма какво да се качва."""
import json, os, re, sys, time
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); NOTE = "Слухове по кръчмите.md"
BG = ["Нийдфест", "Файърсийк", "Рединг", "Колдевен", "Гроуфест", "Плантинг", "Флоктайм", "Уийлсън", "Ричфест", "Рийпинг", "Гудмънт", "Харвестър", "Брюфест", "Пачуол", "Редириът", "Сънсеб"]
EN = ["Needfest", "Fireseek", "Readying", "Coldeven", "Growfest", "Planting", "Flocktime", "Wealsun", "Richfest", "Reaping", "Goodmonth", "Harvester", "Brewfest", "Patchwall", "Ready'reat", "Sunsebb"]
norm = lambda s: re.sub(r"[’'`ʼ\s]", "", s.lower())
MON = {norm(n): i for l in (BG, EN) for i, n in enumerate(l)} | {norm("Реди'риът"): 14, norm("Колдивън"): 3, norm("Уелсън"): 7}
clean = lambda s: re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", s)
def main(src, cal):
    c = next(x for x in json.load(open(cal, encoding="utf-8"))["calendars"] if x["name"] == "Calendar of Greyhawk")["current"]
    now, rows = (c["year"], c["month"], c["day"]), []
    for l in open(src, encoding="utf-8").read().replace("\r\n", "\n").split("\n"):
        if not l.startswith("|") or re.match(r"\|\s*:?-", l): continue
        x = [q.strip() for q in l.split("|")[1:-1]]
        if len(x) < 2 or x[0] == "Дата" or x[0] in "—-": continue
        m = re.match(r"(\d{1,2})\s+(.+?)\s+(\d{3,4})(?:\s*CY)?$", x[0], re.I)
        if not m or norm(m[2]) not in MON: print("Неразбрана дата:", x[0]); continue
        rows.append(((int(m[3]), MON[norm(m[2])], int(m[1])), clean(x[1]), clean(x[2]) if len(x) > 2 else ""))
    rows = sorted((r for r in rows if r[0] <= now), key=lambda r: r[0], reverse=True)
    if not rows: sys.exit("Няма нито един слух до днешната дата – спирам, нещо не е наред.")
    L = ["---", "dg-publish: true", "---", "", "> [!quote] Какво се говори по кръчмите и пазарите на Грейхоук.", f"> Последни новини към **{now[2]} {BG[now[1]]} {now[0]} CY**. Не всичко, което се говори, е вярно.", ""]
    last = None
    for (y, m, d), t, w in rows:
        if (y, m) != last: L += ["", f"## {BG[m]} {y} CY", ""]; last = (y, m)
        L.append(f"- **{d} {BG[m]}** – {t}" + (f" *(чува се: {w})*" if w else ""))
    L += ["", "Датите и празниците – в [[Календар и празници]]; историята – в [[Хронология на света]].", ""]
    p, new = f"{R}/content/vault/{NOTE}", "\n".join(L); old = open(p, encoding="utf-8").read()
    if new == old: return print("няма промяна")
    a, b = ({x for x in s.split("\n") if x.startswith("- **")} for s in (old, new))
    open(p, "w", encoding="utf-8").write(new); q = f"{R}/data/mtimes.json"; j = json.load(open(q, encoding="utf-8")); j[NOTE] = int(time.time() * 1000)
    open(q, "w", encoding="utf-8").write(json.dumps(j, ensure_ascii=False, indent=1) + "\n")
    print(f"нови: {len(b - a)}, махнати: {len(a - b)}"); [print("+", x) for x in new.split("\n") if x in b - a]; [print("-", x) for x in a - b]
main(*sys.argv[1:3])
