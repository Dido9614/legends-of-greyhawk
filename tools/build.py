# Сглобява сайта за играчите от бележките в content/ и данните в data/.
# Пуска се от GitHub Actions при всяко качване; може и на ръка:  python tools/build.py
# Изход: папка _site/ (тя се качва в GitHub Pages).
import re, json, os, sys, glob, shutil, html, subprocess, time
from urllib.parse import unquote
from markdown_it import MarkdownIt

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VAULT = f"{ROOT}/content/vault"
IMAGES = f"{ROOT}/content/images"
PORTRAITS = f"{ROOT}/content/portraits"
# портрети, които не бива да се показват на играчите (напр. истинският Рен'о)
NO_PORTRAIT = set()
PARTY_PORTRAIT = {h["име"]: h.get("портрет", "") for h in json.load(open(f"{ROOT}/data/party.json", encoding="utf-8"))["герои"]}
DATA = f"{ROOT}/data"
OUT = f"{ROOT}/_site"

TR = dict(а="a", б="b", в="v", г="g", д="d", е="e", ж="zh", з="z", и="i", й="j", к="k", л="l", м="m", н="n", о="o", п="p", р="r", с="s", т="t", у="u", ф="f", х="h", ц="cz", ч="ch", ш="sh", щ="shh", ъ="", ь="", ю="yu", я="ya")
def slug(s):
    s = "".join(TR.get(c, c) for c in s.lower())
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")
def load(name): return json.load(open(f"{DATA}/{name}", encoding="utf-8"))
def esc(s): return html.escape(s, quote=True)

md = MarkdownIt("commonmark", {"html": True, "breaks": True}).enable("table").enable("strikethrough")
shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(OUT + "/img", exist_ok=True); os.makedirs(OUT + "/portraits", exist_ok=True)

# ---------- кога е променена всяка бележка ----------
mt = {k: v for k, v in load("mtimes.json").items() if not k.startswith("_")}
def mtime(rel):
    if rel in mt:
        return mt[rel]
    try:
        out = subprocess.run(["git", "log", "-1", "--format=%ct", "--", f"content/vault/{rel}"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
        return int(out) * 1000 if out else 0
    except Exception:
        return 0

# ---------- бележки ----------
pages = {}
for p in sorted(glob.glob(VAULT + "/**/*.md", recursive=True)):
    raw = open(p, encoding="utf-8").read()
    fm = {}
    m = re.match(r"^---\n(.*?)\n---\n?", raw, re.S)
    if m:
        for line in m.group(1).splitlines():
            if ":" in line:
                k, v = line.split(":", 1); fm[k.strip()] = v.strip()
        raw = raw[m.end():]
    if fm.get("dg-publish") == "false":
        continue
    rel = os.path.relpath(p, VAULT)
    title = os.path.splitext(os.path.basename(p))[0]
    folder = os.path.dirname(rel)
    pages[title] = dict(id=slug(title), t=title, folder=folder, raw=raw, fm=fm, links=[], mt=mtime(rel))
by_name = {k.lower(): v for k, v in pages.items()}
ids = {v["id"] for v in pages.values()}

# ---------- картинки ----------
imgs = {}
for f in glob.glob(IMAGES + "/*"):
    n = os.path.splitext(os.path.basename(f))[0]
    if n.endswith(" (телефон)"):
        imgs[n[:-10]] = f          # по-леката версия печели
    else:
        imgs.setdefault(n, f)
def img_src(name):
    base = os.path.splitext(name)[0]
    f = imgs.get(base)
    if not f:
        return None
    out = slug(base) + os.path.splitext(f)[1]
    if not os.path.exists(OUT + "/img/" + out):
        shutil.copy(f, OUT + "/img/" + out)
    return "img/" + out
def portrait(name):
    f = f"{PORTRAITS}/{name}"
    if not name or not os.path.exists(f):
        return None
    out = slug(os.path.splitext(name)[0]) + os.path.splitext(name)[1]
    shutil.copy(f, OUT + "/portraits/" + out)
    return "portraits/" + out

CALLOUT_TITLES = dict(tip="Съвет", note="Бележка", info="Информация", quote="Цитат", example="Пример", summary="Обобщение", abstract="Обобщение", danger="Внимание", warning="Внимание", bug="Бележка")

def href_for(target, anchor=None):
    pg = by_name.get(target.strip().lower())
    if not pg:
        return None, None
    return "#p-" + pg["id"] + ("--" + slug(anchor) if anchor else ""), pg

def section_of(raw, heading):
    lines = raw.split("\n"); out = None; lvl = 0
    for ln in lines:
        m = re.match(r"^(#{1,6})\s+(.*?)\s*$", ln)
        if out is None:
            if m and slug(m.group(2).replace("**", "")) == slug(heading):
                out = []; lvl = len(m.group(1))
            continue
        if m and len(m.group(1)) <= lvl:
            break
        out.append(ln)
    return "\n".join(out) if out is not None else ""

BLOCKS = []
def inline(s, page, depth):
    def emb(m):
        target, _, size = m.group(1).partition("|")
        if re.search(r"\.(webp|png|jpe?g|gif)$", target, re.I):
            src = img_src(target)
            if not src:
                return ""
            w = f' width="{esc(size)}"' if size.isdigit() else ""
            return f'<img src="{src}" alt="{esc(os.path.splitext(target)[0])}" loading="lazy"{w}>'
        name, _, head = target.partition("#")
        pg = by_name.get(name.strip().lower())
        if not pg or depth > 2:
            return ""
        body = section_of(pg["raw"], head) if head else pg["raw"]
        page["links"].append(pg["id"])
        BLOCKS.append(f'<div class="embed">{render(body, page, depth + 1)}</div>')
        return "\n\n@@EMB" + str(len(BLOCKS) - 1) + "@@\n\n"
    s = re.sub(r"!\[\[([^\]]+)\]\]", emb, s)
    def wl(m):
        inner = m.group(1).replace("\\|", "|")
        target, _, alias = inner.partition("|")
        name, _, anchor = target.partition("#")
        label = alias or (anchor if not name else name)
        h, pg = href_for(name or page["t"], anchor or None)
        if not h:
            return f'<span class="dead" title="Тази страница още не е публикувана">{esc(label)}</span>'
        if pg["id"] != page["id"]:
            page["links"].append(pg["id"])
        return f'<a class="wl" href="{h}">{esc(label)}</a>'
    s = re.sub(r"\[\[([^\]]+)\]\]", wl, s)
    return re.sub(r"==([^=\n]+)==", r"<mark>\1</mark>", s)

def render(raw, page, depth=0):
    raw = re.sub(r"%%.*?%%", "", raw, flags=re.S)
    lines = raw.split("\n"); out = []; i = 0; in_code = False
    while i < len(lines):
        ln = lines[i]
        if ln.startswith("```"):
            in_code = not in_code; out.append(ln); i += 1; continue
        m = None if in_code else re.match(r"^>\s*\[!(\w+)\]([+-]?)\s*(.*)$", ln)
        if m:
            kind, fold, title = m.group(1).lower(), m.group(2), m.group(3)
            body = []; i += 1
            while i < len(lines) and lines[i].startswith(">") and not re.match(r"^>\s*\[!", lines[i]):
                body.append(re.sub(r"^>\s?", "", lines[i])); i += 1
            t = md.renderInline(inline(title, page, depth)) if title else CALLOUT_TITLES.get(kind, kind.title())
            b = render("\n".join(body), page, depth)
            if fold:
                h = f'<details class="co co-{kind}"{" open" if fold == "+" else ""}><summary>{t}</summary><div class="cb">{b}</div></details>'
            else:
                h = f'<div class="co co-{kind}"><div class="ct">{t}</div><div class="cb">{b}</div></div>'
            BLOCKS.append(h); out += ["", f"@@EMB{len(BLOCKS) - 1}@@", ""]
            continue
        out.append(ln if in_code else inline(ln, page, depth)); i += 1
    h = md.render("\n".join(out))
    h = re.sub(r"<p>@@EMB(\d+)@@</p>", lambda m: BLOCKS[int(m.group(1))], h)
    return re.sub(r"@@EMB(\d+)@@", lambda m: BLOCKS[int(m.group(1))], h)

def fix_html(h):
    seen = set()
    def head(m):
        txt = re.sub(r"<[^>]+>", "", m.group(2))
        i = slug(html.unescape(txt))
        if i in seen or not i:
            return m.group(0)
        seen.add(i)
        return f'<h{m.group(1)} id="{i}">{m.group(2)}</h{m.group(1)}>'
    h = re.sub(r"<h([1-6])>(.*?)</h\1>", head, h, flags=re.S)
    h = re.sub(r'href="https://claude\.ai/artifact/9BVxRxkryuGjJvkCVc3oc9"', 'href="#karta"', h)
    def forestry(m):
        url = html.unescape(m.group(1))
        im = re.search(r"/img/user/Images/([^\"]+)$", url)
        if im:
            s = img_src(unquote(im.group(1)))
            return f'href="{s}" target="_blank" rel="noopener"' if s else m.group(0)
        parts = [x for x in url.split("#")[0].split("/") if x]
        anchor = url.split("#")[1] if "#" in url else ""
        if parts and parts[-1] in ids:
            return f'href="#p-{parts[-1]}{"--" + anchor if anchor else ""}"'
        return m.group(0)
    h = re.sub(r'href="(https://legends-of-greyhawk\.forestry\.md[^"]*)"', forestry, h)
    return re.sub(r'<a href="(https?://[^"]+)"', r'<a href="\1" target="_blank" rel="noopener"', h)

def text_of(h):
    t = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", h, flags=re.S)
    t = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t))).strip()
    return re.sub(r"\s+([,.;:!?…»“)])", r"\1", re.sub(r"([„(«])\s+", r"\1", t))
