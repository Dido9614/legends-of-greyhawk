// Досие върху текста, долно меню за телефон, „Какво пропуснах“, „В числа“ и инсталиране като приложение.
window.makeMore = E => {
  const { $, view, esc, sesLink, sessByN, faceCard, setTab, Codex } = E;
  const ico = k => `<svg class="ico" viewBox="0 0 512 512" aria-hidden="true"><use href="icons.svg?v=${window.BUILD || ""}#${E.D.ui[k]}"/></svg>`;
  const peek = $("peek"), more = $("moredlg"), KIND = { lice: "lice", frakciya: "frakcii", zaplaha: "zaplahi", bog: "bogove" };

  // ---------- досието се отваря върху страницата; „назад“ го затваря ----------
  const parse = h => { const m = /^#(lice|frakciya|zaplaha|bog)-(.+)$/.exec(h || ""); return m && [KIND[m[1]], m[2]] };
  function openPeek(k, id) {
    let html = "";
    if (k === "lice") { const n = E.D.npcs.find(x => x.id === id); if (n) html = E.dossier(n) } else html = Codex.html(k, id);
    if (!html) return false;
    E.hidePop(); peek.innerHTML = html; E.Notes.fill();
    if (!peek.open) { history.pushState({ peek: 1 }, ""); peek.showModal() }
    peek.scrollTop = 0; return true;
  }
  const shut = () => { if (history.state && history.state.peek) history.back(); else peek.close() };
  peek.addEventListener("cancel", e => { e.preventDefault(); shut() });
  peek.addEventListener("click", e => { if (e.target === peek || e.target.closest("[data-close]")) shut() });
  addEventListener("popstate", () => { if (peek.open && !(history.state && history.state.peek)) peek.close() });

  // ---------- мястото на страницата се помни при „назад“ ----------
  const pos = {}; let clicked = false, here = location.hash;
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href^='#']"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    const h = a.getAttribute("href"), t = parse(h);
    if (t && !a.closest(".find,.results,.face,.cxrow,.cxgod") && !a.matches(".face,.cxrow,.cxgod")) {
      const inPlace = !peek.open && (t[0] === "lice" ? $("faces") : $("cxl") && Codex.on === t[0]);
      if (!inPlace && openPeek(...t)) { e.preventDefault(); return }
    }
    pos[location.hash] = scrollY; clicked = true; setTimeout(() => clicked = false, 400);
    if (more.open) more.close();
    if (peek.open) { e.preventDefault(); peek.close(); location.replace(h) }
  }, true);
  document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key.startsWith("Arrow")) && !e.altKey) { clicked = true; setTimeout(() => clicked = false, 400) } }, true);
  function moved() {
    if (peek.open) peek.close();
    const back = !clicked, h = location.hash; clicked = false; here = h;
    if (back && pos[h]) { const y = pos[h]; requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, y))) }
  }

  // ---------- дългите страници: разделите са сгънати ----------
  const LV = el => /^H[1-6]$/.test(el.tagName) ? +el.tagName[1] : 0;
  function foldPage(pr, p) {
    if (p.s || p.html.length < 6000) return false;
    const heads = [...pr.children].filter(LV), n = l => heads.filter(h => LV(h) === l).length;
    const L = n(2) > 3 ? 2 : [1, 2, 3].find(l => n(l) > 3); if (!L) return false;
    let done = 0;
    for (const h of heads) {
      if (LV(h) > L) continue;
      const body = []; let x = h.nextSibling; while (x && !(x.nodeType === 1 && LV(x) && LV(x) <= L)) { body.push(x); x = x.nextSibling }
      if (!body.some(b => b.textContent.trim() || b.querySelector?.("img") || b.tagName === "IMG")) { h.classList.add("fgroup"); continue }
      const d = document.createElement("details"), s = document.createElement("summary"), c = document.createElement("div");
      d.className = "fold pf l" + LV(h); h.before(d); s.append(h); c.append(...body); d.append(s, c); done++;
    }
    for (const d of pr.querySelectorAll("details.co")) if (/Съдържание/.test(d.querySelector("summary")?.textContent)) d.remove();
    const b = document.createElement("p"); b.className = "noprint pfall"; b.innerHTML = `<button class="btn">Отвори всички раздели</button>`;
    pr.querySelector("details.pf").before(b);
    b.firstChild.onclick = () => { const all = [...pr.querySelectorAll("details.pf")], on = all.some(d => !d.open); all.forEach(d => d.open = on); b.firstChild.textContent = on ? "Затвори всички раздели" : "Отвори всички раздели" };
    return done > 0;
  }
  // от търсачката се отваря разделът, в който е намереното
  function jump(pr, q) {
    const w = q.toLowerCase().trim().split(/\s+/).filter(x => x.length > 1); if (!w.length) return false;
    const all = [...pr.querySelectorAll("details.pf")], T = d => d.textContent.toLowerCase();
    const d = all.find(d => w.every(x => d.querySelector("summary").textContent.toLowerCase().includes(x))) || all.find(d => w.every(x => T(d).includes(x)));
    if (!d) return false; d.open = true; d.scrollIntoView(); return true;
  }

  // ---------- цените на магическите предмети: търсачка вместо пет дълги таблици ----------
  function prices(pr, anchor) {
    const R = [], rar = [];
    for (const h of pr.querySelectorAll("h2")) {
      let t = h.nextElementSibling; while (t && !t.querySelector("tbody") && t.tagName !== "H2") t = t.nextElementSibling;
      if (!t || t.tagName === "H2") continue;
      const nm = h.textContent.replace("На картата", "").replace(/\s*\(.*$/, "").trim(); rar.push([nm, h.id]);
      for (const tr of t.querySelectorAll("tbody tr")) { const c = [...tr.cells].map(x => x.textContent.trim()); R.push({ n: c[0], p: c[1], v: +c[1].replace(/[^\d]/g, "") || 0, k: c[2], a: !!c[3], r: nm }) }
    }
    if (R.length < 50) return false;
    const S = { q: "", r: (rar.find(x => x[1] === anchor) || [""])[0], s: "p", n: 25 };
    pr.innerHTML = `<p>Всички предмети се продават в магазините. Цените са в жълтици.</p><div class="ffilter prf"><input id="pq" type="search" placeholder="Търси предмет, например ring…" autocomplete="off" aria-label="Търси магически предмет"><div class="fgroups" id="pr" aria-label="Рядкост">${[["", "Всички"], ...rar.map(x => [x[0], x[0]])].map(([k, t]) => `<button data-r="${esc(k)}">${esc(t)}</button>`).join("")}</div><div class="fgroups" id="ps" aria-label="Подредба"><button data-s="p">По цена</button><button data-s="n">По име</button></div></div><p class="meta" id="pc" aria-live="polite"></p><ul class="plist" id="pl"></ul><p><button class="btn" id="pm">Покажи още</button></p>`;
    pr.classList.add("nodrop");
    const draw = () => {
      const q = S.q.trim().toLowerCase(), l = R.filter(x => (!S.r || x.r === S.r) && (!q || (x.n + " " + x.k).toLowerCase().includes(q))).sort((a, b) => S.s === "p" ? a.v - b.v || a.n.localeCompare(b.n) : a.n.localeCompare(b.n));
      $("pc").textContent = l.length ? `${l.length} ${l.length === 1 ? "предмет" : "предмета"}` : "Няма такъв предмет в списъка.";
      $("pl").innerHTML = l.slice(0, S.n).map(x => `<li><span><b>${esc(x.n)}</b><small>${esc([x.k, S.r ? "" : x.r, x.a ? "изисква настройка" : ""].filter(Boolean).join(" · "))}</small></span><strong>${esc(x.p)} зм</strong></li>`).join("");
      $("pm").hidden = l.length <= S.n;
      for (const b of $("pr").children) b.setAttribute("aria-pressed", b.dataset.r === S.r); for (const b of $("ps").children) b.setAttribute("aria-pressed", b.dataset.s === S.s);
    };
    $("pq").oninput = e => { S.q = e.target.value; S.n = 25; draw() }; $("pm").onclick = () => { S.n += 50; draw() };
    $("pr").onclick = e => { const b = e.target.closest("button"); if (b) { S.r = b.dataset.r; S.n = 25; draw() } }; $("ps").onclick = e => { const b = e.target.closest("button"); if (b) { S.s = b.dataset.s; draw() } };
    draw(); return true;
  }

  // ---------- „Светът“: входна страница с картини ----------
  const GUIDE = "p-ptevoditel-na-regiona-grejhouk", CENTRAL = "p-ptevoditel-na-czentralniya-flanaes";
  const LEGENDS = [["Морденкайнен", "mordenkajnen", GUIDE + "--mordenkajnen-naj-velikiyat-magosnik-na-svremieto"], ["Бигби", "bigbi", GUIDE + "--bigbi-chirakt-na-naj-dobriya"], ["Загиг", "zagig", GUIDE + "--upravlenieto-na-ludiya-arhimag"], ["Дружината на седемте", "druzhinata-na-sedemte", GUIDE + "--druzhinata-na-sedemte"], ["Векна", "vekna-kultt", GUIDE + "--vekna-shepneshhiyat-bog"], ["Кас", "kas-tront-na-predatelya", GUIDE + "--kas-predatelya"], ["Мелф", "melf", CENTRAL + "--melf-princzt-na-plamka"], ["Таша", "tasha", CENTRAL + "--tasha-kraliczata-na-veshhiczite"], ["Физбан", "fizban", CENTRAL + "--fizban-velikolepniya-neochakvaniyat-geroj-ot-bitkata-pri-emridskite-livadi"], ["Дризт", "drizzt", CENTRAL + "--drizt-do-urden-spasitelyat-na-severa"], ["Джарлаксъл", "dzharlaksl", CENTRAL + "--dzharlaksl-baenre-maestroto"]];
  function world() {
    const MK = E.MK, ban = n => { const m = MK.find(x => x.n === n && x.b); return m ? "banners/" + m.b : "" };
    setTab("wiki"); document.title = "Светът – Легенди от Грейхоук";
    const tile = (h, img, t, d) => `<a class="wtile" href="#${h}">${img ? `<img src="${esc(mini(img))}" alt="" loading="lazy" decoding="async">` : ""}<span><b>${t}</b><small>${d}</small></span></a>`;
    const seen = new Set(), been = MK.map((m, i) => [m, i]).filter(([m]) => m.v && m.b && m.t !== "Region" && m.n !== "Свободният град на Грейхоук" && !seen.has(m.n) && seen.add(m.n)).sort((a, b) => Math.max(...b[0].v) - Math.max(...a[0].v));
    const grp = [["Извън града", "environs world"], ["В града", "city"]].map(([t, k], i) => { const l = been.filter(([m]) => k.includes(m.m)); return l.length ? E.fold(t, l.length, `<div class="wplaces">${l.map(([m, j]) => tile(`karta-${m.m}-${j}`, "banners/" + m.b, esc(m.n), "Сесия " + m.v.join(", "))).join("")}</div>`, !i) : "" }).join("");
    view.innerHTML = `<section class="band"><div class="wrap world"><div class="pagehead"><h1>Светът</h1><p>Годината е 576 CY. Историята ви се разказва в Свободния град Грейхоук и земите около него.</p></div>
     <article class="wmain"><a href="#${GUIDE}"><img src="${esc(ban("Свободният град на Грейхоук"))}" width="1200" height="380" alt=""></a><div><h2><a href="#${GUIDE}">Свободният град и околностите</a></h2><p>Пътеводителят на региона: градът, местата около него и заплахите, които ги дебнат.</p><nav class="fgroups" aria-label="Бързи връзки">${[["svobodniyat-grad-grejhouk", "Градът"], ["klyuchovi-mesta-v-grada", "Ключови места"], ["okolnosti-na-svobodniya-grad-grejhouk", "Околностите"], ["konfliktite-v-grejhouk", "Конфликтите"]].map(([a, t]) => `<a href="#${GUIDE}--${a}">${t}</a>`).join("")}</nav></div></article>
     <div class="wgrid">${tile("karta", "img/karta-na-flanaes.webp", "Картата", "Къде сте и къде сте били")}${tile("p-gildii-i-syuzi-na-grejhouk", ban("Позлатените Врани"), "Гилдии и съюзи", "Кой какво държи в града")}${tile("p-kalendar-i-prazniczi", "img/kalendar-na-grejhouk.webp", "Календар и празници", "Месеците и какво се празнува")}${tile("bogove", ban("Храма на Сияйното Слънце"), "Богове", "На кого се молят хората")}${tile("narodi", ban("Хардби"), "Народите", "По две думи за всеки")}${tile("hronologiya", ban("Мистмарш"), "История на света", "Какво е станало преди вас")}${tile(CENTRAL, ban("Абор-Алз"), "Централният Фланаес", "Старите империи и загадките им")}</div>
     <h2 class="hsec">Легендарни имена</h2><hr class="rule"><div class="wleg">${LEGENDS.map(([t, i, h]) => `<a href="#${h}"><img src="legends/${i}.webp" alt="" loading="lazy" decoding="async"><b>${t}</b></a>`).join("")}</div>
     <h2 class="hsec">Места, в които сте били</h2>${grp}
     <nav class="wrules" aria-label="За игра"><a class="btn" href="#p-osnovna-informacziya">Правила</a><a class="btn" href="#p-sistema-za-downtime">Downtime</a><a class="btn" href="#p-arkanichnata-kovachnicza">Ковачница</a><a class="btn" href="#p-czeni-na-magicheski-predmeti">Цени на предмети</a></nav></div></section>`;
    scrollTo(0, 0);
  }

  // ---------- „Още“ ----------
  let ask = null;
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e });
  const installed = () => matchMedia("(display-mode:standalone)").matches || navigator.standalone;
  const LINKS = [["propusnah", "hourglass", "Какво пропуснах"], ["geroite", "crossed-swords", "Героите"], ["zadachi", "scroll-unfurled", "Табло"], ["vrazki", "spider-web", "Връзки"], ["p-svett", "bookshelf", "Светът"], ["p-osnovna-informacziya", "abacus", "Правила"], ["p-sistema-za-downtime", "camping-tent", "Downtime"], ["p-arkanichnata-kovachnicza", "anvil", "Ковачница"], ["p-czeni-na-magicheski-predmeti", "two-coins", "Цени на предмети"]];
  $("moreb").onclick = () => {
    if (!E.D) return;
    more.innerHTML = `<div class="moreg">${LINKS.map(([h, i, t]) => `<a href="#${h}">${ico(i)}<span>${t}</span></a>`).join("")}</div>${installed() ? "" : `<button class="btn red" id="inst">Сложи сайта на началния екран</button><p class="meta" id="insth" hidden></p>`}<button class="btn" data-close>Затвори</button>`;
    more.showModal();
    if ($("inst")) $("inst").onclick = async () => {
      if (ask) { ask.prompt(); await ask.userChoice; ask = null; more.close(); return }
      const p = $("insth"); p.hidden = false;
      p.textContent = /iPhone|iPad/.test(navigator.userAgent) ? "В Safari натисни бутона за споделяне и избери „Към началния екран“." : "Отвори менюто на браузъра (трите точки) и избери „Добавяне към началния екран“ или „Инсталиране“.";
    };
  };
  more.addEventListener("click", e => { if (e.target === more || e.target.closest("[data-close]")) more.close() });

  // ---------- какво пропуснах ----------
  function missed(from) {
    const D = E.D, last = D.sessions[0].s.n; from = Math.min(last, Math.max(1, from || last));
    setTab("chron"); document.title = "Какво пропуснах – Легенди от Грейхоук";
    const inn = s => s >= from && s <= last, ses = D.sessions.filter(s => inn(s.s.n)).reverse(), one = from === last;
    const faces = D.npcs.filter(n => n.ss.length && inn(n.ss[0]) && !D.party.some(h => h.име === n.n && h.статус === "в групата"));
    const thr = D.threats.filter(t => inn(t.ss[0])), fac = D.factions.filter(f => f.h.some(x => inn(x.s))), seen = new Set();
    const pl = E.MK.map((m, i) => [m, i]).filter(([m]) => m.v && inn(m.v[0]) && !seen.has(m.n) && seen.add(m.n));
    const qs = ses.flatMap(s => s.s.ask.map(t => [s.s.n, t])), lost = D.stats.lost.filter(x => inn(x.s));
    const sec = (t, n, h) => n ? `<h2 class="hsec">${t} <small>${n}</small></h2><hr class="rule">${h}` : "";
    const opt = [1, 2, 3, 5].filter(k => k <= last);
    view.innerHTML = `<section class="band"><div class="wrap"><div class="pagehead"><h1>Какво пропуснах?</h1><p>${one ? `Всичко ново от последната игра, сесия ${last}.` : `Всичко ново от сесия ${from} до сесия ${last}.`}</p></div>
     <div class="fgroups miss-n" aria-label="Колко сесии">${opt.map(k => `<a href="#propusnah-${last - k + 1}"${last - k + 1 === from ? ' aria-current="true"' : ""}>${k === 1 ? "Последната" : "Последните " + k}</a>`).join("")}</div>
     ${ses.map(s => `<article class="miss-s"><a class="pic" href="#p-${s.id}">${s.s.img ? `<img src="${esc(mini(s.s.img))}" alt="" loading="lazy" decoding="async">` : ""}</a><div><p class="meta"><b>Сесия ${s.s.n}</b> · ${esc(s.s.played)}</p><h2><a href="#p-${s.id}">${esc(s.s.name)}</a></h2><p>${esc(s.s.recap)}</p><p><button class="btn red" data-recap="${s.s.n}">▶ Пусни рекапа</button> <a class="btn" href="#p-${s.id}">Цялата история</a></p></div></article>`).join("")}
     ${sec("Тези, които изгубихме по пътя", lost.length, `<div class="fchips">${lost.map(x => `<a class="fchip" href="#${x.h}">${x.img ? `<img src="${esc(mini(x.img))}" alt="" loading="lazy" decoding="async">` : ""}${esc(x.n)}</a>`).join("")}</div>`)}
     ${sec("Какво остана отворено", qs.length, `<ul class="fknow miss-q">${qs.map(([n, t]) => `<li>${esc(t)}${one ? "" : ` <span class="meta">(С${n})</span>`}</li>`).join("")}</ul><p><a href="#zadachi">Всички задачи и следи →</a></p>`)}
     ${sec("Нови лица", faces.length, `<div class="faces">${faces.sort((a, b) => !a.img - !b.img).map(faceCard).join("")}</div>`)}
     ${sec("Нови заплахи", thr.length, `<div class="fchips">${thr.map(t => `<a class="fchip" href="#zaplaha-${t.id}">${t.img ? `<img src="${esc(mini(t.img))}" alt="" loading="lazy" decoding="async">` : ""}${esc(t.n)}</a>`).join("")}</div>`)}
     ${sec("Раздвижени фракции", fac.length, `<ul class="fknow miss-q">${fac.map(f => `<li><a href="#frakciya-${f.id}"><b>${esc(f.n)}:</b></a> ${esc(f.h.filter(x => inn(x.s)).map(x => x.t).join(" "))}</li>`).join("")}</ul>`)}
     ${sec("Нови места", pl.length, `<div class="chips">${pl.map(([m, i]) => `<a class="wl-chip" href="#karta-${m.m}-${i}">${esc(m.n)}</a>`).join("")}</div>`)}
    </div></section>`;
    scrollTo(0, 0);
  }

  // ---------- кампанията в числа ----------
  function stats() {
    const D = E.D, S = D.stats, places = new Set(E.MK.filter(m => m.v).map(m => m.n)).size, met = D.npcs.filter(n => n.f && !n.f.чут).length;
    setTab("board"); document.title = "Кампанията в числа – Легенди от Грейхоук";
    const num = [[D.sessions.length, "изиграни сесии", "hronika"], [met, "срещнати лица", "lica"], [places, "посетени места", "karta"], [D.threats.length, `вида заплахи, ${D.threats.filter(t => t.o === "победени").length} победени`, "zaplahi"]];
    const img = x => x.img ? `<img src="${esc(mini(x.img))}" alt="" loading="lazy" decoding="async">` : "";
    view.innerHTML = `<section class="band"><div class="wrap"><div class="pagehead"><h1>Кампанията в числа</h1><p>Приблизително, по записаното в хрониката от първата сесия досега.</p></div><nav class="subtabs cxtabs" aria-label="Табло">${E.board().map(([k, t]) => `<a href="#${k}"${k === "chisla" ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
     <div class="nums">${num.map(([n, t, h]) => `<a href="#${h}"><b>${n}</b><span>${t}</span></a>`).join("")}</div>
     <h2 class="hsec">Кой нанася последния удар <small>приблизително</small></h2><hr class="rule"><ol class="blows">${S.blows.map(b => `<li><a class="bw" href="#${b.h}">${img(b)}</a><div><h3>${esc(b.n)} <small>${b.l.length}</small></h3><p>${b.l.map(x => `${esc(x.t)} <span class="meta">(${sesLink(x.s, "С" + x.s)})</span>`).join(" · ")}</p></div></li>`).join("")}</ol>
     <h2 class="hsec">Най-споменавани в хрониката <small>приблизително</small></h2><hr class="rule"><ol class="said">${S.said.map(x => `<li><a class="bw" href="#${x.h}">${img(x)}</a><b>${esc(x.n)}</b><span>${x.c} пъти</span></li>`).join("")}</ol>
     <h2 class="hsec">За спомен</h2><hr class="rule"><div class="recs">${S.rec.map(r => `<section><h3>${esc(r.t)}</h3><p>${esc(r.d)}</p><p class="meta">${sesLink(r.s, "Сесия " + r.s)}</p></section>`).join("")}</div>
     <h2 class="hsec">Тези, които изгубихме по пътя <small>${S.lost.length}</small></h2><hr class="rule"><div class="fchips">${S.lost.map(x => `<a class="fchip" href="#${x.h}">${img(x)}${esc(x.n)} · С${x.s}</a>`).join("")}</div>
     </div></section>`;
    scrollTo(0, 0);
  }

  // ---------- приложение: работи и при слаб интернет ----------
  if ("serviceWorker" in navigator && isSecureContext) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  return { init() { document.body.classList.add("ready") }, moved, missed, stats, world, foldPage, jump, prices };
};
