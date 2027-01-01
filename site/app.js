// Легенди от Грейхоук – сайтът за играчите. Всичко идва от data.json (сглобява го tools/build.py).
document.documentElement.classList.add("js");
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const view = $("view");
let D = null, P = {}, MK = [], TL = null, spy = null, atlas = null;
const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z"/></svg>';
const MAPS = { world: { label: "Фланаес", maxK: .9 }, environs: { label: "Регионът", maxK: 1.5 }, city: { label: "Градът", maxK: 1.5 } };

// ---------- зареждане ----------
async function getJSON(u) {
  const r = await fetch(u); if (!r.ok) throw new Error(u + ": " + r.status);
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; const b = $("boot"); if (b) b.textContent = `Разгръщам хрониките на Грейхоук… ${(n / 1048576).toFixed(1)} MB` }
  const b = new Uint8Array(n); let o = 0; for (const p of parts) { b.set(p, o); o += p.length }
  return JSON.parse(new TextDecoder().decode(b));
}
const V = "?v=" + (window.BUILD || Date.now());
Promise.all([getJSON("data.json" + V), fetch("markers.json" + V).then(r => r.json()), fetch("t/tiles.json" + V).then(r => r.json())]).then(([d, m, t]) => {
  D = d; for (const p of d.pages) P[p.id] = p; MK = m.filter(x => MAPS[x.m]); TL = t;
  D.route = d.route.filter(r => MAPS[r.m]);
  D.sessions = d.pages.filter(p => p.s).sort((a, b) => b.s.n - a.s.n);
  D.order = d.nav.flatMap(s => s.ids);
  const last = D.sessions[0]; D.newSince = last ? last.mt - 12 * 3600e3 : Infinity;
  if (P[d.whos]) P[d.whos].t = "Познати лица";
  D.npcByName = new Map(); for (const n of d.npcs) D.npcByName.set(n.n.toLowerCase(), n);
  More.init();
  if (d.today) $("today").innerHTML = `Днес в света: <b>${esc(d.today)}</b>`;
  Notes.invite(); route();
}).catch(e => { view.innerHTML = `<p class="loading">Не успях да заредя сайта: ${esc(e.message)}</p>` });
document.addEventListener("keydown", e => {
  if (e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") || document.querySelector("dialog[open]")) return;
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  const a = document.querySelector(".crumb .snav a" + (e.key === "ArrowLeft" ? ":first-child" : ":last-child"));
  if (a && a.textContent.includes(e.key === "ArrowLeft" ? "←" : "→")) location.hash = a.getAttribute("href");
});
window.addEventListener("hashchange", () => { Notes.invite(); More.moved(); const h = location.hash; if ((h.startsWith("#lice-") || h === "#lica") && $("faces")) return showFaces(h.slice(6)); const cx = Codex.match(h.slice(1)); if (cx && Codex.on === cx[0] && $("cxl")) return Codex.open(cx[1]); route() });
const setHH = () => document.documentElement.style.setProperty("--hh", document.querySelector(".top").offsetHeight + "px");
setHH(); addEventListener("resize", setHH); document.fonts?.ready.then(setHH); new ResizeObserver(setHH).observe(document.querySelector(".top"));
const isNew = p => p && p.mt && p.mt >= D.newSince && (!p.s || p.s.n === D.sessions[0].s.n);
const NEW = '<span class="newb">Ново</span>';

function setTab(v) { document.body.dataset.v = v || ""; for (const a of [...$("tabs").children, ...$("dock").querySelectorAll("a")]) a.dataset.v === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current") }
function leave() { hidePop(); spy?.disconnect(); spy = null; atlas?.destroy(); atlas = null; $("prog").style.width = 0 }
function route() {
  if (!D) return; leave();
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith("p-")) { const [id, a] = h.slice(2).split("--"); if (id === D.home) return showHome(); const lk = !P[id] || D.lock[id] ? D.lock[id] : a ? D.lock[id + "--" + a] : 0; if (lk) return location.replace("#" + lk); if (P[id]) return showPage(id, a) }
  if (h.startsWith("karta")) return showMap(h.slice(6));
  if (h.startsWith("geroi-")) return showHero(h.slice(6));
  if (h.startsWith("lice-")) return showFaces(h.slice(5));
  const cx = Codex.match(h); if (cx) return Codex.show(...cx);
  if (h === "propusnah" || h.startsWith("propusnah-")) return More.missed(+h.slice(10) || 0);
  if (h === "chisla") return More.stats();
  const V = { hronika: showChron, letopis: showLetopis, hronologiya: showHistory, geroite: showHeroes, zadachi: () => showBoard("zadachi"), sluhove: () => showBoard("sluhove"), lica: showFaces, vrazki: showWeb, kniga: showBook, tarsene: () => showResults(lastQ) };
  if (V[h]) return V[h]();
  showHome();
}
const sessByN = n => D.sessions.find(s => s.s.n === n);
const sesLink = (n, txt) => sessByN(n) ? `<a href="#p-${sessByN(n).id}" title="Сесия ${n}: ${esc(sessByN(n).s.name)}">${txt ?? n}</a>` : (txt ?? n);

// ---------- начало ----------
function showHome() {
  setTab("home"); document.title = "Легенди от Грейхоук";
  const tmp = document.createElement("div"); tmp.innerHTML = P[D.home].html;
  // „Етикет: текст“ от бележката за следващата сесия; първият ред е датата на играта
  const notes = [...tmp.querySelectorAll(".co-tip .cb li:not(li li)")].filter(li => !/^\s*Downtime/i.test(li.textContent)).map(li => {
    const b = li.querySelector("strong"); if (!b) return { k: "", v: li.innerHTML };
    const k = b.textContent.replace(/:\s*$/, ""); b.remove(); const v = li.innerHTML.replace(/^[\s:]+/, ""); return { k, v: k.startsWith("Следваща") ? v : v.charAt(0).toUpperCase() + v.slice(1) };
  });
  const gi = notes.findIndex(n => /^Следваща игра/.test(n.k)), game = gi < 0 ? null : notes.splice(gi, 1)[0];
  const last = D.sessions[0], s = last.s;
  // уводът е първите две изречения от „Досега“ на последната сесия
  const intro = (s.recap || "").split(/(?<=[.!?…])\s+(?=[А-ЯA-Z„"])/).slice(0, 2).join(" ");
  const party = D.party.filter(h => h.статус === "в групата");
  view.innerHTML = `
  <nav class="camp" aria-label="Героите"><div class="pic"><div><img src="${esc(party.find(h => h.лагер)?.лагер.картина || "")}" alt="Четиримата герои край огъня" width="1248" height="832"></div></div><div class="names">${party.filter(h => h.лагер).map(h => {
    const [x, y, w, H] = h.лагер.място, [lx, ly] = h.лагер.надпис;
    return `<a href="#geroi-${h.id}" style="left:${x}%;top:${y}%;width:${w}%;height:${H}%"><span style="left:${(lx - x) / w * 100}%;top:${(ly - y) / H * 100}%">${ribbon(h.име, h.id)}</span></a>`;
  }).join("")}</div></nav>
  <div class="front"><article><h1><a href="#p-${last.id}">${esc(s.name)}</a></h1><p class="when">Сесия ${s.n}, ${esc(s.world || s.played)}</p>
    ${intro ? `<p class="intro">${esc(intro)} <a href="#p-${last.id}">Прочети нататък</a></p>` : ""}
    <div class="acts"><button class="btn red" data-recap="${s.n}">▶ Пусни рекапа</button><a class="btn" href="#propusnah">Какво пропуснах?</a></div></article>
   <aside>${[game, ...notes.sort((a, b) => /размисъл/i.test(b.k) - /размисъл/i.test(a.k))].filter(Boolean).map(n => `<section><h2>${esc(n.k || "Бележка")}</h2><div>${n.v.charAt(0).toUpperCase() + n.v.slice(1)}</div></section>`).join("")}</aside></div>
  <footer class="fan"><p>Неофициален фен сайт на домашна кампания. Безплатен е и не е свързан с Wizards of the Coast.</p><p lang="en">Легенди от Грейхоук is unofficial Fan Content permitted under the <a href="https://company.wizards.com/en/legal/fancontentpolicy" target="_blank" rel="noopener">Fan Content Policy</a>. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.</p></footer>`;
  scrollTo(0, 0);
}
// лентичка с името: леко вълнообразна, краищата са подгънати отзад
function ribbon(name, id) {
  const w = 34 + name.length * 11.5, W = w + 44, L = 22, R = L + w, m = L + w / 2;
  const wave = (y, d = 1) => d > 0 ? `${L} ${y}C${L + w * .3} ${y - 9} ${R - w * .3} ${y + 9} ${R} ${y}` : `${R} ${y}C${R - w * .3} ${y + 9} ${L + w * .3} ${y - 9} ${L} ${y}`;
  return `<svg class="rib" viewBox="0 0 ${W} 50" style="--w:${W}" role="img" aria-label="${esc(name)}"><path class="t" d="M${L + 14} 17L2 14L10 27L0 41L${L + 14} 43Z"/><path class="t" d="M${R - 14} 17L${W - 2} 14L${W - 10} 27L${W} 41L${R - 14} 43Z"/><path class="f" d="M${L} 36L${L + 14} 43V34Z"/><path class="f" d="M${R} 36L${R - 14} 43V34Z"/><path class="b" d="M${wave(9)}V36C${wave(36, -1).replace(/^[^C]*C/, "")}Z"/><path id="rb-${id}" d="M${wave(29.5)}" fill="none"/><text><textPath href="#rb-${id}" startOffset="50%">${esc(name)}</textPath></text></svg>`;
}
function heroCard(h) {
  return `<a class="hero-c${h.статус === "бивш" ? " past" : ""}" href="#geroi-${h.id}"><div class="pic">${h.img ? `<img src="${esc(mini(h.img))}" alt="${esc(h.име)}" loading="lazy" decoding="async">` : ""}</div>${h.ниво ? `<span class="lvl" title="Ниво ${h.ниво}"><b>${h.ниво}</b></span>` : ""}<div class="bd"><h3>${esc(h.име)}</h3><div class="cls">${esc([h.раса, h.клас].filter(Boolean).join(" · ") || (h.статус === "спътник" ? "спътник" : h.жив ? h.жив : "стар другар"))}</div></div></a>`;
}

// ---------- хроника на картата ----------
const TIME = on => `<nav class="subtabs cxtabs" aria-label="Хроника">${[["hronika", "По сесии"], ["letopis", "По дати"], ["hronologiya", "История на света"]].map(([k, t]) => `<a href="#${k}"${k === on ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
function showChron() {
  setTab("chron"); document.title = "Хроника – Легенди от Грейхоук";
  view.innerHTML = `<div class="chron2" id="chr"><div class="list"><div class="pagehead"><h1>Хроника</h1></div>${TIME("hronika")}<p class="noprint cmapb"><button class="btn" id="cmb" aria-expanded="false">Покажи пътя на картата</button></p>
   <ol class="tl" id="tl">${D.sessions.map(s => `<li data-n="${s.s.n}"><a href="#p-${s.id}"><div class="pic">${s.s.img ? `<img src="${esc(mini(s.s.img))}" alt="" loading="lazy" decoding="async">` : ""}</div><div class="bd"><div class="meta"><b>Сесия ${s.s.n}</b> · ${esc(s.s.played)}</div><h3>${esc(s.s.name)}</h3><p>${esc(s.s.recap)}</p></div></a></li>`).join("")}</ol><p class="foot"><a href="#kniga">Цялата хроника като книга за печат →</a></p></div>
   <div class="mapcol"><div id="cmap" style="height:100%"><div class="where" id="where"></div></div></div></div>`;
  const small = matchMedia("(max-width:980px)").matches, build = () => { atlas = createAtlas($("cmap"), { tiles: TL, maps: MAPS }) };
  if (!small) build();
  const R = D.route;
  let curN = 0, later = 0;
  const go = n => {
    if (n === curN) return; curN = n;
    for (const li of $("tl").children) li.classList.toggle("on", +li.dataset.n === n);
    // картата тръгва, щом скролването спре, за да не го бави
    clearTimeout(later); const wait = () => { if (!$("tl") || curN !== n) return; if (performance.now() - scrolled < 160) later = setTimeout(wait, 100); else move(n) }; later = setTimeout(wait, 120);
  };
  const move = n => {
    const stops = R.filter(r => r.s === n); if (!stops.length) return;
    if (!atlas) return;
    const now = stops[stops.length - 1];
    atlas.setMap(now.m);
    const upto = R.filter(r => r.s <= n && r.m === now.m);
    atlas.setRoute(upto, now);
    atlas.flyTo(now.x, now.y, now.m === "world" ? .16 : .24);
    const s = sessByN(n); $("where").innerHTML = `<small>Сесия ${n} · ${esc(s?.s.world || s?.s.played || "")}</small><b>${esc(stops.map(x => x.n.replace("Свободният град на ", "")).join(" → "))}</b>`;
  };
  spy = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) go(+e.target.dataset.n) }, { rootMargin: small ? "-55% 0px -40% 0px" : "-26% 0px -70% 0px" });
  for (const li of $("tl").children) spy.observe(li);
  $("cmb").onclick = () => {
    const on = $("chr").classList.toggle("showmap"); $("cmb").setAttribute("aria-expanded", on); $("cmb").textContent = on ? "Скрий картата" : "Покажи пътя на картата";
    if (on && !atlas) { build(); const n = curN || D.sessions[0].s.n; curN = 0; go(n) }
  };
  requestAnimationFrame(() => go(D.sessions[0].s.n));
  scrollTo(0, 0);
}

// ---------- страница от уикито ----------
function sectionOf(id) { for (const s of D.nav) if (s.ids.includes(id)) return s; return null }
const RULES = [["osnovna-informacziya", "Пълни"], ["pravila-nakratko", "Накратко"], ["vdigane-na-nivo", "Ниво"], ["sistema-za-downtime", "Downtime"], ["arkanichnata-kovachnicza", "Ковачница"], ["czeni-na-magicheski-predmeti", "Цени"]];
const SRDT = [["conditions", "Conditions"], ["combat", "Combat"], ["exploration-and-skills", "Exploration"], ["spellcasting", "Spellcasting"], ["hero-spells", "Spells"], ["weapons-and-armor", "Weapons"]], isSrd = id => SRDT.some(r => r[0] === id);
let jumpQ = "";
const tocMenu = () => { const t = $("toc"); t.classList.toggle("open"); $("menu").setAttribute("aria-expanded", t.classList.contains("open")) };
function showPage(id, anchor) {
  if (id === "svett") return More.world();
  const p = P[id]; setTab(p.s ? "chron" : RULES.some(r => r[0] === id) || isSrd(id) ? "rules" : "wiki"); document.title = p.t + " – Легенди от Грейхоук";
  const sec = p.s ? null : sectionOf(id);
  const grp = (t, ids, open) => `<details${open ? " open" : ""}><summary>${esc(t)}</summary><ul>${ids.map(i => `<li><a href="#p-${i}"${i === id ? ' aria-current="page"' : ""}>${esc(P[i].s ? P[i].s.n + ". " + P[i].s.name : P[i].t)}${isNew(P[i]) ? NEW : ""}</a></li>`).join("")}</ul></details>`;
  const tocHTML = `<h4>Съдържание</h4>` + D.nav.map(s => grp(s.t, s.ids, s.ids.includes(id))).join("") + grp("Сесии", D.sessions.map(s => s.id), !!p.s);
  const bl = p.bl.filter(i => P[i] && i !== D.home && i !== "vsichki-sesii");
  let prev = null, next = null;
  if (p.s) { const i = D.sessions.indexOf(p); next = D.sessions[i - 1]; prev = D.sessions[i + 1] }
  else { const i = D.order.indexOf(id); if (i >= 0) { prev = P[D.order[i - 1]]; next = P[D.order[i + 1]] } }
  const nm = x => x.s ? `Сесия ${x.s.n}: ${x.s.name}` : x.t;
  const title = RULES.slice(0, 2).some(r => r[0] === id) ? "Правила" : p.s ? p.s.name : p.t.replace(/^[\p{Extended_Pictographic}\s]+/u, "");
  view.innerHTML = `<div class="wiki"><button class="menu" id="menu" aria-expanded="false">☰ Съдържание</button><nav class="toc" id="toc" aria-label="Съдържание">${tocHTML}</nav>
   <article class="sheet" id="art">
    ${p.s && p.s.img ? `<div class="shero"><img src="${esc(p.s.img)}" alt=""></div>` : ""}
    <p class="crumb"><a href="#nachalo">Начало</a> › ${p.s ? `<a href="#hronika">Хроника</a> › Сесия ${p.s.n}` : sec ? `<a href="#p-${sec.ids[0]}">${esc(sec.t)}</a>` : "Уики"}${p.s ? `<span class="snav">${prev ? `<a href="#p-${prev.id}" title="${esc(prev.s.name)}">← Сесия ${prev.s.n}</a>` : ""}${next ? `<a href="#p-${next.id}" title="${esc(next.s.name)}">Сесия ${next.s.n} →</a>` : ""}</span>` : ""}</p>
    <h1 class="title">${esc(title)}${isNew(p) ? NEW : ""}</h1>
    ${p.s ? `<p class="meta" style="margin:6px 0 0"><b>Сесия ${p.s.n}</b> · изиграна ${esc(p.s.played)}${p.s.world ? ` · в света: <a href="#letopis">${esc(p.s.world)}</a>` : ""}</p><p class="noprint" style="margin:12px 0 0"><button class="btn red" data-recap="${p.s.n}">▶ Пусни рекапа</button> </p>` : ""}
    <hr class="rule">
    ${RULES.some(r => r[0] === id) || isSrd(id) ? `<nav class="subtabs rtabs" aria-label="Правила">${[...RULES.slice(0, 2), ["conditions", "Справочник"], ...RULES.slice(2)].map(([k, t]) => `<a href="#p-${k}"${k === id || k === "conditions" && isSrd(id) ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>` : ""}${isSrd(id) ? `<nav class="subtabs rtabs rtabs2" aria-label="Справочник">${SRDT.map(([k, t]) => `<a href="#p-${k}"${k === id ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>` : ""}
    <div class="prose" id="prose">${p.html}</div>
    ${bl.length ? `<div class="blk"><h4>Споменато в</h4><div class="chips">${bl.map(i => `<a class="wl-chip" href="#p-${i}">${esc(nm(P[i]))}</a>`).join("")}</div></div>` : ""}
    <nav class="pager" aria-label="Съседни страници">${prev ? `<a href="#p-${prev.id}"><small>← Предишна</small><b>${esc(nm(prev))}</b></a>` : "<span></span>"}${next ? `<a class="nx" href="#p-${next.id}"><small>Следваща →</small><b>${esc(nm(next))}</b></a>` : ""}</nav>
   </article>
   <aside class="aside" id="aside"></aside></div>`;
  const pr = $("prose");
  const h1 = pr.querySelector(":scope>h1"); if (h1 && h1 === pr.firstElementChild) h1.remove();
  const fp = pr.firstElementChild; if (fp && fp.tagName === "P" && /Към хрониката|Сесия \d+\s*→|← Сесия/.test(fp.textContent)) fp.remove();
  if (p.s) {
    const ip = pr.querySelector(":scope>p"); if (ip && /^Изиграна на/.test(ip.textContent.trim())) ip.remove();
    for (const im of pr.querySelectorAll("img")) if (im.getAttribute("src") === p.s.img) { const par = im.parentElement; im.remove(); if (par.tagName === "P" && !par.textContent.trim()) par.remove() }
  }
  for (const t of pr.querySelectorAll("table")) { const w = document.createElement("div"); w.className = "scroll"; t.before(w); w.appendChild(t) }
  const back = pr.querySelector(":scope>p"); if (!p.s && back && back === pr.firstElementChild && /^←/.test(back.textContent.trim())) back.remove();
  for (const rt of view.querySelectorAll(".rtabs a[aria-current]")) rt.parentElement.scrollLeft = rt.offsetLeft - rt.parentElement.offsetLeft - 60;
  if (id === RULES[0][0]) pr.querySelector(".co-summary")?.remove(); // има го в „Накратко“
  if (/^czeni-na/.test(id)) { if (More.prices(pr, anchor)) { $("aside").innerHTML = ""; $("menu").onclick = tocMenu; scrollTo(0, 0); return } }
  if (pr.firstElementChild?.tagName !== "P") pr.classList.add("nodrop");
  if (!p.s) markNpcs(pr);
  const here = MK.filter(m => (m.p || m.w) === id), pageLevel = [];
  for (const m of here) {
    const ma = m.a || m.wa, hd = ma && pr.querySelector("#" + CSS.escape(ma));
    if (hd && !hd.querySelector(".pinbtn")) { const b = document.createElement("a"); b.className = "pinbtn"; b.href = "#karta-" + m.m + "-" + MK.indexOf(m); b.innerHTML = PIN + "На картата"; hd.appendChild(b) }
    else if (!hd) pageLevel.push(m);
  }
  const folded = More.foldPage(pr, p) && (pr.classList.add("nodrop"), true), jq = jumpQ; jumpQ = "";
  const heads = [...pr.querySelectorAll("h2[id],h3[id]")];
  $("aside").innerHTML = (heads.length > 1 ? `<h4>В тази глава</h4><ul id="spy">${heads.slice(0, 50).map(h => `<li class="${h.tagName === "H3" ? "l3" : ""}"><a href="#p-${id}--${h.id}" data-h="${h.id}">${esc(h.textContent.replace("На картата", "").trim())}</a></li>`).join("")}</ul>` : "") +
    (pageLevel.length ? `<h4>На картата</h4><ul>${pageLevel.slice(0, 10).map(m => `<li><a href="#karta-${m.m}-${MK.indexOf(m)}">${esc(m.n)}</a></li>`).join("")}</ul>` : "");
  if (heads.length > 1) { spy = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) for (const a of $("aside").querySelectorAll("a[data-h]")) a.classList.toggle("on", a.dataset.h === e.target.id) }, { rootMargin: "-90px 0px -70% 0px" }); heads.forEach(h => spy.observe(h)) }
  $("menu").onclick = tocMenu;
  if (anchor) { const el = pr.querySelector("#" + CSS.escape(anchor)); if (el) { let d = el.closest("details"); while (d) { d.open = true; d = d.parentElement.closest("details") } el.scrollIntoView(); return } }
  if (folded && jq && More.jump(pr, jq)) return;
  scrollTo(0, 0); $("toc").querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
}
// удебелените имена на познати лица получават карта при посочване
function markNpcs(root) {
  const seen = new Set();
  for (const s of root.querySelectorAll("strong")) {
    const n = D.npcByName.get(s.textContent.trim().toLowerCase());
    if (n && !seen.has(n.n) && !s.closest("a")) { seen.add(n.n); s.classList.add("npc"); s.dataset.npc = n.n }
  }
}

// ---------- залата на героите ----------
function showHeroes() {
  setTab("heroes"); document.title = "Залата на героите – Легенди от Грейхоук";
  const g = st => D.party.filter(h => h.статус === st);
  view.innerHTML = `<section class="band"><div class="wrap"><div class="pagehead"><h1>Залата на героите</h1><p>„Розовите фъстъци на Джафар“ – тези, които вървят напред, и тези, които останаха по пътя.</p></div><hr class="rule">
   <div class="heroes main">${g("в групата").map(heroCard).join("")}</div>
   <h2 class="hsec">Спътници</h2><hr class="rule"><div class="heroes">${g("спътник").map(heroCard).join("")}</div>
   <h2 class="hsec">Стари другари</h2><hr class="rule"><div class="heroes">${g("бивш").map(heroCard).join("")}</div></div></section>`;
  scrollTo(0, 0);
}
function showHero(id) {
  const h = D.party.find(x => x.id === id); if (!h) return showHeroes();
  setTab("heroes"); document.title = h.име + " – Легенди от Грейхоук";
  const st = [["Ниво", h.ниво], ["Раса", h.раса], ["Клас", h.клас], ["Подклас", h.подклас], ["Предистория", h.предистория]].filter(x => x[1]);
  const first = h.сесии[0];
  view.innerHTML = `<section class="band"><div class="wrap"><p class="crumb"><a href="#nachalo">Начало</a> › <a href="#geroite">Залата на героите</a></p>
   <div class="hero-d"><figure class="frame" style="margin:0">${h.img ? `<img src="${esc(h.img)}" alt="${esc(h.име)}">` : ""}<figcaption>${esc(h.статус === "в групата" ? "Член на групата" : h.статус === "спътник" ? "Спътник" : "Стар другар" + (h.жив ? " · " + h.жив : ""))}</figcaption></figure>
    <div class="sheet" style="max-width:none"><h1 class="title">${esc(h.име)}</h1><hr class="rule">
     ${h.описание ? `<p style="font-size:19px">${esc(h.описание)}</p>` : ""}
     ${st.length ? `<div class="stats">${st.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join("")}</div>` : ""}
     ${h.сесии.length ? `<h3>${h.сесии.length === 1 ? "Появява се в сесия " + first : `В ${h.сесии.length} сесии · за пръв път в сесия ${first}`}</h3><div class="sesschips">${h.сесии.map(n => sesLink(n)).join("")}</div>` : ""}
     ${h.мигове.length ? `<h3>Мигове</h3><ul class="moments">${h.мигове.map(m => `<li>${sesLink(m.s, "Сесия " + m.s)} ${esc(m.t)}</li>`).join("")}</ul>` : ""}
    </div></div></div></section>`;
  scrollTo(0, 0);
}

// ---------- музика: малък плейър долу вляво (YouTube или mp3) ----------
const placeTune = m => D.music && D.music.места && D.music.места[m.n];
function playTune(url, title) {
  let box = document.getElementById("tune");
  if (!box) { box = document.createElement("div"); box.id = "tune"; box.className = "tune"; document.body.appendChild(box) }
  const yt = String(url).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);
  box.innerHTML = `<div class="tune-h"><span>♪ ${esc(title)}</span><button aria-label="Спри музиката">✕</button></div>` +
    (yt ? `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&loop=1&playlist=${yt[1]}" title="${esc(title)}" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe>`
        : `<audio src="${esc(url)}" controls autoplay loop></audio>`);
  box.querySelector("button").onclick = () => box.remove();
}
window.playTune = playTune;
document.addEventListener("click", e => { const b = e.target.closest("[data-tune]"); if (!b) return; const m = MK.find(x => x.n === b.dataset.tune); if (m) playTune(placeTune(m), m.n) });

// ---------- летопис: събитията по датите в света ----------
const SES_COL = ["var(--red)", "var(--gold)", "var(--green-ink)", "var(--blue-ink)"];
function showLetopis() {
  setTab("chron"); document.title = "Хроника по дати – Легенди от Грейхоук";
  const today = (D.today || "").match(/^(\d+)\s+(\S+)/);
  const months = D.letopis.map(mo => {
    const days = [];
    for (let d = 1; d <= 28; d++) {
      const ev = mo.ev.filter(e => e.d === d), isToday = today && +today[1] === d && today[2] === mo.m;
      if (!ev.length && !isToday) { days.push(`<i class="lt-gap" title="${d} ${esc(mo.m)}"></i>`); continue }
      const sNums = [...new Set(ev.map(e => e.s).filter(Boolean))];
      days.push(`<div class="lt-day${isToday ? " today" : ""}"><div class="lt-date"><b>${d}</b><small>${esc(mo.m)}</small></div><ul>${ev.map(e => `<li style="--sc:${SES_COL[(e.s || 0) % 4]}"><span class="k" aria-hidden="true">${e.k}</span> ${e.x ? `<b>${esc(e.t)}</b><p>${esc(e.x)}</p>` : esc(e.t)}</li>`).join("")}${isToday ? `<li class="now">📍 Днес</li>` : ""}</ul>${sNums.length ? `<div class="lt-ses">${sNums.map(n => sesLink(n, "Сесия " + n)).join(" ")}</div>` : ""}</div>`);
    }
    return `<section class="lt-month"><h3>${esc(mo.m)} <small>${esc(mo.en)}</small></h3><div class="lt-row">${days.join("")}</div></section>`;
  }).join("");
  view.innerHTML = `<section class="band"><div class="wrap"><div class="pagehead"><h1>Хроника</h1></div>${TIME("letopis")}<p class="meta">По календара на Грейхоук. Превърти настрани; празните дни са свити в черти. Датите преди 4 Рийпинг са приблизителни.</p></div>
   <div class="lt-scroll" id="lts" tabindex="0" aria-label="Летопис по дни">${months}</div></section>`;
  const sc = $("lts");
  sc.addEventListener("wheel", e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && sc.scrollWidth > sc.clientWidth) { e.preventDefault(); sc.scrollLeft += e.deltaY } }, { passive: false });
  const now = sc.querySelector(".today"); if (now) sc.scrollLeft = now.offsetLeft - sc.clientWidth + now.offsetWidth + 40; else sc.scrollLeft = sc.scrollWidth;
  scrollTo(0, 0);
}