def plain(mdtext):
    return text_of(md.render(inline(mdtext, dict(id="", t="", links=[]), 9)))

def table_rows(raw, heading=None):
    """Редовете на таблиците (под заглавие, ако е дадено) като списъци от клетки в markdown."""
    body = section_of(raw, heading) if heading else raw
    rows = []
    for ln in body.split("\n"):
        if ln.startswith("|") and not re.match(r"^\|\s*:?-", ln):
            cells = [c.strip() for c in re.split(r"(?<!\\)\|", ln.strip().strip("|"))]
            rows.append(cells)
    return rows

out = []
for title, pg in pages.items():
    BLOCKS.clear()
    raw = pg["raw"]
    if pg["folder"] == "Хроника":
        raw = re.sub(r"^##\s+Досега\s*\n(?:(?!##\s).*\n?)*", "", raw, flags=re.M)
        # всеки ред от разказа – отделен абзац, както се вижда в Obsidian
        prose_line = lambda s: s.strip() and not re.match(r"\s*([>|#!<]|[-*+] |\d+[.)] |```|---)", s)
        ls = raw.split("\n")
        raw = "\n".join(l + ("\n" if prose_line(l) and i + 1 < len(ls) and prose_line(ls[i + 1]) else "") for i, l in enumerate(ls))
    h = fix_html(render(raw, pg))
    pg["html"] = h
    rec = dict(id=pg["id"], t=title, f=pg["folder"], html=h, txt=text_of(h), mt=pg["mt"])
    if pg["folder"] == "Хроника":
        n = int(pg["fm"].get("сесия") or re.match(r"Сесия (\d+)", title).group(1))
        name = title.split(" – ", 1)[1] if " – " in title else title
        played = re.search(r"\*Изиграна на ([\d.]+)", pg["raw"])
        world = re.search(r"📅 \*В света: ([^*]+)\*", pg["raw"])
        im = re.search(r"!\[\[([^\]|]+\.webp)", pg["raw"])
        recap = section_of(pg["raw"], "Досега")
        recap = re.sub(r"^>\s?\[!.*$", "", recap, flags=re.M)
        recap = re.sub(r"^>\s?", "", recap, flags=re.M)
        rec["s"] = dict(n=n, name=name, played=played.group(1).rstrip(".") if played else "", world=world.group(1).strip() if world else "",
                        img=img_src(im.group(1)) if im else None, recap=plain(recap))
    rec["links"] = sorted(set(pg["links"]))
    out.append(rec)
bl = {}
for r in out:
    for l in r["links"]:
        bl.setdefault(l, set()).add(r["id"])
for r in out:
    r["bl"] = sorted(bl.get(r["id"], [])); del r["links"]
sessions = sorted([r for r in out if "s" in r], key=lambda r: r["s"]["n"])

# ---------- меню ----------
def hub(title):
    lst = []
    for m in re.finditer(r"\[\[([^\]|#]+)", pages[title]["raw"]):
        p = by_name.get(m.group(1).strip().lower())
        if p and p["id"] not in lst and p["t"] not in ("Legends of Greyhawk", title, "Всички сесии"):
            lst.append(p["id"])
    return [pages[title]["id"]] + lst
ON_BOARD = {slug("Слухове по кръчмите"): "sluhove", slug("Трофеи"): "trofei"}
realm_ids = [r["id"] for r in sorted(out, key=lambda r: r["t"]) if r["f"] == "Държави"]
world = [i for i in hub("Светът") if i not in realm_ids]
nav = [dict(t="Кампанията", ids=[i for i in hub("Кампанията") if i not in ON_BOARD]), dict(t="Светът", ids=world + realm_ids),
       dict(t="Правилата", ids=hub("Правилата"))]
placed = {i for s in nav for i in s["ids"]} | set(ON_BOARD)
rest = [r["id"] for r in out if r["id"] not in placed and r["f"] != "Хроника" and r["t"] not in ("Legends of Greyhawk", "Всички сесии")]
if rest:
    nav.append(dict(t="Още", ids=rest))

# ---------- лица от „Кой кой е“ ----------
STATUS = {"🟢": "жив", "💀": "мъртъв", "❓": "не се знае"}
npcs = []
kk = pages.get("Кой кой е")
if kk:
    cur = ""
    for ln in kk["raw"].split("\n"):
        h2 = re.match(r"^##\s+(.*)$", ln)
        if h2:
            cur = h2.group(1).strip(); continue
        if ln.startswith("|") and not re.match(r"^\|\s*:?-", ln) and not ln.startswith("| Име"):
            c = [x.strip() for x in ln.strip().strip("|").split("|")]
            if len(c) < 3:
                continue
            names = re.findall(r"\*\*([^*]+)\*\*", c[0]) or [c[0]]
            for nm in names:
                npcs.append(dict(n=nm, d=plain(c[1]), s=int(c[2]) if c[2].isdigit() else None, st=STATUS.get(c[3] if len(c) > 3 else "", ""), g=cur,
                                 img=None if nm in NO_PORTRAIT else (portrait(nm + ".webp") or portrait(nm.split()[0] + ".webp") or portrait(PARTY_PORTRAIT.get(nm, "")))))

