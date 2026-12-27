// Фракции, заплахи, богове и народи – четирите списъка до „Лица“. Данните са от data/*.json и „Богове на Грейхоук“.
window.makeCodex = E => {
  const { $, view, esc, norm, sesLink, faceChip, heroChip, setTab, fold } = E;
  const TABS = [["lica", "Лица"], ["frakcii", "Фракции"], ["zaplahi", "Заплахи"], ["bogove", "Богове"], ["narodi", "Народи"]];
  const ONE = { frakciya: "frakcii", zaplaha: "zaplahi", bog: "bogove" }, PRE = { frakcii: "frakciya", zaplahi: "zaplaha", bogove: "bog" };
  const REL = { "ваша": ["Ваши", "Ваша", "ally"], "съюзник": ["Съюзници", "Съюзник", "ally"], "неутрална": ["Неутрални", "Неутрална", "known"], "съмнителна": ["Съмнителни", "Съмнителна", ""], "враг": ["Врагове", "Враг", "foe"] };
  const OUT = { "победени": ["Победа", "ally"], "на свобода": ["Още е там", "foe"], "не се знае": ["Не се знае", ""] };
  const st = { q: "", o: "" };
  const icon = k => `<svg class="ico" viewBox="0 0 512 512" aria-hidden="true"><use href="icons.svg?v=${window.BUILD || ""}#${k}"/></svg>`;
  const crest = (f, big) => `<span class="cxcrest t-${f.c}${big ? " big" : ""}"><svg class="shield" viewBox="0 0 100 120" aria-hidden="true"><path class="s0" d="M4 4h92v56c0 30-20 46-46 58C24 106 4 90 4 60z"/><path class="s1" d="M50 4h46v56c0 30-20 46-46 58z"/><path class="s2" d="M4 4h92v56c0 30-20 46-46 58C24 106 4 90 4 60z"/></svg>${icon(f.ic)}</span>`;
  const coin = (g, big) => `<span class="cxcoin t-${g.c}${big ? " big" : ""}">${icon(g.ic)}</span>`;
  const plate = (t, big) => t.img ? `<img class="${big ? "fpic" : ""}" src="${esc(big ? t.img : mini(t.img))}" alt="" loading="lazy" decoding="async">` : `<span class="cxplate t-${t.c}${big ? " big" : ""}">${icon(t.ic)}</span>`;
  const tabs = on => `<nav class="subtabs cxtabs" aria-label="Кой и какво има по света">${TABS.map(([k, t]) => `<a href="#${k}"${k === on ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
  const seen = ss => `Сесия ${ss.map(n => sesLink(n)).join(", ")}`;
  const list = (h, l) => l && l.length ? `<h3>${h}</h3><ul class="fknow">${l.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
  const story = (h, l) => l && l.length ? `<h3>${h}</h3><ol class="fmeet">${l.map(x => `<li>${sesLink(x.s)}<span>${esc(x.t)}</span></li>`).join("")}</ol>` : "";
  const faces = ids => ids.map(id => E.D.npcs.find(n => n.id === id)).filter(Boolean).map(faceChip).join("");
  const facs = ids => ids.map(id => E.D.factions.find(f => f.id === id)).filter(Boolean).map(f => `<a class="fchip" href="#frakciya-${f.id}">${coin(f)}${esc(f.n)}</a>`).join("");
  const chips = (h, s) => s ? `<h3>${h}</h3><div class="fchips">${s}</div>` : "";
  const pin = x => x.mk === undefined ? "" : `<a class="btn" href="#karta-${E.MK[x.mk].m}-${x.mk}">${esc(E.MK[x.mk].n)} на картата</a>`;
  const row = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : "";
  const shell = (x, side, tags, facts, body) => { const b = x.mk !== undefined && E.MK[x.mk].b; return `<button class="x" data-close aria-label="Затвори">✕</button>${b ? `<img class="fban" src="banners/${esc(b)}" width="1200" height="380" alt="">` : ""}<div class="fd${b ? " hasb" : ""}"><aside class="fside">${side}</aside><header class="fhead"><h2 id="cxn">${esc(x.n)}</h2>${tags}</header><div class="ffacts">${facts ? `<dl>${facts}</dl>` : ""}${pin(x)}</div><div class="fbody">${body}</div></div>` };

  const DOS = {
    frakcii: f => { const r = REL[f.r], h = E.D.party.filter(p => f.pc === true ? p.статус === "в групата" : Array.isArray(f.pc) && f.pc.some(n => p.име.startsWith(n.split(" ")[0])));
      return shell(f, crest(f, 1), `<p class="fnick">${esc(f.nick)}</p><p class="ftags"><span class="st rel ${r[2]}">${r[1]}</span></p>`, row("Познати членове", String(f.who.length + h.length || "Няма")) + row("Първа среща", sesLink(f.h[0].s, "Сесия " + f.h[0].s)),
        `<p class="fdesc">${esc(f.d)}</p>${list("Какво знаете", f.know)}${story("Какво стана между вас", f.h)}${chips("Членове, които познавате", h.map(heroChip).join("") + faces(f.who))}`) },
    zaplahi: t => shell(t, plate(t, 1), `<p class="ftags"><span class="st rel ${OUT[t.o][1]}">${OUT[t.o][0]}</span></p>`, row("Вид", esc(t.g)) + row("Срещи", seen(t.ss)),
        `<p class="fdesc">${esc(t.d)}</p><h3>Как завърши</h3><p>${esc(t.end)}</p>${list("Какво научихте", t.know)}${E.Notes.slot(t.id, t.n)}${t.face ? chips("Досие", faces([t.face])) : ""}${t.fx ? chips("Фракция", facs([t.fx])) : ""}${t.art ? `<p class="meta">Картина: ${esc(t.art)}</p>` : ""}`),
    bogove: g => shell(g, coin(g, 1), g.e ? `<p class="fnick">${esc(g.e)}</p>` : "", row("Сфера", esc(g.sf)) + row("Царство", esc(g.realm)) + row("Почитащи", esc(g.folk)) + row("Символ", esc(g.sym)),
        `${g.d ? `<p class="fdesc">${esc(g.d)}</p>` : ""}${story("Във вашата история", g.h) || "<p>Пътят ви още не се е пресичал с тази сила.</p>"}${chips("Свързани лица", faces(g.who))}${chips("Свързани фракции", facs(g.fx))}`)
  };
  const VIEW = {
    frakcii: () => ["Фракции", "Гилдии, култове и дружини, с които пътят ви се е пресякъл.", "", () => Object.keys(REL).map(k => { const l = E.D.factions.filter(f => f.r === k); return l.length ? `<h2 class="hsec">${REL[k][0]} <small>${l.length}</small></h2><hr class="rule"><div class="cxgrid">${l.map(f => `<a class="cxrow" href="#frakciya-${f.id}">${crest(f)}<span><b>${esc(f.n)}</b><small>${esc(f.nick)}</small></span></a>`).join("")}</div>` : "" }).join("")],
    zaplahi: () => ["Заплахи", "Всичко, което се е опитало да ви убие, и какво научихте от него.", `<div class="ffilter"><input id="cxq" type="search" placeholder="Търси чудовище…" autocomplete="off" aria-label="Търси заплаха"><div class="fgroups" id="cxo" aria-label="Изход">${[["", "Всички"], ["на свобода", "Още са там"], ["победени", "Победи"], ["не се знае", "Не се знае"]].map(([k, t]) => `<button data-o="${k}" aria-pressed="${k === st.o}">${t}</button>`).join("")}</div></div>`, () => { const q = norm(st.q.trim()), all = E.D.threats.filter(t => (!st.o || t.o === st.o) && (!q || norm(t.n + " " + t.d).includes(q)));
      return [...new Set(E.D.threats.map(t => t.g))].map((g, i) => { const l = all.filter(t => t.g === g); return l.length ? fold(g, l.length, `<div class="faces">${l.map(t => `<a class="face threat${t.o === "победени" ? " done" : ""}" href="#zaplaha-${t.id}"><div class="pic">${plate(t)}</div><div class="bd"><h3>${esc(t.n)}</h3><span class="st rel ${OUT[t.o][1]}">${OUT[t.o][0]}</span></div></a>`).join("")}</div>`, !i || q || st.o) : "" }).join("") || "<p>Няма такава заплаха.</p>" }],
    bogove: () => ["Богове", "Натисни символ, за да видиш на кого служи. Със звезда са силите, които вече са докоснали историята ви.", "", () => [...new Set(E.D.gods.map(g => g.g))].map(g => { const l = E.D.gods.filter(x => x.g === g); return `<h2 class="hsec">${esc(g)} <small>${l.length}</small></h2><hr class="rule"><div class="cxgods">${l.map(x => `<a class="cxgod" href="#bog-${x.id}">${coin(x)}${x.h.length ? '<i title="Във вашата история">★</i>' : ""}<b>${esc(x.n)}</b><small>${esc(x.sf)}</small></a>`).join("")}</div>` }).join("") + (E.D.godsHow.length ? `<h2 class="hsec">Как се проявяват</h2><hr class="rule"><ul class="fknow cxhow">${E.D.godsHow.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "")],
    narodi: () => ["Народите на Фланаес", "Хората на континента с по две думи за всеки.", "", () => `<div class="cxfolk">${E.D.peoples.map(p => `<section>${coin(p)}<div><h2>${esc(p.n)}</h2><p>${esc(p.t)}</p></div></section>`).join("")}</div>`]
  };
  const items = { frakcii: () => E.D.factions, zaplahi: () => E.D.threats, bogove: () => E.D.gods, narodi: () => [] };
  const api = {
    on: "", tabs,
    match(h) { if (VIEW[h]) return [h, ""]; const i = h.indexOf("-"); return i > 0 && ONE[h.slice(0, i)] ? [ONE[h.slice(0, i)], h.slice(i + 1)] : null },
    show(k, id) {
      const [t, d, tools, body] = VIEW[k](); api.on = k; setTab("faces"); document.title = t + " – Легенди от Грейхоук"; st.q = "";
      view.innerHTML = `<section class="band"><div class="wrap"><div class="pagehead"><h1>${t}</h1><p>${d}</p></div>${tabs(k)}${tools}<div id="cxl"></div><p class="foot">Рисунките са по силуети от <a href="https://game-icons.net" target="_blank" rel="noopener">game-icons.net</a> (Lorc, Delapouite и др., CC BY 3.0).</p></div></section><dialog class="facedlg" id="cxd" aria-labelledby="cxn"></dialog>`;
      const draw = () => { $("cxl").innerHTML = body() }; draw(); scrollTo(0, 0);
      $("cxq")?.addEventListener("input", e => { st.q = e.target.value; draw() });
      $("cxo")?.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; st.o = b.dataset.o; for (const x of $("cxo").children) x.setAttribute("aria-pressed", x === b); draw() });
      const dlg = $("cxd");
      dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close() });
      dlg.addEventListener("close", () => { if (PRE[k] && location.hash.startsWith(`#${PRE[k]}-`)) history.replaceState(null, "", "#" + k) });
      api.open(id);
    },
    open(id) {
      const x = id && items[api.on]().find(y => y.id === id), dlg = $("cxd");
      if (!x) { if (dlg.open) dlg.close(); return }
      dlg.innerHTML = DOS[api.on](x); E.Notes.fill(); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
    },
    // само съдържанието на досието – за прозореца върху хрониката
    html(k, id) { const x = items[k]().find(y => y.id === id); return x ? DOS[k](x) : "" },
    find(t) {
      const out = [], add = (l, kind, k) => { for (const x of l) if (norm(x.n).includes(t)) out.push({ cx: k + (x.id ? "-" + x.id : ""), kind, t: x.n, snip: x.d || x.sf || x.t || "", sc: 26 }) };
      add(E.D.factions, "Фракция", "frakciya"); add(E.D.threats, "Заплаха", "zaplaha"); add(E.D.gods, "Бог", "bog"); add(E.D.peoples, "Народ", "narodi"); return out;
    }
  };
  return api;
};