// ---------- хронология на света ----------
const ERAS = [["Войните и преселенията", -9999, -342], ["Новите кралства", -342, 1], ["Великото кралство", 1, 350], ["Разпадът", 350, 464], ["Последният век", 464, 570], ["Преди героите", 570, 9999]];
const HW = [[3, "Само големите"], [2, "Големи и важни"], [1, "Всички"]];
let hw = 3;
function showHistory() {
  setTab("chron"); document.title = "История на света – Легенди от Грейхоук";
  view.innerHTML = `<section class="band"><div class="wrap"><div class="pagehead"><h1>История на света</h1><p>Всичко преди вас, както го разказват мъдреците и кръчмарите.</p></div>${TIME("hronologiya")}
   <div class="hs-bar"><div class="hs-w" role="group" aria-label="Кои събития">${HW.map(([w, l]) => `<button data-w="${w}">${l}</button>`).join("")}</div><nav class="hs-eras" aria-label="Епохи">${ERAS.map((e, i) => `<a href="#" data-e="${i}">${e[0]}</a>`).join("")}</nav></div>
   <div id="hs"></div></div></section>`;
  const card = (k, t, d, w, foot) => `<li class="hs-ev w${w}"><span class="hs-y">${esc(k)}</span><div class="hs-c">${t ? `<h3>${esc(t)}</h3>` : ""}${d ? `<p>${esc(d)}</p>` : ""}${foot || ""}</div></li>`;
  const draw = () => {
    for (const b of view.querySelectorAll("[data-w]")) b.setAttribute("aria-pressed", +b.dataset.w === hw);
    $("hs").innerHTML = ERAS.map(([n, a, b], i) => { const ev = D.history.filter(e => e.y >= a && e.y < b && e.w >= hw); return `<section class="hs-era" data-s="${i}"><h2>${n}</h2>${ev.length ? `<ol>${ev.map(e => card(e.k, e.t, e.d, e.w)).join("")}</ol>` : `<p class="meta">Няма толкова големи събития. Покажи повече от бутоните горе.</p>`}</section>` }).join("");
  };
  view.querySelector(".hs-bar").addEventListener("click", e => {
    const b = e.target.closest("[data-w],[data-e]"); if (!b) return; e.preventDefault();
    if (b.dataset.w) { hw = +b.dataset.w; draw() } else view.querySelector(`[data-s="${b.dataset.e}"]`).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  });
  draw(); scrollTo(0, 0);
}

