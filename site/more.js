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
    E.hidePop(); peek.innerHTML = html;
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

  // ---------- „Още“ ----------
  let ask = null;
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e });
  const installed = () => matchMedia("(display-mode:standalone)").matches || navigator.standalone;
  const LINKS = [["propusnah", "hourglass", "Какво пропуснах"], ["geroite", "crossed-swords", "Героите"], ["zadachi", "scroll-unfurled", "Задачи"], ["frakcii", "shield-reflect", "Фракции"], ["zaplahi", "dragon-head", "Заплахи"], ["bogove", "sun", "Богове"], ["sluhove", "conversation", "Слухове"], ["trofei", "trophy", "Трофеи"], ["chisla", "abacus", "В числа"], ["letopis", "calendar", "Летопис"], ["vrazki", "spider-web", "Връзки"], ["p-kampaniyata", "bookshelf", "Уики"]];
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
    setTab("chron"); document.title = "Какво пропуснах – Legends of Greyhawk";
    const inn = s => s >= from && s <= last, ses = D.sessions.filter(s => inn(s.s.n)).reverse(), one = from === last;
    const faces = D.npcs.filter(n => n.ss.length && inn(n.ss[0]) && !D.party.some(h => h.име === n.n && h.статус === "в групата"));
    const thr = D.threats.filter(t => inn(t.ss[0])), fac = D.factions.filter(f => f.h.some(x => inn(x.s))), seen = new Set();
    const pl = E.MK.map((m, i) => [m, i]).filter(([m]) => m.v && inn(m.v[0]) && !seen.has(m.n) && seen.add(m.n));
    const qs = ses.flatMap(s => s.s.ask.map(t => [s.s.n, t])), tr = D.trophies.filter(t => inn(t.s)), lost = D.stats.lost.filter(x => inn(x.s));
    const sec = (t, n, h) => n ? `<h2 class="hsec">${t} <small>${n}</small></h2><hr class="rule">${h}` : "";
    const opt = [1, 2, 3, 5].filter(k => k <= last);
    view.innerHTML = `<section class="band"><div class="wrap"><div class="pagehead"><h1>Какво пропуснах?</h1><p>${one ? `Всичко ново от последната игра, сесия ${last}.` : `Всичко ново от сесия ${from} до сесия ${last}.`}</p></div>
     <div class="fgroups miss-n" aria-label="Колко сесии">${opt.map(k => `<a href="#propusnah-${last - k + 1}"${last - k + 1 === from ? ' aria-current="true"' : ""}>${k === 1 ? "Последната" : "Последните " + k}</a>`).join("")}</div>
     ${ses.map(s => `<article class="miss-s"><a class="pic" href="#p-${s.id}">${s.s.img ? `<img src="${esc(s.s.img)}" alt="" loading="lazy">` : ""}</a><div><p class="meta"><b>Сесия ${s.s.n}</b> · ${esc(s.s.played)}</p><h2><a href="#p-${s.id}">${esc(s.s.name)}</a></h2><p>${esc(s.s.recap)}</p><p><button class="btn red" data-recap="${s.s.n}">▶ Пусни рекапа</button> <a class="btn" href="#p-${s.id}">Цялата история</a></p></div></article>`).join("")}
     ${sec("Не оцеляха", lost.length, `<div class="fchips">${lost.map(x => `<a class="fchip" href="#${x.h}">${x.img ? `<img src="${esc(x.img)}" alt="" loading="lazy">` : ""}${esc(x.n)}</a>`).join("")}</div>`)}
     ${sec("Какво остана отворено", qs.length, `<ul class="fknow miss-q">${qs.map(([n, t]) => `<li>${esc(t)}${one ? "" : ` <span class="meta">(С${n})</span>`}</li>`).join("")}</ul><p><a href="#zadachi">Всички задачи и следи →</a></p>`)}
     ${sec("Нови лица", faces.length, `<div class="faces">${faces.sort((a, b) => !a.img - !b.img).map(faceCard).join("")}</div>`)}
     ${sec("Нови заплахи", thr.length, `<div class="fchips">${thr.map(t => `<a class="fchip" href="#zaplaha-${t.id}">${t.img ? `<img src="${esc(t.img)}" alt="" loading="lazy">` : ""}${esc(t.n)}</a>`).join("")}</div>`)}
     ${sec("Раздвижени фракции", fac.length, `<ul class="fknow miss-q">${fac.map(f => `<li><a href="#frakciya-${f.id}"><b>${esc(f.n)}:</b></a> ${esc(f.h.filter(x => inn(x.s)).map(x => x.t).join(" "))}</li>`).join("")}</ul>`)}
     ${sec("Нови места", pl.length, `<div class="chips">${pl.map(([m, i]) => `<a class="wl-chip" href="#karta-${m.m}-${i}">${esc(m.n)}</a>`).join("")}</div>`)}
     ${sec("Трофеи", tr.length, `<div class="trophies">${tr.map(t => `<div class="troph"><div class="ic" aria-hidden="true">${esc(t.i)}</div><b>${esc(t.t)}</b><small>${esc(t.w)}</small></div>`).join("")}</div>`)}
    </div></section>`;
    scrollTo(0, 0);
  }

  // ---------- кампанията в числа ----------
  function stats() {
    const D = E.D, S = D.stats, places = new Set(E.MK.filter(m => m.v).map(m => m.n)).size, met = D.npcs.filter(n => n.f && !n.f.чут).length;
    setTab("board"); document.title = "Кампанията в числа – Legends of Greyhawk";
    const num = [[D.sessions.length, "изиграни сесии", "hronika"], [met, "срещнати лица", "lica"], [places, "посетени места", "karta"], [D.threats.length, "вида заплахи", "zaplahi"], [D.threats.filter(t => t.o === "победени").length, "от тях победени", "zaplahi"], [D.trophies.length, "трофея", "trofei"]];
    const img = x => x.img ? `<img src="${esc(x.img)}" alt="" loading="lazy">` : "";
    view.innerHTML = `<section class="band"><div class="wrap"><div class="pagehead"><h1>Кампанията в числа</h1><p>Приблизително, по записаното в хрониката от първата сесия досега.</p></div><nav class="subtabs cxtabs" aria-label="Табло">${E.board().map(([k, t]) => `<a href="#${k}"${k === "chisla" ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
     <div class="nums">${num.map(([n, t, h]) => `<a href="#${h}"><b>${n}</b><span>${t}</span></a>`).join("")}</div>
     <h2 class="hsec">Кой нанася последния удар <small>приблизително</small></h2><hr class="rule"><ol class="blows">${S.blows.map(b => `<li><a class="bw" href="#${b.h}">${img(b)}</a><div><h3>${esc(b.n)} <small>${b.l.length}</small></h3><p>${b.l.map(x => `${esc(x.t)} <span class="meta">(${sesLink(x.s, "С" + x.s)})</span>`).join(" · ")}</p></div></li>`).join("")}</ol>
     <h2 class="hsec">Най-споменавани в хрониката <small>приблизително</small></h2><hr class="rule"><ol class="said">${S.said.map(x => `<li><a class="bw" href="#${x.h}">${img(x)}</a><b>${esc(x.n)}</b><span>${x.c} пъти</span></li>`).join("")}</ol>
     <h2 class="hsec">За спомен</h2><hr class="rule"><div class="recs">${S.rec.map(r => `<section><h3>${esc(r.t)}</h3><p>${esc(r.d)}</p><p class="meta">${sesLink(r.s, "Сесия " + r.s)}</p></section>`).join("")}</div>
     <h2 class="hsec">Другари, които не оцеляха <small>${S.lost.length}</small></h2><hr class="rule"><div class="fchips">${S.lost.map(x => `<a class="fchip" href="#${x.h}">${img(x)}${esc(x.n)} · С${x.s}</a>`).join("")}</div>
     </div></section>`;
    scrollTo(0, 0);
  }

  // ---------- приложение: работи и при слаб интернет ----------
  if ("serviceWorker" in navigator && isSecureContext) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  return { init() { document.body.classList.add("ready") }, moved, missed, stats };
};