# надписът за състоянието според рода на лицето
SHE = {"Неса Риар", "Куизлит Лайтлинк", "Фиджет", "Поли", "Мерроу", "Серана", "Патриша", "Мортиша", "Кристард Сплинтънвил", "Шарвин Хюкрел", "Зера", "Снейлтънг", "Алита", "Деридер Фаншен"}
THEY = {"Олаф и Сиван Ал-Азул"}
ST_WORD = {"жив": ("Жив", "Жива", "Живи"), "мъртъв": ("Мъртъв", "Мъртва", "Мъртви")}
def st_label(nm, st):
    w = ST_WORD.get(st)
    return w[1 if nm in SHE else 2 if nm in THEY else 0] if w else (st[:1].upper() + st[1:])
ART = load("art_credits.json")["автори"]
KEEP_FACES = {"Ренуик", "Дардю Прокудения", "Гарик Кейпшмолик", "Деридер Фаншен"}
REMOVED = {"Боби-Джон", "Конг", "Алита"}  # махнати от сайта по желание на DM-а
HIDE_FACES = {"Олаф и Сиван Ал-Азул", "Фиджет", "Боби-Джон", "Конг", "Рилард Старши", "Еликс Светеца", "Гуиш", "Мортиша", "Шарвин Хюкрел"}
# лица, които ги няма в „Кой кой е“, но трябва да са в „Лица“ (data/faces_extra.json)
for x in load("faces_extra.json").get("лица", []):
    if not any(n["n"] == x["n"] for n in npcs):
        npcs.append(dict(n=x["n"], d=x.get("d", ""), s=x.get("s"), st=x.get("st", ""), g=x.get("g", "Други"),
                         img=portrait(x["n"] + ".webp")))
stx = {r["s"]["n"]: r["txt"] for r in sessions}
for n in npcs:
    n["id"] = slug(n["n"])
    n["sl"] = st_label(n["n"], n["st"] or "")
    if n["n"] in ART and n["img"]:
        n["art"] = ART[n["n"]]
    k = n["n"].split()[0]
    n["ss"] = sorted(s for s, tx in stx.items() if re.search(r"(?<!\w)" + re.escape(k[:max(4, len(k) - 2)]), tx)) if len(k) >= 3 else []
    # лица с една поява не стоят в „Лица“ и „Връзки“ (освен спътниците и важните злодеи)
    n["minor"] = n["n"] in HIDE_FACES or (len(n["ss"]) <= 1 and n["g"] != "Спътници" and n["n"] not in KEEP_FACES)

# ---------- задачи, трофеи, цитати, слухове, днешна дата ----------
quests = []
zs = pages.get("Задачи и следи")
if zs:
    main = section_of(zs["raw"], "🎯 Главни нишки")
    for m in re.finditer(r"^>\s*\[!(\w+)\][+-]?\s*(.*)\n((?:>.*\n?)*)", main, re.M):
        items = []
        for li in re.findall(r"^>\s*-\s+(.*)$", m.group(3), re.M):
            ses = re.findall(r"\[\[Сесия (\d+)[^\]]*\]\]", li)
            items.append(dict(t=plain(re.sub(r"\[\[Сесия \d+[^\]]*\]\]", "", li)).rstrip(" ·"), s=[int(x) for x in ses]))
        quests.append(dict(k=m.group(1), t=plain(m.group(2)), items=items))
    leads = []
    for c in table_rows(zs["raw"], "🔍 Следи и дългове"):
        if c and c[0] != "Нишка" and len(c) >= 2:
            ses = re.findall(r"Сесия (\d+)", c[-1])
            leads.append(dict(t=plain(c[0]), fr=plain(c[1]) if len(c) > 2 else "", s=[int(x) for x in ses]))
    quests.append(dict(k="leads", t="Следи и дългове", items=leads))
done = []  # „Изпълнени“ и „Загуби“ – сгънати в таблото
if zs:
    for h2, nm in (("✅ Изпълнени", "Изпълнени"), ("❌ Загуби", "Загуби")):
        its = [dict(t=plain(re.sub(r"\[\[Сесия \d+[^\]]*\]\]", "", li)).rstrip(" ·"), s=sorted({int(x) for x in re.findall(r"\[\[Сесия (\d+)", li)})) for li in re.findall(r"^-\s+(.*)$", section_of(zs["raw"], h2), re.M)]
        if its: done.append(dict(t=nm, items=its))
trophies = []  # трофеите са махнати от сайта, докато не се направят наново (само големи неща)
if False and "Трофеи" in pages:
    for c in table_rows(pages["Трофеи"]["raw"]):
        if c and c[0].isdigit():
            em = re.match(r"^(\W+?)\s", c[1])
            trophies.append(dict(s=int(c[0]), i=em.group(1).strip() if em else "⚔️", t=plain(c[1][em.end():] if em else c[1]), w=plain(c[2]) if len(c) > 2 else ""))
quotes = []
if False and "Златни цитати" in pages:  # махнати от сайта
    for c in table_rows(pages["Златни цитати"]["raw"]):
        if len(c) >= 3 and c[0] != "Кой":
            quotes.append(dict(who=plain(c[0]), q=plain(c[1]), s=int(c[2]) if c[2].isdigit() else None))
rumors = []
if "Слухове по кръчмите" in pages:
    month = ""
    for ln in pages["Слухове по кръчмите"]["raw"].split("\n"):
        h2 = re.match(r"^##\s+(.*)$", ln)
        if h2:
            month = h2.group(1).strip(); continue
        m = re.match(r"^-\s+\*\*([^*]+)\*\*\s*[–-]\s*(.*)$", ln)
        if m:
            where = re.search(r"\*\(чува се:\s*([^)]*)\)\*\s*$", m.group(2))
            txt = re.sub(r"\s*\*\(чува се:[^)]*\)\*\s*$", "", m.group(2))
            rumors.append(dict(d=m.group(1).strip(), m=month, t=plain(txt), w=where.group(1).strip() if where else ""))
today = ""
if "Календарът на героите" in pages:
    m = re.search(r"Днес е \*\*([^*]+)\*\*", pages["Календарът на героите"]["raw"])
    if m:
        today = re.sub(r"^(\d+)\s+\w+\s+\(([^)]+)\)", r"\1 \2", m.group(1))

