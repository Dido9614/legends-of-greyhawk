// Кинематографичният рекап и мрежата на връзките.
{
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- рекап: цял екран, бавно приближаване, жар и мъгла, текст изречение по изречение ----------
window.openRecap = function (D, n) {
  const s = D.sessions.find(x => x.s.n === n) || D.sessions[0];
  const lines = s.s.recap.split(/(?<=[.!?…])\s+(?=[А-ЯA-Z„"])/).filter(Boolean);
  const el = document.createElement("div"); el.className = "cine"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Рекап на сесия " + s.s.n);
  el.innerHTML = `<div class="bg" style="background-image:url('${esc(s.s.img || "")}')"></div><div class="mist"></div><canvas></canvas><div class="fog"></div>
   <div class="bar"><span><button data-a="prev">‹</button> <button data-a="play">Пауза</button> <button data-a="next">›</button></span><span>${D.music?.рекап ? '<button data-a="music">♪ Музика</button> ' : ""}<button data-a="close">Затвори ✕</button></span></div>
   <div class="txt"><div class="kick">Досега в „Легендите на Грейхоук“</div><h2>${esc(s.s.name)}</h2><p class="out"></p></div><div class="dots">${lines.map(() => "<i></i>").join("")}</div>`;
  document.body.appendChild(el); document.documentElement.style.overflow = "hidden";
  const p = el.querySelector(".txt p"), h2 = el.querySelector(".txt h2"), kick = el.querySelector(".kick"), dots = [...el.querySelectorAll(".dots i")];
  let i = -1, timer = 0, playing = true, audio = null;
  const show = k => {
    i = Math.max(0, Math.min(lines.length - 1, k)); clearTimeout(timer);
    p.classList.add("out"); kick.style.opacity = h2.style.opacity = i === 0 ? 1 : .0;
    setTimeout(() => { p.textContent = lines[i]; p.classList.remove("out") }, 450);
    dots.forEach((d, j) => d.classList.toggle("on", j === i));
    if (playing) timer = setTimeout(() => i < lines.length - 1 ? show(i + 1) : end(), Math.max(4500, lines[i].length * 62));
  };
  // музиката тръгва сама с рекапа (mp3); бутонът я спира и пуска, а при скрита страница млъква
  const yt = /youtu/.test(D.music?.рекап || ""), mb = el.querySelector("[data-a=music]");
  const play = () => audio.play().catch(() => {});
  let resume = false;
  const vis = () => { if (!audio) return; if (document.hidden) { resume = !audio.paused; audio.pause() } else if (resume) play() };
  if (mb && !yt) {
    audio = new Audio(D.music.рекап); audio.loop = true; audio.volume = .5;
    const mark = () => { mb.classList.toggle("on", !audio.paused); mb.setAttribute("aria-pressed", !audio.paused) };
    audio.addEventListener("play", mark); audio.addEventListener("pause", mark); mark();
    document.addEventListener("visibilitychange", vis); play();
  }
  const end = () => { kick.textContent = "Следва…"; h2.style.opacity = 1; h2.textContent = "Сесия " + (s.s.n + 1); p.classList.add("out") };
  const close = () => { clearTimeout(timer); cancelAnimationFrame(raf); audio?.pause(); document.removeEventListener("visibilitychange", vis); document.getElementById("tune")?.remove(); el.remove(); document.documentElement.style.overflow = ""; removeEventListener("keydown", key) };
  el.querySelector(".bar").addEventListener("click", e => {
    const a = e.target.closest("button")?.dataset.a; if (!a) return;
    if (a === "close") close();
    if (a === "next") show(i + 1);
    if (a === "prev") show(i - 1);
    if (a === "play") { playing = !playing; e.target.textContent = playing ? "Пауза" : "Пусни"; playing ? show(i) : clearTimeout(timer) }
    if (a === "music") { if (yt) { const tb = document.getElementById("tune"); tb ? tb.remove() : window.playTune(D.music.рекап, "Рекап") } else audio.paused ? play() : audio.pause() }
  });
  const key = e => { if (e.key === "Escape") close(); if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); show(i + 1) } if (e.key === "ArrowLeft") show(i - 1) };
  addEventListener("keydown", key);
  // жар: малко светещи искри, които се издигат
  const cv = el.querySelector("canvas"), cx = cv.getContext("2d"), reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const N = reduce ? 0 : 70, sp = [];
  const size = () => { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio };
  size(); addEventListener("resize", size, { once: true });
  for (let k = 0; k < N; k++) sp.push({ x: Math.random(), y: Math.random(), v: .0006 + Math.random() * .0016, r: .6 + Math.random() * 2.2, w: Math.random() * 6.28, a: .3 + Math.random() * .7 });
  let raf = 0;
  const tick = () => {
    cx.clearRect(0, 0, cv.width, cv.height);
    for (const q of sp) {
      q.y -= q.v; q.w += .02; if (q.y < -.05) { q.y = 1.05; q.x = Math.random() }
      const x = (q.x + Math.sin(q.w) * .01) * cv.width, y = q.y * cv.height, r = q.r * devicePixelRatio;
      cx.fillStyle = `rgba(255,${150 + (q.r * 30 | 0)},70,${q.a * (0.4 + 0.6 * Math.sin(q.w * 2) ** 2)})`;
      cx.beginPath(); cx.arc(x, y, r, 0, 6.283); cx.fill();
    }
    raf = requestAnimationFrame(tick);
  };
  if (N) tick();
  setTimeout(() => show(0), 1600);
};

// ---------- мрежа на връзките (d3-force) ----------
let d3p = null;
const loadD3 = () => d3p ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "d3.js?v=" + (window.BUILD || ""); s.onload = ok; s.onerror = () => no(new Error("d3")); document.head.appendChild(s) });
window.buildWeb = async function (D, view, h) {
  view.innerHTML = `<div class="webv"><div id="wsvg"><p class="loading">Подреждам нишките…</p></div><aside class="webside" id="wside"></aside></div>`;
  try { await loadD3() } catch { document.getElementById("wsvg").innerHTML = `<p class="loading">Не успях да заредя мрежата. Провери връзката с интернет.</p>`; return }
  const wrap = document.getElementById("wsvg"), side = document.getElementById("wside"); if (!wrap) return;
  // същите групи като в „Лица“; героите от групата са в средата
  const GROUPS = [["Спътници", "gold"], ["Съюзници", "green"], ["Познати", "blue"], ["Съмнителни", "violet"], ["Врагове", "red"]], tint = Object.fromEntries(GROUPS);
  const nodes = [], links = [], by = new Map();
  for (const x of D.party.filter(x => x.статус === "в групата")) { const d = { id: x.име, party: true, img: x.img, hero: x, href: "geroi-" + x.id, r: 30 }; nodes.push(d); by.set(x.име, d) }
  for (const n of D.npcs) if (tint[n.g] && !by.has(n.n)) { const d = { id: n.n, npc: n, g: n.g, img: n.img, href: "lice-" + n.id, r: 24 }; nodes.push(d); by.set(n.n, d); by.set("#" + n.id, d) }
  const add = (a, b) => { if (a && b && a !== b && !links.some(l => l.source === a && l.target === b || l.source === b && l.target === a)) links.push({ source: a, target: b }) };
  for (const d of nodes) if (d.npc) { for (const x of d.npc.f?.герои || []) add(d, by.get(x)); for (const id of d.npc.rel || []) add(d, by.get("#" + id)) }
  const nbr = d => links.filter(l => l.source === d || l.target === d).map(l => l.source === d ? l.target : l.source);

  const groups = GROUPS.map(g => g[0]).filter(g => nodes.some(n => n.g === g)), size = g => nodes.filter(n => n.g === g).length, rad = n => 52 * Math.sqrt(n) * 1.08 + 30;
  const tall = wrap.clientHeight > wrap.clientWidth, ctr = {}, RP = rad(nodes.filter(n => n.party).length);
  groups.forEach((g, i) => { const a = -Math.PI / 2 + i / groups.length * 2 * Math.PI, q = RP + rad(size(g)) + 90; ctr[g] = { x: Math.cos(a) * q * (tall ? 1 : 1.25), y: Math.sin(a) * q * (tall ? 1.2 : 1.02) } });
  const home = d => d.party ? { x: 0, y: 0 } : ctr[d.g];
  nodes.forEach((d, i) => { const c = home(d); d.x = c.x + Math.cos(i * 2.4) * 40; d.y = c.y + Math.sin(i * 2.4) * 40 });
  const sim = d3.forceSimulation(nodes).force("collide", d3.forceCollide().radius(d => d.r + 28).strength(.95)).force("x", d3.forceX(d => home(d).x).strength(.14)).force("y", d3.forceY(d => home(d).y).strength(.14)).stop();
  for (let i = 0; i < 260; i++) sim.tick();

  wrap.innerHTML = "";
  const svg = d3.select(wrap).append("svg").attr("role", "img").attr("aria-label", "Мрежа на връзките"), defs = svg.append("defs");
  nodes.forEach((d, i) => { if (d.img) defs.append("pattern").attr("id", "im-" + i).attr("width", 1).attr("height", 1).attr("patternContentUnits", "objectBoundingBox").append("image").attr("href", mini(d.img)).attr("width", 1).attr("height", 1.25).attr("preserveAspectRatio", "xMidYMin slice") });
  const g = svg.append("g"), hulls = g.append("g");
  const hull = hulls.selectAll("g").data(groups).join("g").attr("class", gg => "hull t-" + tint[gg]); hull.append("circle"); hull.append("text").attr("text-anchor", "middle").text(gg => `${gg} · ${size(gg)}`);
  const ring = hulls.append("circle").attr("class", "pring");
  const link = g.append("g").selectAll("line").data(links).join("line").attr("class", "link");
  const node = g.append("g").selectAll("g").data(nodes).join("g").attr("class", d => "node" + (d.party ? " party" : " t-" + tint[d.g]) + (d.npc?.st === "мъртъв" ? " dead" : ""));
  node.append("circle").attr("r", d => d.r).style("fill", (d, i) => d.img ? `url(#im-${i})` : null);
  node.append("text").attr("text-anchor", "middle").attr("dy", d => d.r + 16).text(d => d.id);
  // Посочената група се огражда в отделна картинка отгоре. Ако се менеше самият кръг, браузърът прерисуваше всички портрети в него и мрежата премигваше.
  const top2 = d3.select(wrap).append("svg").attr("class", "hov").attr("aria-hidden", "true"), tg = top2.append("g"), halo = tg.append("circle"); let hov = null;
  const point = gg => { if (ego) gg = null; hov = gg; halo.attr("class", gg ? "on t-" + tint[gg] : null); if (gg) { const c = hull.filter(x => x === gg).select("circle"); for (const a of ["cx", "cy", "r"]) halo.attr(a, c.attr(a)) } };
  let ego = null; const at = d => ego && ego.get(d) || d; // избраното лице е в средата, свързаните – в кръг около него
  const round = ns => { const x = d3.mean(ns, n => n.x), y = d3.mean(ns, n => n.y); return { x, y, r: d3.max(ns, n => Math.hypot(n.x - x, n.y - y) + n.r) + 30 } };
  const draw = () => {
    hull.each(function (gg) { const c = round(nodes.filter(n => n.g === gg)), s = d3.select(this); s.select("circle").attr("cx", c.x).attr("cy", c.y).attr("r", c.r); s.select("text").attr("x", c.x).attr("y", c.y - c.r).attr("dy", "-.45em") });
    const p = round(nodes.filter(n => n.party)); ring.attr("cx", p.x).attr("cy", p.y).attr("r", p.r);
    link.attr("x1", d => at(d.source).x).attr("y1", d => at(d.source).y).attr("x2", d => at(d.target).x).attr("y2", d => at(d.target).y); node.attr("transform", d => `translate(${at(d).x},${at(d).y})`);
    svg.classed("ego", !!ego); if (hov) point(hov);
  };
  draw(); sim.on("tick", draw);

  // мащаб: отдалече се четат кръговете, отблизо – имената
  let vw = 1000, k = 1;
  const scale = () => { const u = vw / (wrap.clientWidth || 800) / k; svg.style("--u", u.toFixed(3)).classed("far", u > 1.7).classed("vfar", u > 2.8) };
  const top = () => { if (matchMedia("(max-width:860px)").matches) scrollTo({ top: 0, behavior: "smooth" }) }; // на телефон картината е над списъка
  const zoom = d3.zoom().scaleExtent([.5, 8]).on("zoom", e => { g.attr("transform", e.transform); tg.attr("transform", e.transform); k = e.transform.k; scale() });
  svg.call(zoom).on("dblclick.zoom", null);
  const fit = (ns, pad = 70) => {
    const x0 = Math.min(...ns.map(n => n.x - n.r)) - pad, x1 = Math.max(...ns.map(n => n.x + n.r)) + pad, y0 = Math.min(...ns.map(n => n.y - n.r)) - pad - 20, y1 = Math.max(...ns.map(n => n.y + n.r)) + pad;
    const A = (wrap.clientWidth || 800) / (wrap.clientHeight || 600), W = Math.max(x1 - x0, (y1 - y0) * A, 420), H = W / A;
    svg.call(zoom.transform, d3.zoomIdentity).attr("viewBox", [(x0 + x1 - W) / 2, (y0 + y1 - H) / 2, W, H]); top2.attr("viewBox", svg.attr("viewBox")); vw = W; k = 1; scale();
  };
  const all = () => {
    ego = null; draw();
    node.classed("dim", false).classed("sel", false); link.classed("dim", false).classed("hot", false); hull.classed("dim", false); fit(nodes);
    side.innerHTML = `<h2>Връзки</h2><p>В средата са героите, а около тях – всички лица, подредени по това какви са ви. Натисни кръг или лице, за да видиш кой с кого е свързан.</p><div class="legend">${groups.map(gg => `<button data-g="${esc(gg)}"><i class="t-${tint[gg]}"></i>${esc(gg)} <small>${size(gg)}</small></button>`).join("")}</div>`;
  };
  const back = `<p><button class="btn" data-all>← Цялата мрежа</button></p>`;
  const btn = d => `<button class="fchip" data-n="${esc(d.id)}">${d.img ? `<img src="${esc(mini(d.img))}" alt="" loading="lazy" decoding="async">` : ""}${esc(d.id)}</button>`;
  const showGroup = gg => {
    ego = null; draw();
    const ns = nodes.filter(n => n.g === gg); node.classed("dim", x => x.g !== gg && !x.party).classed("sel", false); hull.classed("dim", x => x !== gg); link.classed("dim", l => l.source.g !== gg && l.target.g !== gg).classed("hot", false); fit(ns, 85);
    side.innerHTML = `<h2>${esc(gg)}</h2>${back}<div class="fchips">${ns.map(btn).join("")}</div>`; side.scrollTop = 0; top();
  };
  const showNode = d => {
    const nb = nbr(d), S = new Set([d, ...nb]), n = d.npc, x = d.hero;
    node.classed("dim", y => !S.has(y)).classed("sel", y => y === d); link.classed("dim", l => l.source !== d && l.target !== d).classed("hot", l => l.source === d || l.target === d); 
    const o = GROUPS.map(y => y[0]), rn = [...nb].sort((a, b) => o.indexOf(a.g) - o.indexOf(b.g)), A = (wrap.clientWidth || 800) / (wrap.clientHeight || 600), rr = Math.max(150, rn.length * 118 / 2 / Math.PI);
    ego = new Map([[d, { x: 0, y: 0, r: d.r }]]); rn.forEach((y, i) => { const a = -Math.PI / 2 + i / rn.length * 2 * Math.PI; ego.set(y, { x: Math.cos(a) * rr * Math.max(1, Math.min(1.5, A)), y: Math.sin(a) * rr, r: y.r }) });
    draw(); fit([...ego.values()], 55);
    const tie = GROUPS.map(([gg]) => [gg, nb.filter(y => y.g === gg)]).filter(y => y[1].length), her = nb.filter(y => y.party);
    side.innerHTML = `<div class="whoh">${d.img ? `<img src="${esc(d.img)}" alt="">` : ""}<div><h2>${esc(d.id)}</h2><p class="meta">${n ? esc([n.rl, n.sl].filter(Boolean).join(" · ")) : esc([x.раса, x.клас, x.ниво ? x.ниво + " ниво" : ""].filter(Boolean).join(" · "))}</p></div></div>${n ? `<p>${esc(n.d)}</p>` : ""}<p><a class="btn red" href="#${d.href}">${n ? "Отвори досието" : "Към героя"}</a> <button class="btn" data-all>← Цялата мрежа</button></p>
     ${her.length ? `<h3>Герои</h3><div class="fchips">${her.map(btn).join("")}</div>` : ""}${tie.map(([gg, l]) => `<h3>${esc(gg)}</h3><div class="fchips">${l.map(btn).join("")}</div>`).join("")}${nb.length ? "" : `<p class="meta">Още не е свързан с друго лице от историята.</p>`}`; side.scrollTop = 0; top();
  };
  node.call(d3.drag().clickDistance(6).on("start", e => { if (!e.active) sim.alpha(.3).alphaTarget(.15).restart() }).on("drag", (e, d) => { if (ego) return; d.fx = e.x; d.fy = e.y }).on("end", (e, d) => { if (!e.active) sim.alphaTarget(0); d.fx = d.fy = null }));
  node.on("click", (e, d) => { e.stopPropagation(); showNode(d) }); hull.on("click", (e, gg) => { e.stopPropagation(); showGroup(gg) }); svg.on("click", all);
  svg.on("pointermove", e => { if (e.pointerType !== "mouse") return; const el = e.target.closest?.(".hull,.node"), d = el && d3.select(el).datum(), gg = d ? d.g || (typeof d === "string" ? d : null) : null; if (gg !== hov) point(gg) }).on("pointerleave", () => point(null));
  side.onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.g) showGroup(b.dataset.g); else if (b.dataset.n) showNode(by.get(b.dataset.n)); else if ("all" in b.dataset) all() };
  all();
};
}