// ---------- познати лица (бившето „Кой кой е“) ----------
function faceCard(n) {
  return `<a class="face${n.st === "мъртъв" ? " dead" : ""}" href="#lice-${n.id}"><div class="pic">${n.img ? `<img src="${esc(mini(n.img))}" alt="" loading="lazy" decoding="async">` : `<span class="mono" aria-hidden="true">${esc(n.n.replace(/^(Сър|Лорд|Лейди|Барон|Генерал|Капитан)\s+/, "")[0])}</span>`}</div><div class="bd"><h3>${esc(n.n)}</h3>${n.st ? `<span class="st ${n.st.replace(/ /g, "-")}">${esc(n.sl)}</span>` : ""}</div></a>`;
}
const F = { q: "", st: "" };
const fold = (t, n, h, open) => `<details class="fold"${open ? " open" : ""}><summary><h2>${esc(t)}</h2><small>${n}</small></summary>${h}</details>`;
// досието: банер и портрет отгоре, картон със сведенията отстрани, историята до него
const REL = { "спътник": "ally", "съюзник": "ally", "познат": "known", "съмнителен": "", "враг": "foe" };
const faceChip = n => `<a class="fchip" href="#lice-${n.id}">${n.img ? `<img src="${esc(mini(n.img))}" alt="" loading="lazy" decoding="async">` : `<span aria-hidden="true">${esc(n.n[0])}</span>`}${esc(n.n)}</a>`;
const heroChip = h => `<a class="fchip" href="#geroi-${h.id}">${h.img ? `<img src="${esc(mini(h.img))}" alt="" loading="lazy" decoding="async">` : ""}${esc(h.име)}</a>`;
// малкото копие на снимката за картите и списъците (прави го tools/build.py); няма ли го, остава голямата
const mini = window.mini = s => (D.mini || (D.mini = new Set(D.minis))).has(s) ? "m/" + s : s;
const Notes = window.makeNotes({ get D() { return D }, $, esc });
const Codex = window.makeCodex({ Notes, get D() { return D }, get MK() { return MK }, $, view, esc, norm: s => norm(s), sesLink, faceChip, heroChip, setTab, fold: (...a) => fold(...a) });
const More = window.makeMore({ Notes, get D() { return D }, get MK() { return MK }, $, view, esc, sesLink, sessByN, faceCard, faceChip, setTab, Codex, dossier: n => dossier(n), hidePop: () => hidePop(), board: () => BOARD, fold: (...x) => fold(...x) });
function dossier(n) {
  const f = n.f || {}, m = n.mk !== undefined ? MK[n.mk] : null, self = D.party.find(h => h.име === n.n), q = n.q !== undefined ? D.quests[n.q] : null;
  const row = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : "";
  const rel = [...(f.герои || []).map(x => D.party.find(h => h.име === x)).filter(Boolean).map(heroChip), ...(n.rel || []).map(id => D.npcs.find(x => x.id === id)).filter(Boolean).map(faceChip)];
  const said = D.quotes.filter(x => x.who === n.n);
  return `<button class="x" data-close aria-label="Затвори">✕</button>${m && m.b ? `<img class="fban" src="banners/${esc(m.b)}" width="1200" height="380" alt="">` : ""}
   <div class="fd${m && m.b ? " hasb" : ""}"><aside class="fside">${n.img ? `<img class="fpic" src="${esc(n.img)}" alt="${esc(n.n)}">` : `<div class="mono big" aria-hidden="true">${esc(n.n[0])}</div>`}</aside>
    <header class="fhead"><h2 id="fdn">${esc(n.n)}</h2>${f.прозвище ? `<p class="fnick">${esc(f.прозвище)}</p>` : ""}<p class="ftags">${n.st ? `<span class="st ${n.st.replace(/ /g, "-")}">${esc(n.sl)}</span>` : ""}${f.отношение ? `<span class="st rel ${REL[f.отношение] || ""}">${esc(n.rl)}</span>` : ""}${f.бележка ? `<span class="meta">${esc(f.бележка)}</span>` : ""}</p></header>
    <div class="ffacts"><dl>${row("Раса", esc(f.раса))}${row("Занимание", esc(f.занимание))}${row("Фракция", n.fx ? n.fx.map(id => { const x = D.factions.find(y => y.id === id); return `<a href="#frakciya-${id}">${esc(x.n)}</a>` }).join(", ") : esc(f.фракция))}${row("Къде е", esc(f.къде))}${row(f.чут ? "За пръв път" : "Първа поява", n.ss[0] ? sesLink(n.ss[0], "Сесия " + n.ss[0]) : n.s ? sesLink(n.s, "Сесия " + n.s) : "")}</dl>${m ? `<a class="btn" href="#karta-${m.m}-${n.mk}">Покажи на картата</a>` : ""}</div>
    <div class="fbody"><p class="fdesc">${esc(n.d)}</p>
    ${f.знаем ? `<h3>Какво знаем</h3><ul class="fknow">${f.знаем.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    ${n.mt && n.mt.length ? `<h3>${f.чут ? "Чували сме" : "Срещите ни"}</h3><ol class="fmeet">${n.mt.map(x => `<li>${sesLink(x.s)}<span>${esc(x.t)}</span></li>`).join("")}</ol>` : ""}
    ${self ? "" : Notes.slot("lice-" + n.id, n.n)}
    ${said.length ? `<h3>Казано</h3>${said.map(x => `<blockquote>${esc(x.q)}</blockquote>`).join("")}` : ""}
    ${q ? `<h3>Отворена нишка</h3><ul class="fknow">${q.items.map(x => `<li>${esc(x.t)}</li>`).join("")}</ul><p><a href="#zadachi">Към задачите →</a></p>` : ""}
    ${rel.length ? `<h3>Свързани лица</h3><div class="fchips">${rel.join("")}</div>` : ""}
    ${self ? `<p><a class="btn red" href="#geroi-${self.id}">В залата на героите →</a></p>` : ""}${n.art ? `<p class="meta">Картина: ${esc(n.art)}</p>` : ""}</div></div>`;
}
function showFaces(openId) {
  setTab("faces"); document.title = "Познати лица – Легенди от Грейхоук";
  const dead = n => n.st === "мъртъв", last = n => n.ss.length ? n.ss[n.ss.length - 1] : 0;
  const NPCS = [...D.npcs].sort((a, b) => dead(a) - dead(b) || !a.img - !b.img || last(b) - last(a) || a.n.localeCompare(b.n, "bg")), groups = ["Спътници", "Съюзници", "Познати", "Съмнителни", "Врагове"].filter(g => NPCS.some(n => n.g === g));
  if (!$("faces")) {
    view.innerHTML = `<section class="band"><div class="wrap"><div class="pagehead"><h1>Познати лица</h1><p>Всички, които героите са срещнали, подредени по това какви са ви.</p></div>${Codex.tabs("lica")}
     <div class="ffilter"><input id="fq" type="search" placeholder="Търси име…" autocomplete="off" aria-label="Търси лице"><div class="fgroups" id="fs" aria-label="Състояние">${[["", "Живи и мъртви"], ["жив", "Живи"], ["мъртъв", "Мъртви"], ["не се знае", "Не се знае"]].map(([k, t]) => `<button data-st="${k}" aria-pressed="${k === F.st}">${t}</button>`).join("")}</div></div>
     <div id="faces"></div></div></section><dialog class="facedlg" id="fdlg" aria-labelledby="fdn"></dialog>`;
    const draw = () => {
      const q = norm(F.q.trim());
      const html = groups.map((g, i) => { const ls = NPCS.filter(n => n.g === g && (!F.st || n.st === F.st) && (!q || norm(n.n).includes(q))); return ls.length ? fold(g, ls.length, `<div class="faces">${ls.map(faceCard).join("")}</div>`, !i || q || F.st) : "" }).join("");
      $("faces").innerHTML = html || "<p>Няма такова лице.</p>";
    };
    $("fq").addEventListener("input", e => { F.q = e.target.value; draw() });
    $("fs").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; F.st = b.dataset.st; for (const x of $("fs").children) x.setAttribute("aria-pressed", x === b); draw() });
    $("fdlg").addEventListener("close", () => { if (location.hash.startsWith("#lice-")) history.replaceState(null, "", "#lica") });
    $("fdlg").addEventListener("click", e => { if (e.target === $("fdlg") || e.target.closest("[data-close]")) $("fdlg").close() });
    draw(); scrollTo(0, 0);
  }
  const n = openId && NPCS.find(x => x.id === openId), dlg = $("fdlg");
  if (!n) { if (dlg.open) dlg.close(); return }
  dlg.innerHTML = dossier(n); Notes.fill();
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}

// ---------- задачи, слухове, трофеи, цитати ----------
const BOARD = [["zadachi", "Задачи и следи"], ["sluhove", "Слухове"], ["chisla", "В числа"]];
function showBoard(which) {
  setTab("board"); const tabs = BOARD;
  document.title = tabs.find(t => t[0] === which)[1] + " – Легенди от Грейхоук";
  const rot = i => `--r:${((i * 37) % 7 - 3) * .5}deg`;
  let body = "";
  if (which === "zadachi") {
    const main = D.quests.filter(q => q.k !== "leads"), leads = D.quests.find(q => q.k === "leads");
    const li = it => `<li>${esc(it.t)}<span class="ss">${it.s.map(n => sesLink(n, "С" + n)).join("")}</span></li>`;
    // видима е само чакащата следа; останалото се отваря
    const thread = q => { const a = [...q.items].reverse().find(it => it.t.includes("?")) || q.items[0], r = q.items.filter(it => it !== a); return `<ul class="qask">${li(a)}</ul>${r.length ? `<details class="qmore"><summary>Какво знаем (${r.length})</summary><ul>${r.map(li).join("")}</ul></details>` : ""}` };
    body = `<div class="board">${main.map((q, i) => `<article class="qcard q-${q.k}" style="${rot(i)}"><h3>${esc(q.t)}</h3>${thread(q)}</article>`).join("")}</div>
     ${leads ? fold("Следи и дългове", leads.items.length, `<div class="leads">${leads.items.map(l => `<div class="lead">${esc(l.t)}<small>${esc(l.fr)}${l.s.length ? " · Сесия " + l.s.map(n => sesLink(n)).join(", ") : ""}</small></div>`).join("")}</div>`) : ""}${D.done.map(g => fold(g.t, g.items.length, `<ul class="fknow">${g.items.map(it => `<li>${esc(it.t)} ${it.s.map(n => sesLink(n, "С" + n)).join(" ")}</li>`).join("")}</ul>`)).join("")}`;
  } else if (which === "sluhove") {
    const note = (r, i) => `<div class="note2" style="${rot(i)}"><b>${esc(r.d)}</b>${esc(r.t)}${r.w ? `<small>Чува се: ${esc(r.w)}</small>` : ""}</div>`, cork = l => `<div class="cork"><div class="rum">${l.map(note).join("")}</div></div>`, old = D.rumors.slice(5);
    body = `<h2 class="hsec">Най-новите</h2>${cork(D.rumors.slice(0, 5))}${[...new Set(old.map(r => r.m))].map(m => { const l = old.filter(r => r.m === m); return fold(m, l.length, cork(l)) }).join("")}<p class="foot">Не всичко, което се говори по кръчмите, е вярно.</p>`;
  }
  view.innerHTML = `<section class="band"><div class="wrap"><div class="pagehead"><h1>${tabs.find(t => t[0] === which)[1]}</h1></div><nav class="subtabs cxtabs" aria-label="Табло">${tabs.map(([k, t]) => `<a href="#${k}"${k === which ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>${body}</div></section>`;
  scrollTo(0, 0);
}

// ---------- книга за печат ----------
function showBook() {
  setTab(""); document.title = "Легендите на Грейхоук – книга";
  const asc = [...D.sessions].reverse(), party = D.party.filter(h => h.статус !== "бивш" && h.img);
  view.innerHTML = `<div class="wiki bookv" style="grid-template-columns:1fr"><article class="sheet" style="max-width:900px">
   <div class="cover"><h1>Легендите на Грейхоук</h1><p>Хрониката на „Розовите фъстъци на Джафар“ · 576 CY</p><div class="party">${party.map(h => `<img src="${esc(mini(h.img))}" alt="${esc(h.име)}" title="${esc(h.име)}">`).join("")}</div>
    <p class="noprint"><button class="btn red" id="printme">Запази като PDF / принтирай</button></p></div>
   <h2>Съдържание</h2><hr class="rule"><ol class="toc2">${asc.map(s => `<li>${esc(s.s.name)} <span class="meta">· ${esc(s.s.played)}</span></li>`).join("")}</ol>
   ${asc.map(s => `<section class="chapter"><div class="k">Сесия ${s.s.n}${s.s.world ? " · " + esc(s.s.world) : ""}</div><h2>${esc(s.s.name)}</h2><hr class="rule">${s.s.img ? `<div class="prose"><img src="${esc(s.s.img)}" alt=""></div>` : ""}<div class="aloud"><p style="margin:0">${esc(s.s.recap)}</p></div><div class="prose nodrop" data-s="${s.id}"></div></section>`).join("")}
  </article></div>`;
  for (const el of view.querySelectorAll("[data-s]")) {
    const tmp = document.createElement("div"); tmp.innerHTML = P[el.dataset.s].html;
    for (const n of [...tmp.children]) { if (n.tagName === "P" && /Към хрониката|Изиграна на/.test(n.textContent)) n.remove(); if (n.querySelector?.(".co-quote") || n.classList?.contains("co-quote")) n.remove() }
    tmp.querySelector("#dosega")?.remove();
    for (const d of tmp.querySelectorAll("details")) d.open = true;
    el.append(...tmp.childNodes);
  }
  $("printme").onclick = () => print();
  scrollTo(0, 0);
}

// ---------- лента, нагоре, картинки ----------
var scrolled = 0;
addEventListener("scroll", () => {
  scrolled = performance.now(); const art = $("art"), y = scrollY; $("totop").hidden = y < 900;
  if (art) { const r = art.getBoundingClientRect(), tot = r.height - innerHeight; $("prog").style.transform = `scaleX(${tot > 0 ? Math.min(1, Math.max(0, -r.top / tot)) : 0})` }
}, { passive: true });
$("totop").onclick = () => scrollTo({ top: 0, behavior: "smooth" });
view.addEventListener("click", e => {
  const rc = e.target.closest("[data-recap]"); if (rc) { window.openRecap(D, +rc.dataset.recap); return }
  const im = e.target.closest(".prose img"); if (!im || e.target.closest(".bookv")) return;
  const lb = document.createElement("div"); lb.className = "lb"; lb.innerHTML = `<img src="${esc(im.getAttribute("src"))}" alt="${esc(im.alt)}">`; lb.onclick = () => lb.remove(); document.body.appendChild(lb);
});

// ---------- преглед при посочване ----------
const pop = $("pop"); let popT = 0;
function hidePop() { clearTimeout(popT); pop.hidden = true }
function preview(id, a) {
  const p = P[id]; if (!p) return ""; const tmp = document.createElement("div"); tmp.innerHTML = p.html;
  let start = a ? tmp.querySelector("#" + CSS.escape(a)) : null, nodes = [];
  if (start) { let n = start.nextElementSibling; while (n && nodes.length < 4 && !/^H[1-3]$/.test(n.tagName)) { nodes.push(n); n = n.nextElementSibling } }
  else nodes = [...tmp.children].filter(n => n.tagName === "P" && n.textContent.trim().length > 40 || n.classList.contains("co-quote")).slice(0, 3);
  const txt = nodes.map(n => `<p>${esc(n.textContent.trim().slice(0, 420))}</p>`).join("");
  return `<h5>${esc(start ? start.textContent.replace("На картата", "") : p.s ? p.s.name : p.t)}</h5>${txt || `<p>${esc(p.txt.slice(0, 380))}…</p>`}`;
}
function npcCard(n) { return `<div class="pp">${n.img ? `<img src="${esc(mini(n.img))}" alt="">` : "<span></span>"}<div><h5>${esc(n.n)}</h5>${n.st ? `<span class="st ${n.st.replace(/ /g, "-")}">${esc(n.sl)}</span> ` : ""}<span class="meta">${esc(n.g)}${n.s ? " · от сесия " + n.s : ""}</span><p style="margin-top:6px">${esc(n.d)}</p><a href="#lice-${n.id}">Към досието →</a></div></div>` }
function showPop(a, h) {
  pop.innerHTML = h; pop.hidden = false; const r = a.getBoundingClientRect(), w = pop.offsetWidth, ht = pop.offsetHeight;
  let x = Math.min(innerWidth - w - 12, Math.max(12, r.left)); let y = r.bottom + 10; if (y + ht > innerHeight - 8) y = r.top - ht - 10;
  pop.style.left = x + "px"; pop.style.top = Math.max(8, y) + "px";
}
if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
  document.addEventListener("pointerover", e => {
    const nl = e.target.closest("a.nl[href^='#lice-']"); if (nl) { const n = D.npcs.find(x => "#lice-" + x.id === nl.getAttribute("href")); clearTimeout(popT); if (n) popT = setTimeout(() => showPop(nl, npcCard(n)), 350); return }
    const s = e.target.closest(".npc"); if (s) { clearTimeout(popT); popT = setTimeout(() => showPop(s, npcCard(D.npcByName.get(s.dataset.npc.toLowerCase()))), 250); return }
    const a = e.target.closest("a.wl, a.wl-chip, .chap a, .pager a"); if (!a) return;
    const m = (a.getAttribute("href") || "").match(/^#p-([a-z0-9-]+?)(?:--([a-z0-9-]+))?$/); if (!m) return;
    clearTimeout(popT); popT = setTimeout(() => { const h = preview(m[1], m[2]); if (h) showPop(a, h) }, 350);
  });
  document.addEventListener("pointerout", e => { if (e.target.closest("a,.npc")) hidePop() });
} else {
  view.addEventListener("click", e => { const s = e.target.closest(".npc"); if (!s) return; if (!pop.hidden && pop._s === s) { hidePop(); return } pop._s = s; showPop(s, npcCard(D.npcByName.get(s.dataset.npc.toLowerCase()))) });
  addEventListener("scroll", hidePop, { passive: true });
}

// ---------- търсене ----------
const q = $("q"), drop = $("drop"); let lastQ = "", hits = [], sel = -1;
const norm = s => s.toLowerCase().replace(/ё/g, "е");
const kindOf = p => p.s ? "Сесия" : (sectionOf(p.id)?.t || "Уики");
function search(s, n) {
  const t = norm(s.trim()); if (t.length < 2) return []; const words = t.split(/\s+/); const out = [];
  for (const p of D.pages) {
    if (p.id === D.home || p.id === "vsichki-sesii") continue; const T = norm(p.t), X = norm(p.txt); let sc = 0;
    for (const w of words) { const inT = T.includes(w), i = X.indexOf(w); if (!inT && i < 0) { sc = 0; break } if (inT) sc += 12; if (i >= 0) sc += 1 + Math.min(6, X.split(w).length - 1) }
    if (sc > 0) { const i = X.indexOf(words[0]); out.push({ p, sc, snip: i < 0 ? p.txt.slice(0, 150) : p.txt.slice(Math.max(0, i - 60), i + 130) }) }
  }
  for (const h of D.party) if (norm(h.име).includes(t)) out.push({ hero: h, sc: 30, snip: h.описание || [h.раса, h.клас].filter(Boolean).join(" · ") });
  out.push(...Codex.find(t));
  return out.sort((a, b) => b.sc - a.sc).slice(0, n);
}
function mark(s, t) { let h = esc(s); for (const w of t.trim().split(/\s+/).filter(w => w.length > 1)) h = h.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), m => `<mark>${m}</mark>`); return h }
const label = p => p.s ? `Сесия ${p.s.n}: ${p.s.name}` : p.t;
const hitHTML = h => h.cx ? `<a href="#${h.cx}"><span class="kind">${esc(h.kind)}</span><b>${esc(h.t)}</b><small>${esc(h.snip)}</small></a>` : h.hero ? `<a href="#geroi-${h.hero.id}"><span class="kind">Герой</span><b>${esc(h.hero.име)}</b><small>${esc(h.snip)}</small></a>` : `<a href="#p-${h.p.id}"><span class="kind">${esc(kindOf(h.p))}</span><b>${esc(label(h.p))}</b><small>…${mark(h.snip, lastQ)}…</small></a>`;
q.addEventListener("input", () => {
  if (!D) return; lastQ = q.value; hits = search(lastQ, 7); sel = -1;
  drop.hidden = !lastQ.trim(); drop.innerHTML = hits.map(hitHTML).join("") + (lastQ.trim().length > 1 ? `<a class="all" href="#tarsene">${hits.length ? "Всички резултати →" : "Нищо в заглавията – виж всички резултати →"}</a>` : "");
});
q.addEventListener("keydown", e => {
  const items = [...drop.querySelectorAll("a")];
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!items.length) return; sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; items.forEach((a, i) => a.classList.toggle("on", i === sel)) }
  if (e.key === "Enter") { e.preventDefault(); const a = items[sel] || items[0]; if (a) { const h = a.getAttribute("href"); if (h === "#tarsene" && location.hash === "#tarsene") showResults(lastQ); else { jumpQ = lastQ; location.hash = h } } drop.hidden = true; q.blur() }
  if (e.key === "Escape") { drop.hidden = true; q.blur() }
});
drop.addEventListener("click", e => { const a = e.target.closest("a"); if (!a) return; drop.hidden = true; if (a.getAttribute("href") === "#tarsene" && location.hash === "#tarsene") { e.preventDefault(); showResults(lastQ) } });
document.addEventListener("pointerdown", e => { if (!e.target.closest(".find")) drop.hidden = true });
document.addEventListener("click", e => { const a = e.target.closest(".find a,.results a"); if (a && a.getAttribute("href").startsWith("#p-")) jumpQ = lastQ }, true);
document.addEventListener("keydown", e => {
  if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey) || e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); q.select() }
  if (e.key === "Escape") document.querySelector(".lb")?.remove();
});
function showResults(s) {
  setTab(""); const r = search(s || "", 80); document.title = "Търсене – Легенди от Грейхоук";
  view.innerHTML = `<section class="band"><div class="wrap sheet" style="max-width:880px"><h1 class="title">Търсене</h1><p class="meta" style="margin:8px 0 0">${r.length} резултата за „${esc(s)}“</p><hr class="rule"><div class="results">${r.map(hitHTML).join("") || "<p>Нищо не намерих. Опитай с друга дума.</p>"}</div></div></section>`;
  scrollTo(0, 0);
}