# ---------- летопис: събитията на кампанията по датите в света ----------
letopis, MONTHS = [], []
if "Календарът на героите" in pages:
    cur = None
    for ln in pages["Календарът на героите"]["raw"].splitlines():
        h = re.match(r"^##\s+([^·]+?)\s*·\s*([^·📍]+?)\s*(?:·\s*(празнична седмица))?\s*(📍)?\s*$", ln)
        if h:
            cur = dict(en=h.group(1).strip(), m=h.group(2).strip(), fest=bool(h.group(3)), ev=[])
            MONTHS.append(cur["m"]); letopis.append(cur); continue
        e = re.match(r"^-\s+\*\*(\d+)\*\*\s*[–-]\s*(.*)$", ln)
        if e and cur is not None:
            for seg in e.group(2).split(" · "):
                seg = seg.strip()
                if not re.search(r"[А-Яа-я]", seg):
                    continue  # празниците на света са на английски; на кирилица са събитията на героите
                k = seg[0] if not seg[0].isalnum() else "📌"
                cur["ev"].append(dict(d=int(e.group(1)), k=k, t=plain(seg.lstrip(k).strip())))
def wdate(s):
    """„4 – 10 Рийпинг 576 CY“ → (начало, край) като номер на месеца * 100 + ден"""
    s = s.replace("CY", "").strip()
    parts = [x.strip() for x in re.split(r"\s*[–-]\s*", s)]
    out = []
    for i, x in enumerate(parts):
        m = re.match(r"^(\d+)(?:\s+(\S+))?", x)
        if not m:
            return None
        mon = m.group(2) or (re.search(r"(\D+?)\s*\d*$", parts[-1].split(" ", 1)[1]).group(1).strip() if len(parts[-1].split(" ", 1)) > 1 else "")
        mon = re.sub(r"\s*\d+$", "", mon).strip()
        if mon not in MONTHS:
            return None
        out.append(MONTHS.index(mon) * 100 + int(m.group(1)))
    return (out[0], out[-1])
spans = []
for r in sessions:
    w = wdate(r["s"].get("world") or "")
    if w:
        spans.append((w, r["s"]["n"]))
DATES = load("dates.json")["събития"]
for mo in letopis:
    for ev in mo["ev"]:
        o = MONTHS.index(mo["m"]) * 100 + ev["d"]
        ev["s"] = next((n for (a, b), n in spans if a <= o <= b), None)
        c = DATES.get(ev["t"])
        if c:
            ev["s"], ev["x"] = c["с"], c["т"]
letopis = [mo for mo in letopis if mo["ev"]]

# ---------- Залата на героите ----------
party = load("party.json")["герои"]
stext = {r["s"]["n"]: r["txt"] for r in sessions}
if os.path.exists(f"{ROOT}/content/figures/lager.webp"):
    import hashlib  # името носи отпечатък, за да не остава стара картина в кеша на телефона
    lager = "portraits/lager-" + hashlib.md5(open(f"{ROOT}/content/figures/lager.webp", "rb").read()).hexdigest()[:8] + ".webp"
    shutil.copy(f"{ROOT}/content/figures/lager.webp", f"{OUT}/{lager}")
    for h in party:
        if h.get("лагер"):
            h["лагер"]["картина"] = lager
for h in party:
    h["img"] = portrait(h.get("портрет"))
    key = h["име"].split()[0][:5]
    h["сесии"] = [n for n, t in stext.items() if key in t]
    h["цитати"] = [q for q in quotes if h["име"].split()[0] in q["who"]]
    h["трофеи"] = [t for t in trophies if key in t["t"]]
    npc = next((x for x in npcs if x["n"] == h["име"]), None)
    h["описание"] = npc["d"] if npc else h.get("описание", "")
    if npc and npc["st"] and h["статус"] == "бивш" and not h.get("жив"):
        h["жив"] = npc["st"]
    moments = []
    for r in reversed(sessions):
        for sent in re.split(r"(?<=[.!?…])\s+", r["s"]["recap"]):
            if key in sent and len(moments) < 4:
                moments.append(dict(s=r["s"]["n"], t=sent))
    h["мигове"] = moments
    h["id"] = slug(h["име"])

# ---------- маркери и места на сесиите ----------
mk = load("markers.json")
mk.sort(key=lambda x: x["m"] == "hommlet")  # картата на Хомлет е скрита в сайта; щифтовете ѝ са последни, за да не местят номерата
anchors = {r["id"]: set(re.findall(r'<h[1-6] id="([^"]+)"', r["html"])) for r in out}
for x in mk:
    u = x.pop("u", None)
    if not u:
        continue
    path, _, a = u.partition("#")
    pid = [s for s in path.split("/") if s][-1]
    if pid in ids:
        a = re.sub(r"^strong-(.*)-strong$", r"\1", a)
        x["p"] = pid
        if a and a in anchors.get(pid, ()):
            x["a"] = a
# държавите със собствена бележка водят към нея, не към общия пътеводител
for x in mk:
    own = pages.get(x["n"])
    if own and own["folder"] == "Държави":
        x["p"] = own["id"]; x.pop("a", None)
# част от Фланаес → цвят на щифта; кварталите → имена върху картата на града
regs = load("regions.json")
RG = {n: k for k, v in regs["региони"].items() for n in v["места"]}
for x in mk:
    if x["m"] == "world" and x["n"] in RG:
        x["r"] = RG[x["n"]]
quarters = []
g = next((r["html"] for r in out if r["id"] == slug("Пътеводител на Региона Грейхоук")), "")
for x in regs["квартали"]:
    m = re.search(r"<strong>%s(?:\.</strong>|</strong>\.)\s*(.*?)</(?:p|li)>" % re.escape(x["n"]), g, re.S)
    if not m and not x.get("s"):
        print("квартал без описание:", x["n"])
    quarters.append(dict(x, m="city", t="Quarter", s=html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", m.group(1)))).strip() if m else x.get("s", "")))
places = load("places.json")["сесии"]
route = []
for r in sessions:
    for st in places.get(str(r["s"]["n"]), []):
        m = next((x for x in mk if x["m"] == st["карта"] and x["n"] == st["място"]), None)
        if m:
            route.append(dict(s=r["s"]["n"], m=m["m"], x=m["x"], y=m["y"], n=m["n"]))

# тайните от описанията на местата не влизат в сайта
for x in mk:
    cut = load("places.json").get("само_за_DM", {}).get(x["n"])
    if cut and cut in x.get("s", ""):
        x["s"] = x["s"].split(cut)[0].strip()

# ---------- хронология: бележката „Хронология на света“ + общоизвестните събития от data/timeline.json ----------
TLN = load("timeline.json")
def weight(s):
    return next((int(k) for k, v in TLN["важност"].items() if any(x in s for x in v)), 2)
def year(s):
    n = int(re.search(r"\d+", s).group())
    return -n if s.startswith("−") else n
history, march = [], []
if "Хронология на света" in pages:
    part = ""
    for ln in pages["Хронология на света"]["raw"].splitlines():
        if ln.startswith("## "):
            part = ln[3:].strip()
        c = [x.strip() for x in re.split(r"(?<!\\)\|", ln)[1:-1]] if ln.startswith("|") else []
        if len(c) < 2 or c[0] in ("Кога", "Дата") or set(c[0]) <= set("-: "):
            continue
        txt = plain(c[1].replace("\\|", "|"))
        if part == "Преди героите":
            y = re.search(r"([−-]?)(\d+)(?:–\d+)? CY", c[0])
            history.append(dict(y=-int(y.group(2)) if y.group(1) else int(y.group(2)), k=c[0], t="", d=txt, w=weight(txt)))
        elif len(c) > 2 and c[2].isdigit():
            march.append(dict(k=c[0], d=txt, s=int(c[2])))
for e in TLN["събития"]:
    history.append(dict(y=year(e["y"]), k=e["y"] + " CY", t=e["t"], d=e["d"], w=e["w"]))
history.sort(key=lambda e: e["y"])

# ---------- банери и гербове на местата (data/banners.json, рисува ги tools/banners/make.py) ----------
BN = load("banners.json")
for d in ("banners", "crests", "legends"):
    shutil.copytree(f"{ROOT}/content/{d}", f"{OUT}/{d}", dirs_exist_ok=True)
nth = {}
for x in mk + quarters:
    k = f"{x['m']}|{x['n']}"; nth[k] = i = nth.get(k, 0) + 1
    f = BN["места"].get(k if i == 1 else f"{k}#{i}") or BN["места"].get(k)
    if f and os.path.exists(f"{ROOT}/content/banners/{f}"):
        x["b"] = f
    else:
        print("място без банер:", k)
    if x["m"] in ("world", "environs") and x["n"] in BN["гербове"]:
        x["c"] = BN["гербове"][x["n"]]

# ---------- досиета на лицата (data/faces.json) ----------
FC = load("faces.json")["лица"]
REL = {"спътник": "Спътници", "съюзник": "Съюзници", "познат": "Познати", "съмнителен": "Съмнителни", "враг": "Врагове"}
for nm, f in FC.items():  # лица от хрониката, които ги няма в „Кой кой е“
    if not any(n["n"] == nm for n in npcs):
        w = ST_WORD.get(f["състояние"]); g = {"ж": 1, "мн": 2}.get(f.get("род"), 0)
        npcs.append(dict(n=nm, d=f["опис"], s=None, st=f["състояние"], g="", img=portrait(nm + ".webp"), id=slug(nm), ss=[], minor=True,
                         sl=w[g] if w else "Не се знае"))
def told(h):
    """Изреченията от рекапа без заглавията и без карето „Накратко“."""
    h = re.split(r"📌", h)[0]
    h = re.sub(r"<h[1-6].*?</h[1-6]>|<p>\s*(?:<strong>)?[^\w\s<„(–-][^<]*<strong>.*?</p>", " ", h, flags=re.S)
    t = html.unescape(re.sub(r"<[^>]+>", "", re.sub(r"</(?:p|li)>", " ", h)))
    return [x.strip() for x in re.split(r"(?<=[.!?…])\s+", re.sub(r"\s+", " ", t)) if len(x) > 30]
TOLD = {r["s"]["n"]: told(r["html"]) for r in sessions}
npcs = [n for n in npcs if n["n"] not in REMOVED]
for n in npcs:  # авторите и за новите лица
    if n["n"] in ART and n["img"]:
        n["art"] = ART[n["n"]]
for n in npcs:
    f = FC.get(n["n"], {})
    if f.get("състояние"):
        n["st"] = f["състояние"]; w = ST_WORD.get(n["st"]); n["sl"] = w[{"ж": 1, "мн": 2}.get(f.get("род"), 1 if n["n"] in SHE else 0)] if w else "Не се знае"
    if n["n"] in FC or not n["minor"]:
        k = n["n"].split()[0]
        rx = re.compile(f.get("търси") or r"(?<!\w)" + re.escape(k[:max(4, len(k) - 2)]))
        meet = {s: next((x for x in tt if rx.search(x)), None) for s, tt in TOLD.items() if f.get("търси") or s in n["ss"]}
        meet.update({int(s): t for s, t in f.get("срещи", {}).items()})
        if "срещи" in f:
            meet = {s: t for s, t in meet.items() if str(s) in f["срещи"]}
        n["mt"] = [dict(s=s, t=t) for s, t in sorted(meet.items()) if t]
        n["ss"] = sorted({m["s"] for m in n["mt"]} | (set() if "срещи" in f else set(n["ss"])))
    if not f:
        print("лице без досие:", n["n"])
    n["g"] = REL[f.get("отношение", "познат")]
    sx = {"ж": 1, "мн": 2}.get(f.get("род"), 1 if n["n"] in SHE else 2 if n["n"] in THEY else 0)
    n["rl"] = {"спътник": ("Спътник", "Спътница", "Спътници"), "съюзник": ("Съюзник", "Съюзничка", "Съюзници"), "познат": ("Познат", "Позната", "Познати"),
               "съмнителен": ("Съмнителен", "Съмнителна", "Съмнителни"), "враг": ("Враг", "Враг", "Врагове")}[f.get("отношение", "познат")][sx]
    if f:
        n["d"] = f.get("опис", n["d"])
        n["f"] = {k: f[k] for k in ("прозвище", "раса", "занимание", "фракция", "къде", "отношение", "бележка", "знаем", "герои", "чут") if f.get(k)}
        n["rel"] = [next(x["id"] for x in npcs if x["n"] == r) for r in f.get("свързани", [])]
        if f.get("място"):
            mm, _, nm = f["място"].partition("|")
            n["mk"] = next(i for i, x in enumerate(mk) if x["m"] == mm and x["n"] == nm)
        if f.get("задача"):
            n["q"] = next(i for i, q in enumerate(quests) if f["задача"] in q["t"])
for k in set(FC) - {n["n"] for n in npcs}:
    print("досие без лице:", k)

# ---------- посетени места (data/visited.json): непосетените остават само с име ----------
VIS = {k: set(v) for k, v in load("visited.json")["места"].items()}
for r in route:
    VIS.setdefault(f"{r['m']}|{r['n']}", set()).add(r["s"])
for k in set(VIS) - {f"{x['m']}|{x['n']}" for x in mk + quarters}:
    print("посетено място без щифт:", k)
for x in mk + quarters:
    v = VIS.get(f"{x['m']}|{x['n']}")
    if v:
        x["v"] = sorted(v)
    else:
        if x.get("p"):
            x["w"] = x["p"]
            if x.get("a"):
                x["wa"] = x["a"]
        for k in ("s", "f", "p", "a"):
            x.pop(k, None)

# ---------- непосетеното излиза и от уикито; връзките към него водят към щифта на картата ----------
VJ = load("visited.json"); LOCK = {}  # страница или страница--раздел -> адрес на картата ("" = само текст)
keys = {f"{x['m']}|{x['n']}": i for i, x in reversed(list(enumerate(mk)))}
pin = lambda i: f"karta-{mk[i]['m']}-{i}"
page = {r["id"]: r for r in out}
HX = re.compile(r'(?=<h[1-6][^>]*\bid=)')
HEAD = re.compile(r'<h([1-6])[^>]*\bid="([^"]+)"[^>]*>(.*?)</h\1>', re.S)
for r in out:
    if "s" in r:
        continue
    here = [(x.get("p") or x.get("w"), x.get("a") or x.get("wa"), bool(x.get("v")), i) for i, x in enumerate(mk)]
    here = [h for h in here if h[0] == r["id"]]
    seen_a = {a for _, a, v, _ in here if v}
    drop = {a: pin(i) for _, a, v, i in here if a and not v and a not in seen_a}
    whole = [i for _, a, v, i in here if not a and not v]
    if whole and None not in seen_a:
        LOCK[r["id"]] = pin(whole[0]); continue
    keep, cut_lv, gone = [], 0, 0
    for seg in HX.split(r["html"]):
        m = HEAD.match(seg)
        if m:
            lv, a, t = int(m[1]), m[2], text_of(m[3]).strip()
            if cut_lv and lv <= cut_lv:
                cut_lv = 0
            if not cut_lv and t not in VJ["остават_в_уикито"]:
                to = drop.get(a)
                if to is None and t in VJ["раздели_за_уикито"]:
                    k = VJ["раздели_за_уикито"][t]
                    if k not in VIS:
                        to = pin(keys[k]) if k else ""
                if to is not None:
                    cut_lv = lv; LOCK[r["id"] + "--" + a] = to
            elif cut_lv:
                LOCK[r["id"] + "--" + a] = ""
        if cut_lv:
            gone += len(seg)
        else:
            keep.append(seg)
    if gone > .7 * len(r["html"]):
        LOCK[r["id"]] = "karta-world"; continue
    h = "".join(keep)
    for q in quarters:
        if not q.get("v") and r["t"].startswith("Пътеводител на Региона"):
            h = re.sub(r"<li>\s*<p><strong>%s(?:\.</strong>|</strong>\.)(?:(?!</li>).)*</li>\s*" % re.escape(q["n"]), "", h, flags=re.S)
    r["html"] = h
# страници, които вече ги има като раздел на сайта: старите линкове водят натам ("" = махнато)
MOVED = {slug(k): v for k, v in {"Богове на Грейхоук": "bogove", "Кой кой е": "lica", "Задачи и следи": "zadachi", "Слухове по кръчмите": "sluhove", "Всички сесии": "hronika", "Кампанията": "nachalo",
         "Хронология на света": "hronologiya", "Календарът на героите": "letopis", "Правилата": "p-osnovna-informacziya", "Трофеи": "", "Златни цитати": ""}.items()}
# преименувани сесии: старите адреси водят към новите
MOVED.update({slug(a): "p-" + slug(b) for a, b in {
    'Сесия 8 – „Розовите Фъстъци на Джафар“ и Проклятието на Уендигото': 'Сесия 8 – Розовите фъстъци на Джафар',
    "Сесия 9 – Плановете на Рен'о Звездата и тайните дълбоко в мината на Блекстоун": 'Сесия 9 – Миньорски проблеми',
    'Сесия 10 – Проблемите в Парните извори и знакът на Азазел': 'Сесия 10 – Студено, студено сърце',
    'Сесия 12 – Самотният гарван и Безслънчевата цитадела': 'Сесия 12 – Безслънчевата цитадела',
    'Сесия 13 – Тайните на цитаделата и новият боен другар': 'Сесия 13 – Пази Мийпо',
}.items()})
LOCK.update({k: v or "nachalo" for k, v in MOVED.items()})
out = [r for r in out if r["id"] not in LOCK]
def relink(m):
    k = m[1] if m[1] in LOCK else m[1].split("--")[0]
    if k not in LOCK:
        return m[0]
    if k in MOVED:
        return f'<a href="#{MOVED[k]}">{m[2]}</a>' if MOVED[k] else m[2]
    return f'<a class="lk" href="#{LOCK[k]}" title="Още не сте били там">{m[2]}</a>' if LOCK[k] else m[2]
for r in out:
    r["html"] = re.sub(r"\[🔍[^\]]*\]\(https://legends-of-greyhawk\.forestry\.md/[^)\s]*\)", '<p><a href="#karta">Отвори голямата карта</a></p>', r["html"])  # картинките от стария сайт
    r["html"] = re.sub(r"<li>\s*(?:<p>)?\s*<a class=\"wl\" href=\"#p-(%s)\">[^<]*</a>\s*(?:</p>)?\s*</li>\s*" % "|".join(map(re.escape, sorted((k for k in LOCK if k.startswith(r["id"] + "--")), key=len, reverse=True)) or ["-"]), "", r["html"])
    r["html"] = re.sub(r'<a class="wl" href="#p-([a-z0-9-]+)">(.*?)</a>', relink, r["html"], flags=re.S)
    if r["t"] == "Светът":  # без скритите държави
        r["html"] = re.sub(r'<li>(?:(?!</li>).)*class="lk"(?:(?!</li>).)*</li>\s*', "", r["html"], flags=re.S)
        r["html"] = re.sub(r'<a class="lk"[^>]*>[^<]*</a>(?:\s*·\s*)?', "", r["html"]).replace(" · </p>", "</p>")
    r["txt"] = text_of(r["html"]); r["bl"] = [b for b in r["bl"] if b not in LOCK]
for s in nav:
    s["ids"] = [i for i in s["ids"] if i not in LOCK]
nav = [s for s in nav if s["ids"]]
for x in mk:
    k = x.get("w")
    if k and (k in LOCK or (x.get("wa") and f"{k}--{x['wa']}" in LOCK)):
        x.pop("w"); x.pop("wa", None)

# ---------- фракции, заплахи, богове, народи ----------
IC = load("icons.json")["икони"]
def ic(k):
    k = k.lstrip("@")
    if k not in IC:
        print("липсва икона (пусни tools/icons.py):", k)
    return "i" + str(list(IC).index(k)) if k in IC else ""
def face_ids(names, where):
    r = []
    for nm in names:
        x = next((n for n in npcs if n["n"] == nm), None)
        r.append(x["id"]) if x else print("няма такова лице:", nm, "–", where)
    return list(dict.fromkeys(r))
def pin_of(key, where):
    if not key:
        return {}
    i = keys.get(key)
    if i is None or not mk[i].get("v"):
        print("мястото липсва или не е посетено:", key, "–", where); return {}
    return dict(mk=i)
def tale(h):
    return [dict(s=s, t=t) for s, t in h]
factions = []
for f in load("factions.json")["фракции"]:
    own = [n["n"] for n in npcs if f["име"] in (n.get("f") or {}).get("фракция", "")]
    factions.append(dict(id=slug(f["име"]), n=f["име"], ic=ic(f["икона"]), c=f["цвят"], r=f["отношение"], nick=f.get("прозвище", ""), d=f["опис"], know=f.get("знаем", []),
                         h=tale(f["история"]), who=face_ids(own + f.get("членове", []), f["име"]), pc=f.get("герои", False), **pin_of(f.get("място"), f["име"])))
fid = {f["n"]: f["id"] for f in factions}
for n in npcs:
    fx = [f["id"] for f in factions if n["id"] in f["who"]]
    if fx:
        n["fx"] = fx
threats = []
for t in load("threats.json")["заплахи"]:
    fc = next((n for n in npcs if n["n"] == t.get("лице")), None)
    threats.append(dict(id=slug(t["име"]), n=t["име"], g=t["вид"], ic=ic(t["икона"]), c=t["цвят"], ss=t["сесии"], o=t["изход"], end=t["край"], d=t["опис"], know=t.get("знаем", []),
                        img=portrait(t["име"] + ".webp") or (fc["img"] if fc else None), face=fc["id"] if fc else None, art=ART.get(t["име"]) or (fc or {}).get("art"), fx=fid.get(t.get("фракция")), **pin_of(t.get("място"), t["име"])))
GD = load("gods.json"); gods = []; gp = pages.get("Богове на Грейхоук")
def god(name, epithet, group, key, realm="", folk="", sym="", d="", icon=None, x=None):
    x = x if x is not None else GD["богове"].get(key)
    if x is None:
        print("бог без допълнение в gods.json:", name); x = {}
    gods.append(dict(id=slug(name), n=name, e=epithet, g=group, ic=ic(icon or "б-" + key), c=x.get("цвят", "brown"), sf=x.get("сфера", ""), realm=realm, folk=folk, sym=x.get("символ", sym), d=d,
                     h=tale(x.get("хроника", [])), who=face_ids(x.get("лица", []), name), fx=[fid[f] for f in x.get("фракции", [])], **pin_of(x.get("място"), name)))
gods_how = []
if gp:
    cur = ""
    for l in gp["raw"].split("\n"):
        if l.startswith("#"):
            cur = l.lstrip("# ").strip()
        elif l.startswith("|") and not l.startswith("| Име") and not l.startswith("| -"):
            c = [plain(q).strip().rstrip("*+") for q in l.strip().strip("|").split("|")]
            key = next((k for k in GD["богове"] if c[0].startswith(k)), c[0])
            god(key, c[0][len(key):].lstrip(", ").strip(), cur, key, *c[1:4])
        elif l.startswith("- **"):
            m = re.match(r"- \*\*(.+?)\*\*\s*[–-]\s*(.+)", l)
            t = re.split(r"\s*Символ:\s*", m[2]); sym = re.match(r"([^.]*)\.?\s*(.*)", t[1]) if len(t) > 1 else None
            god(m[1], "", "Градски богове", m[1], sym=sym[1][:1].upper() + sym[1][1:] if sym else "", d=plain((t[0][:1].upper() + t[0][1:] + " " + (sym[2] if sym else "")).strip()))
        elif cur.startswith("Как се") and l.startswith("- "):
            gods_how.append(plain(l[2:]).strip())
for x in GD["сили"]:
    god(x["име"], x["епитет"], "Други сили, с които се сблъскахте", x["име"], icon=x["икона"], x=x)
peoples = [dict(n=x["име"], ic=ic(x["икона"]), c=x["цвят"], t=x["текст"]) for x in load("peoples.json")["народи"]]
with open(OUT + "/icons.svg", "w", encoding="utf-8") as fo:
    fo.write('<svg xmlns="http://www.w3.org/2000/svg">' + "".join(f'<symbol id="i{i}" viewBox="0 0 512 512">{v}</symbol>' for i, v in enumerate(IC.values())) + "</svg>")

# ---------- живите имена в рекапите ----------
LK = load("links.json")
SOLO = {"сър", "лорд", "барон", "стария", "майка", "червеният", "двойникът", "ледения", "скръбния", "лъжливият", "пиратската", "калиграф"}
def forms(w):
    return re.escape(w[:-1] if w[-1] in "аеиоуя" else w) + "[а-я]{0,3}"
def name_rx(nm):
    if nm in LK["лица"]:
        return LK["лица"][nm]
    w = nm.split()
    if w[0].lower() in SOLO:
        return r"\s+".join(map(re.escape, w))
    return forms(w[0]) + "".join(r"(?:\s+" + forms(x) for x in w[1:]) + ")?" * (len(w) - 1)
rx_of = lambda p: re.compile(r"(?<![\w-])(?:%s)(?![\w-])" % p)
rec_no = lambda s, k: next((x for x in s if x == k), None)
TG = []  # (сесии, шаблон, адрес)
for n in npcs:
    if not n["minor"] or n["n"] in FC:
        TG.append((set(n["ss"]), rx_of(name_rx(n["n"])), "lice-" + n["id"], n["n"]))
for t in threats:
    if not t["face"] or t["n"] == "Култистите край Нулб":
        if t["n"] in LK["заплахи"]: TG.append((set(t["ss"]), rx_of(LK["заплахи"][t["n"]]), "zaplaha-" + t["id"], t["n"]))
        else: print("заплаха без шаблон в links.json:", t["n"])
for f in factions:
    if f["n"] in LK["фракции"]: TG.append(({x["s"] for x in f["h"]}, rx_of(LK["фракции"][f["n"]]), "frakciya-" + f["id"], f["n"]))
for g in gods:
    if g["h"] and g["n"] in LK["богове"]: TG.append(({x["s"] for x in g["h"]}, rx_of(LK["богове"][g["n"]]), "bog-" + g["id"], g["n"]))
for k, p in LK["места"].items():
    i = keys.get(k)
    if i is None: print("място без щифт в links.json:", k)
    elif mk[i].get("v"): TG.append((set(mk[i]["v"]), rx_of(p), pin(i), k))
linked = 0; LINKS_LEFT = {}
for r in out:
    if "s" not in r:
        continue
    s = r["s"]["n"]; todo = [t for t in TG if s in t[0]]; skip = 0; res = []
    for seg in re.split(r"(<h[1-6].*?</h[1-6]>|<a\s.*?</a>|<p>(?:(?!</p>).)*</p>)", r["html"], flags=re.S):
        plain_t = text_of(seg).strip()
        if re.match(r"<(?:h[1-6]|a\s)", seg) or not plain_t or (seg.startswith("<p>") and len(plain_t) < 160 and not re.match(r"[\w„(–-]", plain_t)):
            res.append(seg); continue
        parts = re.split(r"(<a\s.*?</a>|<[^>]+>)", seg, flags=re.S)
        for j in range(0, len(parts), 2):
            tx = parts[j].replace("&#x27;", "'"); hits = []
            for t in todo:
                m = t[1].search(tx)
                if m: hits.append((m.start(), -m.end(), t))
            hits.sort(key=lambda h: h[:2]); o, buf = 0, []
            for a, e, t in hits:
                if a < o: continue
                buf += [tx[o:a], f'<a class="nl" href="#{t[2]}">{tx[a:-e]}</a>']; o = -e; todo.remove(t); linked += 1
            if buf: parts[j] = "".join(buf) + tx[o:]
        res.append("".join(parts))
    r["html"] = "".join(res); LINKS_LEFT[s] = [t[3] for t in todo]
print(linked, "живи имена в рекапите")
if "-v" in sys.argv:
    for s in sorted(LINKS_LEFT): print("  без връзка в сесия", s, LINKS_LEFT[s])

for r in out:  # отворените въпроси от „Накратко“ – за „Какво пропуснах“
    if "s" in r:
        m = re.search(r"Отворени въпроси:\s*(.+?)\s*$", text_of(r["html"]), re.S)
        r["s"]["ask"] = [x.strip() for x in re.split(r"(?<=[.!?…])\s+(?=[А-Я„])", m[1]) if len(x.strip()) > 4] if m else []
# ---------- кампанията в числа ----------
ST = load("stats.json")
hid = {h["име"]: "geroi-" + h["id"] for h in party} if isinstance(party, list) else {}
def who_link(nm, w):
    x = next((n for n in npcs if n["n"] == nm), None)
    a = hid.get(nm) or (("lice-" + x["id"]) if x else "")
    if not a: print("няма такова лице в stats.json:", nm, w)
    return dict(n=nm, h=a, img=next((h.get("img") for h in party if h["име"] == nm), None) or (x["img"] if x else None))
blows = {}
for b in ST["удари"]:
    blows.setdefault(b["кой"], []).append(dict(t=b["кого"], s=b["s"]))
stats = dict(blows=sorted([dict(who_link(k, "удари"), l=v) for k, v in blows.items()], key=lambda x: -len(x["l"])),
             lost=[dict(who_link(x["кой"], "загинали"), s=x["s"]) for x in ST["загинали"]],
             rec=[dict(t=x["т"], d=x["д"], s=x["s"]) for x in ST["рекорди"]],
             said=sorted([dict(who_link(k, "герои"), c=sum(len(re.findall(v, " ".join(t))) for t in TOLD.values())) for k, v in ST["герои"].items()], key=lambda x: -x["c"]))

for r in out:  # домашните правила са първата страница от правилата
    if r["id"] == slug("Основна информация"): r["t"] = "House Rules"
for s in nav:
    s["ids"].sort(key=lambda i: i != slug("Основна информация"))

data = dict(ui={k: ic(k) for k in ["castle", "crossed-swords", "shield-reflect", "dragon-head", "sun", "scroll-unfurled", "conversation", "trophy", "spider-web", "bookshelf", "calendar", "hourglass", "abacus", "smartphone", "hood", "peanut", "two-coins", "camping-tent", "anvil"]}, stats=stats, factions=factions, threats=threats, notes=load("notes.json")["адрес"], gods=gods, godsHow=gods_how, peoples=peoples, lock=LOCK, home=slug("Legends of Greyhawk"), board=ON_BOARD, whos=slug("Кой кой е"), nav=nav, pages=out, npcs=npcs, quests=quests, quotes=quotes,
            done=done, rumors=rumors, today=today, party=party, route=route, letopis=letopis, history=history, march=march, quarters=quarters, regions={k: v["цвят"] for k, v in regs["региони"].items()}, music={k: v for k, v in load("music.json").items() if not k.startswith("_") and v and k in ("рекап", "места")},
            built=int(time.time() * 1000))
# Сайтът е без емоджита (DESIGN.md). Махат се тук, накрая, защото горе някои служат като белези в бележките.
# 🔗 в „Цени на магически предмети“ остава: там е знакът за настройка.
EMO = re.compile("(?!\U0001F517)[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\u231A\u231B\u23E9-\u23FF][\uFE0F\U0001F3FB-\U0001F3FF]*(?:\u200D[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF]\uFE0F?)*( ?)")
EMO_MAP, EMO_KEEP = {"✅": "✓", "✔": "✓", "❌": "✕", "⬜": "○"}, set("★☆✓✕✎✝♪♫")
def no_emoji(x):
    if isinstance(x, str):
        def one(m):
            e = m[0].rstrip(" ").replace("\uFE0F", "")
            return EMO_MAP[e] + m[1] if e in EMO_MAP else m[0] if e in EMO_KEEP else ""
        return re.sub(r"(<h[1-6][^>]*>|<summary>)[✓✕] ", r"\1", EMO.sub(one, x))
    if isinstance(x, dict): return {k: no_emoji(v) for k, v in x.items()}
    return [no_emoji(v) for v in x] if isinstance(x, (list, tuple)) else x
data = {k: v if k == "ui" else no_emoji(v) for k, v in data.items()}
json.dump(data, open(OUT + "/data.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
# постоянен код на мястото за бележките на играчите: еднакво име на две карти е едно и също място, а на една карта – различни
seen_mk = {}
for x in mk:
    k = (x["m"], x["n"]); seen_mk[k] = seen_mk.get(k, 0) + 1
    x["id"] = "mqsto-" + slug(x["n"])[:66] + (f"-{seen_mk[k]}" if seen_mk[k] > 1 else "")
json.dump(mk, open(OUT + "/markers.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

# ---------- малки копия на снимките за картите и списъците ----------
# Ключът е съдържанието на снимката. Копията се правят, когато има Pillow (на компютъра на ДМ-а или при Claude), и се пазят в репото,
# защото GitHub само ги копира. Снимка без копие се показва в пълен размер.
try:
    from PIL import Image
except ImportError:
    Image = None
MINI, minis, keys = f"{ROOT}/content/mini", [], set()
os.makedirs(MINI, exist_ok=True)
for f in sorted(glob.glob(OUT + "/img/*.webp") + glob.glob(OUT + "/portraits/*.webp")):
    if os.path.basename(f).startswith("lager"): continue
    key = hashlib.md5(open(f, "rb").read()).hexdigest()[:16]; m = f"{MINI}/{key}.webp"
    if not os.path.exists(m) and Image:
        im = Image.open(f); im.thumbnail((640, 640) if im.width > im.height else (440, 700), Image.LANCZOS); im.save(m, "webp", quality=80, method=6)
    if os.path.exists(m):
        rel = os.path.relpath(f, OUT); os.makedirs(os.path.dirname(f"{OUT}/m/{rel}"), exist_ok=True); shutil.copy(m, f"{OUT}/m/{rel}"); minis.append(rel); keys.add(key)
if Image:
    for m in glob.glob(MINI + "/*.webp"):
        if os.path.basename(m)[:-5] not in keys: os.remove(m)
dj = json.load(open(OUT + "/data.json", encoding="utf-8")); dj["minis"] = minis
json.dump(dj, open(OUT + "/data.json", "w", encoding="utf-8"), ensure_ascii=False)

# ---------- кодът на сайта, плочките, музиката ----------
for f in glob.glob(f"{ROOT}/site/*"):
    shutil.copy(f, OUT)
shutil.copytree(f"{ROOT}/assets/tiles", OUT + "/t", ignore=lambda d, names: ["hommlet"] if os.path.samefile(d, f"{ROOT}/assets/tiles") else [])
if os.path.isdir(f"{ROOT}/content/music"):
    shutil.copytree(f"{ROOT}/content/music", OUT + "/music")
open(OUT + "/.nojekyll", "w").close()
# версия в адресите, за да не показва браузърът стария сайт от кеша
v = str(data["built"])
ix = open(OUT + "/index.html", encoding="utf-8").read()
for f in ("app.css", "map.js", "extras.js", "notes.js", "codex.js", "more.js", "app.js"):
    ix = ix.replace(f'"{f}"', f'"{f}?v={v}"')
ix = re.sub(r"\{\{ico:([\w-]+)\}\}", lambda m: f'<svg viewBox="0 0 512 512" aria-hidden="true">{IC[m[1]]}</svg>', ix)
sw = open(OUT + "/sw.js", encoding="utf-8").read().replace("__BUILD__", v)
open(OUT + "/sw.js", "w", encoding="utf-8").write(sw)
ix = ix.replace("<script src=", f'<script>window.BUILD="{v}"</script>\n<script src=', 1)
open(OUT + "/index.html", "w", encoding="utf-8").write(ix)

dead = set()
for r in out:
    dead |= set(re.findall(r'<span class="dead"[^>]*>([^<]+)', r["html"]))
print(f"{len(out)} страници, {len(sessions)} сесии, {len(npcs)} лица, {len(quests)} групи задачи, {len(trophies)} трофея, {len(rumors)} слуха, {len(route)} спирки по пътя, днес: {today}")
if dead:
    print("Връзки към непубликувани страници:", ", ".join(sorted(dead)))