// ---------- картата ----------
const G = { settle: ["Градове и села", "#b3261e", "M3 21V10l5-4 5 4V7l4-3 4 3v14z"], realm: ["Държави и области", "#7a3b8f", "M5 21V3h2v1h11l-2 4 2 4H7v9z"], ruin: ["Руини и подземия", "#3b3530", "M4 21V11a8 8 0 0 1 16 0v10h-5v-6a3 3 0 0 0-6 0v6z"], nature: ["Природа", "#2f7a3a", "M12 2l6 9h-3l4 6h-6v4h-2v-4H5l4-6H6z"], fort: ["Крепости и стража", "#5b4a3a", "M4 21V9h3V5h3v4h4V5h3v4h3v12h-6v-5h-4v5z"], inn: ["Кръчми и ханове", "#c27a12", "M5 4h11v3h2a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3h-2v4H5zm11 5v5h2a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1z"], temple: ["Храмове", "#2b4fb3", "M11 2h2v3h3v2h-3v3l6 4v8h-5v-5a2 2 0 0 0-4 0v5H5v-8l6-4V7H8V5h3z"], trade: ["Магазини и гилдии", "#167a6e", "M4 7h16l-1 13H5zm4-3h8v3H8z"], civic: ["Власт, знание и забавления", "#6a6f7a", "M3 20h18v2H3zm1-3h16v2H4zm1-8h2v7H5zm4 0h2v7H9zm4 0h2v7h-2zm4 0h2v7h-2zM12 2l9 5H3z"], home: ["Домове", "#a0522d", "M12 3l9 8h-3v10h-5v-6h-2v6H6V11H3z"], adv: ["Приключенията на героите", "#a87a10", "M12 2l3 7 7 .6-5.3 4.6 1.6 7L12 17.5 5.7 21l1.6-7L2 9.6 9 9z"] };
const T2G = { City: "settle", Town: "settle", Village: "settle", Port: "settle", Region: "realm", Dungeon: "ruin", Forest: "nature", Mountain: "nature", Water: "nature", "Point of Interest": "ruin", Castle: "fort", "Army Camp": "fort", Tower: "fort", "Guards & Defence": "fort", "Tavern & Inn": "inn", "Temples & Shrines": "temple", "Shops & Markets": "trade", "Guilds & Orders": "trade", "Goverment & Public": "civic", "Learning & Reading": "civic", Entertainment: "civic", "Arenas & Pits": "civic", "Residents & Housing": "home", Adventure: "adv" };
const KIND = { City: "Град", Town: "Градче", Village: "Село", Port: "Пристанище", Region: "Държава / област", Dungeon: "Руини", Forest: "Гора / блато", Mountain: "Планина", Water: "Езеро", Castle: "Замък / сграда", Tower: "Крепост", "Army Camp": "Гарнизон", "Point of Interest": "Забележителност", "Residents & Housing": "Дом", Entertainment: "Забавления", "Goverment & Public": "Обществена сграда", "Tavern & Inn": "Кръчма / хан", "Temples & Shrines": "Храм", "Shops & Markets": "Магазин / пазар", "Guilds & Orders": "Гилдия", "Learning & Reading": "Знание", "Guards & Defence": "Стража", "Arenas & Pits": "Арена", Quarter: "Квартал", Adventure: "Приключение на героите" };
const FIELDS = ["Официално име", "Владетел", "Управление", "Основни селища", "Население", "Ресурси", "Уклон", "Съюзници", "Врагове"];
const svg = g => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${G[g][2]}"/></svg>`;
const gOf = m => T2G[m.t] || "civic";
const M = { off: new Set(), offR: new Set(), q: "", route: false, seen: false };
const shown = m => !(M.seen && !m.v) && !M.off.has(gOf(m)) && !(m.r && M.offR.has(m.r));
const colOf = m => !m.v ? "var(--unseen)" : m.r ? D.regions[m.r] : G[gOf(m)][1];
// статията за място от картата: цялата бележка или само разделът ѝ от пътеводителя
function placeArticle(m) {
  const p = m.p && P[m.p]; if (!p) return null;
  const doc = new DOMParser().parseFromString(p.html, "text/html"), box = document.createElement("div");
  let nodes = [...doc.body.children];
  if (m.a) {
    const h = doc.getElementById(m.a); if (!h) return null;
    const lv = +h.tagName[1]; nodes = [];
    for (let n = h.nextElementSibling; n && !(/^H[1-6]$/.test(n.tagName) && +n.tagName[1] <= lv); n = n.nextElementSibling) nodes.push(n);
  }
  nodes.forEach(n => box.append(n));
  for (const h of box.querySelectorAll("h1")) h.remove();
  const nav = box.querySelector("p"); if (nav && nav.textContent.trim().startsWith("←")) nav.remove();
  for (const n of box.querySelectorAll("[id]")) n.removeAttribute("id");
  const im = box.querySelector("img"); let img = "";
  if (im) { img = im.getAttribute("src"); (im.closest("figure") || (im.parentElement.textContent.trim() ? im : im.parentElement)).remove() }
  return box.textContent.trim() ? { html: box.innerHTML, img, txt: box.textContent } : null;
}
function showMap(arg) {
  setTab("map"); document.title = "Карта – Легенди от Грейхоук";
  const [mid, idx] = (arg || "").split("-"); const id = MAPS[mid] ? mid : "world";
  view.innerHTML = `<div class="mapv"><aside class="mside" id="mside"><button class="msheet" id="msheet" aria-expanded="false" aria-controls="panel"><span class="mg" aria-hidden="true"></span><span id="mscount">Търси място</span><span class="chev" aria-hidden="true"></span></button><div class="mfind"><input id="mq" type="search" placeholder="Търси място…" autocomplete="off" aria-label="Търси място на картата"><div class="cats" id="cats"></div></div><div class="mscroll" id="panel"></div></aside><div id="stage"><div class="mapbar" id="mtabs">${Object.keys(MAPS).map(k => `<button data-m="${k}" aria-selected="false">${MAPS[k].label}</button>`).join("")}<button class="party" id="toParty">Къде са героите</button><button id="tRoute" aria-pressed="false">Пътят</button></div>
   <div class="zoom"><button id="zin" aria-label="Приближи">+</button><button id="zout" aria-label="Отдалечи">−</button><button id="zfit" aria-label="Цялата карта">⤢</button></div><div class="load" id="load" hidden></div></div></div>`;
  atlas = createAtlas($("stage"), { tiles: TL, maps: MAPS, onPin: m => openPlace(m), onLoad: left => { const l = $("load"); if (!l) return; l.hidden = !left; l.textContent = `Зареждам картата… остават ${left}` } });
  const pins = () => MK.filter(shown).map(m => Object.assign(m, { cls: (gOf(m) === "adv" ? "adv " : "") + (m.p ? "wk" : "") + (m.v ? "" : " un"), color: colOf(m), icon: svg(gOf(m)) }));
  atlas.setLabels(D.quarters);
  M.refresh = () => { atlas.setPins(pins()); renderCats(); };
  const setMap = k => { atlas.setMap(k); for (const b of $("mtabs").querySelectorAll("[data-m]")) b.setAttribute("aria-selected", b.dataset.m === k); M.refresh(); applyRoute(); renderList() };
  const applyRoute = () => { atlas.setRoute(M.route ? D.route : [], M.route ? D.route[D.route.length - 1] : null); $("tRoute").setAttribute("aria-pressed", M.route); $("tRoute").style.background = M.route ? "var(--red)" : ""; $("tRoute").style.color = M.route ? "#f6efdd" : "" };
  $("mtabs").addEventListener("click", e => { const b = e.target.closest("button[data-m]"); if (b) { setMap(b.dataset.m); history.replaceState(null, "", "#karta-" + b.dataset.m) } });
  $("tRoute").onclick = () => { M.route = !M.route; applyRoute() };
  const now = D.route[D.route.length - 1], toNow = ms => { if (atlas.cur !== now.m) setMap(now.m); atlas.setNow(now); const at = MK.find(m => m.m === now.m && m.n === now.n); if (at) atlas.flyTo(at.x, at.y, now.m === "world" ? .3 : .6, ms); else atlas.fit() };
  $("toParty").onclick = () => { renderList(); sheet(false); toNow() };
  $("zin").onclick = () => atlas.zoomBy(1.6); $("zout").onclick = () => atlas.zoomBy(1 / 1.6); $("zfit").onclick = () => atlas.fit();
  $("cats").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if ("seen" in b.dataset) { M.seen = !M.seen; M.refresh(); renderList(); return } const S = b.dataset.r ? M.offR : M.off, g = b.dataset.r || b.dataset.g; S.has(g) ? S.delete(g) : S.add(g); M.refresh(); renderList() });
  $("mq").addEventListener("input", e => { M.q = e.target.value; renderList() });
  const narrow = () => matchMedia("(max-width:860px)").matches;
  // на телефон полето с местата е прибрано надолу и се вдига при търсене или при избрано място
  const sheet = up => { $("mside").classList.toggle("up", up); $("msheet").setAttribute("aria-expanded", up) };
  $("msheet").onclick = () => { const up = !$("mside").classList.contains("up"); sheet(up); if (up && !$("panel").querySelector(".mcard")) $("mq").focus() };
  $("panel").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.i) { const m = MK[+b.dataset.i]; if (m.m !== atlas.cur) setMap(m.m); openPlace(m, true) } else if (b.dataset.go) setMap(b.dataset.go); else if (b.classList.contains("back")) { renderList(); if (narrow()) sheet(false) } });
  // на телефон статията излиза отляво върху картата; докосване на картата я затваря
  let down = null;
  $("stage").addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY } });
  $("stage").addEventListener("click", e => { if (!narrow() || !view.querySelector(".mapv.read") || e.target.closest(".pin,.qlabel,.zoom,.mapbar") || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return; renderList(); sheet(false) });
  function renderCats() { const have = new Set(MK.filter(m => m.m === atlas.cur).map(gOf)); const hr = new Set(MK.filter(m => m.m === atlas.cur && m.r).map(m => m.r));
    $("cats").innerHTML = `<button data-seen aria-pressed="${M.seen}">Само посетените</button>` + Object.keys(D.regions).filter(r => hr.has(r)).map(r => `<button data-r="${esc(r)}" aria-pressed="${!M.offR.has(r)}"><i style="background:${D.regions[r]}"></i>${esc(r)}</button>`).join("") + (hr.size ? "" : Object.keys(G).filter(g => have.has(g)).map(g => `<button data-g="${g}" aria-pressed="${!M.off.has(g)}"><i style="background:${G[g][1]}">${svg(g)}</i>${G[g][0]}</button>`).join("")) }
  function renderList() {
    atlas.select(null); $("mside").classList.remove("open"); view.querySelector(".mapv").classList.remove("read"); const qq = M.q.trim().toLowerCase(), seen = new Set();
    const items = (qq ? MK.filter(m => m.n.toLowerCase().includes(qq) && shown(m)) : MK.filter(m => m.m === atlas.cur && shown(m))).filter(m => { const k = m.m + "|" + m.n; if (seen.has(k)) return false; seen.add(k); return true }).sort((a, b) => a.n.localeCompare(b.n, "bg"));
    $("mscount").textContent = qq ? `Търси място · ${items.length} намерени` : `Търси място · ${items.length} на тази карта`;
    $("panel").innerHTML = `<p class="count">${qq ? `${items.length} намерени на всички карти` : `${items.length} места на тази карта`} · посетени ${items.filter(m => m.v).length}</p><ul class="mlist">${items.map(m => `<li><button data-i="${MK.indexOf(m)}"${m.v ? "" : ` class="un"`}>${m.p ? '<span class="w"></span>' : ""}${esc(m.n)}<small>${qq && m.m !== atlas.cur ? MAPS[m.m].label : esc(m.r && m.t === "Region" ? m.r.replace(/ ?Фланаес| ?Старият /g, "") : KIND[m.t] || "")}</small></button></li>`).join("")}</ul><p class="mnote">Сивите места още не сте ги посещавали. Какво има там, се разкрива, когато стигнете до тях.</p>`;
  }
  function openPlace(m, fly) {
    const side = $("mside"), g = gOf(m), f = m.f || {}, art = placeArticle(m);
    side.classList.add("open"); view.querySelector(".mapv").classList.add("read"); sheet(true); atlas.select(m.t === "Quarter" ? null : m);
    const lead = m.s && !(art && art.txt.includes(m.s.slice(0, 60))) ? `<p class="lead">${esc(m.s)}</p>` : "";
    $("panel").innerHTML = `<div class="mcard${m.b ? " hasb" : ""}"><button class="mback back">${narrow() ? "✕ Затвори" : "← Всички места"}</button>${m.b || m.c ? `<div class="mban${m.c ? " wc" : ""}${m.v ? "" : " un"}">${m.b ? `<img class="mhero" src="banners/${esc(m.b)}" width="1200" height="380" alt="">` : ""}${m.c ? `<img class="mcrest" src="crests/${esc(m.c)}" alt="Герб: ${esc(m.n)}">` : ""}</div>` : ""}<h2>${esc(m.n)}</h2><div class="kind">${m.t === "Quarter" ? "" : `<i style="background:${colOf(m)}">${svg(g)}</i>`}${esc(KIND[m.t] || "")} · ${esc(m.r || MAPS[m.m].label)}</div>
     ${m.v ? `<p class="mseen"><span>Били сте тук</span>${m.v.map(n => sesLink(n, "Сесия " + n)).join("")}</p>` : `<div class="munseen"><b>Още не сте били тук</b><p>Какво има на това място, ще разберете, когато стигнете до него.</p></div>`}
     ${lead || (art || !m.v ? "" : `<p class="mnote" style="border:0;padding:0">Знае се само името – засега.</p>`)}
     ${FIELDS.some(k => f[k]) && !(art && art.html.includes("<table")) ? (dl => art ? `<details class="mfacts"><summary>Накратко: владетел, население, съюзници</summary>${dl}</details>` : dl)(`<dl>${FIELDS.filter(k => f[k]).map(k => `<dt>${k}</dt><dd>${esc(f[k])}</dd>`).join("")}</dl>`) : ""}
     ${Notes.slot(m.id, m.n)}
     ${art && art.img ? `<img class="mpic" src="${esc(art.img)}" alt="" loading="lazy">` : ""}
     ${art ? `<div class="mart prose nodrop">${art.html}</div>` : ""}
     ${(ls => ls.length ? `<h3>Лица, свързани с мястото</h3><div class="fchips">${ls.map(faceChip).join("")}</div>` : "")(m.v ? D.npcs.filter(n => n.mk === MK.indexOf(m)) : [])}
     <div class="acts">${placeTune(m) ? `<button class="btn" data-tune="${esc(m.n)}">♪ Музиката на мястото</button>` : ""}${m.g && MAPS[m.g] ? `<button class="btn red" data-go="${m.g}">Отвори картата „${MAPS[m.g].label}“</button>` : ""}${art ? `<a class="btn" href="#p-${esc(m.p)}${m.a ? "--" + esc(m.a) : ""}">Отвори в уикито</a>` : ""}</div></div>`;
    Notes.fill(); $("panel").scrollTop = 0; if (fly) atlas.flyTo(m.x, m.y, Math.max(atlas.view.k, m.m === "world" ? .35 : .6)); else atlas.keep(m.x, m.y);
  }
  const m0 = idx !== undefined && MK[+idx] ? MK[+idx] : null;
  setMap(m0 ? m0.m : id);
  if (m0) requestAnimationFrame(() => openPlace(m0, true)); else if (!arg) requestAnimationFrame(() => toNow(0));
}

// ---------- мрежа на връзките ----------
function showWeb() { setTab("web"); document.title = "Връзки – Легенди от Грейхоук"; window.buildWeb(D, view, { esc, sesLink, npcCard }) }
}
