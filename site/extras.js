// Кинематографичният рекап и мрежата на връзките.
{
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- рекап: цял екран, бавно приближаване, жар и мъгла, текст изречение по изречение ----------
window.openRecap = function (D, n) {
  const s = D.sessions.find(x => x.s.n === n) || D.sessions[0];
  const lines = s.s.recap.split(/(?<=[.!?…])\s+(?=[А-ЯA-Z„"])/).filter(Boolean);
  const el = document.createElement("div"); el.className = "cine"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Рекап на сесия " + s.s.n);
  el.innerHTML = `<div class="bg" style="background-image:url('${esc(s.s.img || "")}')"></div><div class="mist"></div><canvas></canvas><div class="fog"></div>
   <div class="bar"><span><button data-a="prev">‹</button> <button data-a="play">Пауза</button> <button data-a="next">›</button></span><span>${D.music?.рекап ? '<button data-a="music">Музика</button> ' : ""}<button data-a="close">Затвори ✕</button></span></div>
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
  const end = () => { kick.textContent = "Следва…"; h2.style.opacity = 1; h2.textContent = "Сесия " + (s.s.n + 1); p.classList.add("out") };
  const close = () => { clearTimeout(timer); cancelAnimationFrame(raf); audio?.pause(); el.remove(); document.documentElement.style.overflow = ""; removeEventListener("keydown", key) };
  el.querySelector(".bar").addEventListener("click", e => {
    const a = e.target.closest("button")?.dataset.a; if (!a) return;
    if (a === "close") close();
    if (a === "next") show(i + 1);
    if (a === "prev") show(i - 1);
    if (a === "play") { playing = !playing; e.target.textContent = playing ? "Пауза" : "Пусни"; playing ? show(i) : clearTimeout(timer) }
    if (a === "music") { if (!audio) { audio = new Audio(D.music.рекап); audio.loop = true; audio.volume = .5 } audio.paused ? audio.play().catch(() => {}) : audio.pause() }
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
const loadD3 = () => d3p ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/d3/7.9.0/d3.min.js"; s.onload = ok; s.onerror = () => no(new Error("d3")); document.head.appendChild(s) });
window.buildWeb = async function (D, view, h) {
  view.innerHTML = `<div class="webv"><div id="wsvg"><p class="loading">Подреждам нишките…</p></div><aside class="webside" id="wside"></aside></div>`;
  try { await loadD3() } catch { document.getElementById("wsvg").innerHTML = `<p class="loading">Не успях да заредя мрежата. Провери връзката с интернет.</p>`; return }
  if (!document.getElementById("wsvg")) return;
  const party = D.party.filter(x => x.статус !== "бивш");
  const groups = [...new Set(D.npcs.map(n => n.g))];
  const palette = ["#58180d", "#2f5a3a", "#1f4f6a", "#8a5a10", "#4b2a6b", "#6a4a2a", "#3a5a5a", "#7a3b3b", "#2b4fb3", "#5b4a3a"];
  const col = g => palette[groups.indexOf(g) % palette.length];
  const nodes = [], links = [], byName = new Map();
  for (const x of party) { const nd = { id: x.име, party: true, img: x.img, hero: x }; nodes.push(nd); byName.set(x.име, nd) }
  for (const n of D.npcs) if (!byName.has(n.n)) { const nd = { id: n.n, npc: n, g: n.g }; nodes.push(nd); byName.set(n.n, nd) }
  const short = s => s.split(/\s+/)[0].slice(0, 5);
  const add = (a, b) => { if (a !== b && !links.some(l => l.source === a && l.target === b || l.source === b && l.target === a)) links.push({ source: a, target: b }) };
  for (const nd of nodes) if (nd.npc) {
    const d = nd.npc.d; let any = false;
    for (const x of party) if (d.includes(short(x.име))) { add(nd.id, x.име); any = true }
    for (const o of D.npcs) if (o.n !== nd.id && o.n.length > 3 && d.includes(o.n.split(/\s+/)[0])) { add(nd.id, o.n); any = true }
    if (!any && /груп|герои/.test(d)) for (const x of party.filter(x => x.статус === "в групата")) add(nd.id, x.име);
    if (!any && !/груп|герои/.test(d)) add(nd.id, party[0].име);
  }
  for (let a = 0; a < party.length; a++) for (let b = a + 1; b < party.length; b++) if (party[a].статус === "в групата" && party[b].статус === "в групата") add(party[a].име, party[b].име);
  const wrap = document.getElementById("wsvg"); wrap.innerHTML = "";
  const W = wrap.clientWidth || 800, H = wrap.clientHeight || 600;
  const svg = d3.select(wrap).append("svg").attr("viewBox", [-W / 2, -H / 2, W, H]).attr("aria-label", "Мрежа на връзките");
  const defs = svg.append("defs");
  for (const nd of nodes) if (nd.img || nd.npc?.img) defs.append("pattern").attr("id", "im-" + nodes.indexOf(nd)).attr("width", 1).attr("height", 1).attr("patternContentUnits", "objectBoundingBox").append("image").attr("href", nd.img || nd.npc.img).attr("width", 1).attr("height", 1).attr("preserveAspectRatio", "xMidYMid slice");
  const g = svg.append("g");
  svg.call(d3.zoom().scaleExtent([.3, 3]).on("zoom", e => g.attr("transform", e.transform)));
  const link = g.append("g").selectAll("line").data(links).join("line").attr("class", "link");
  const R = d => d.party ? 30 : (d.npc.img ? 20 : 9);
  const node = g.append("g").selectAll("g").data(nodes).join("g").attr("class", d => "node" + (d.party ? " party" : "")).style("cursor", "pointer");
  node.append("circle").attr("r", R).attr("fill", d => (d.img || d.npc?.img) ? `url(#im-${nodes.indexOf(d)})` : col(d.g))
    .attr("stroke", d => d.party ? "#c9ad6a" : d.npc?.st === "мъртъв" ? "#3a2f22" : d.npc?.st === "не се знае" ? "#8a6d2a" : col(d.g)).attr("stroke-width", d => d.party ? 4 : 3)
    .attr("stroke-dasharray", d => d.npc?.st === "мъртъв" ? "3 3" : null).style("filter", d => d.npc?.st === "мъртъв" ? "grayscale(1)" : null);
  node.append("text").attr("text-anchor", "middle").attr("dy", d => R(d) + 15).text(d => d.id);
  const sim = d3.forceSimulation(nodes).force("link", d3.forceLink(links).id(d => d.id).distance(d => d.source.party && d.target.party ? 140 : 105).strength(.3))
    .force("charge", d3.forceManyBody().strength(d => d.party ? -600 : -240)).force("collide", d3.forceCollide().radius(d => R(d) + 20)).force("x", d3.forceX().strength(.04)).force("y", d3.forceY().strength(.06))
    .on("end", () => { const xs = nodes.map(n => n.x), ys = nodes.map(n => n.y), x0 = Math.min(...xs) - 70, y0 = Math.min(...ys) - 50, x1 = Math.max(...xs) + 70, y1 = Math.max(...ys) + 60; svg.transition().duration(700).attr("viewBox", [x0, y0, x1 - x0, y1 - y0]) }).on("tick", () => { link.attr("x1", d => d.source.x).attr("y1", d => d.source.y).attr("x2", d => d.target.x).attr("y2", d => d.target.y); node.attr("transform", d => `translate(${d.x},${d.y})`) });
  node.call(d3.drag().on("start", (e, d) => { if (!e.active) sim.alphaTarget(.2).restart(); d.fx = d.x; d.fy = d.y }).on("drag", (e, d) => { d.fx = e.x; d.fy = e.y }).on("end", (e, d) => { if (!e.active) sim.alphaTarget(0); d.fx = d.fy = null }));
  const side = document.getElementById("wside");
  const intro = () => { side.innerHTML = `<h2>Мрежа на връзките</h2><p>Кой кого познава, кому дължите и кой ви дължи. Натисни лице, за да видиш връзките му. Влачи и приближавай с колелцето или с пръсти.</p><div class="legend">${groups.map(gg => `<span><i style="background:${col(gg)}"></i>${esc(gg)}</span>`).join("")}</div><p class="meta">Пунктирана сива рамка – мъртъв. Златиста – не се знае.</p>`; node.classed("dim", false); link.classed("dim", false).classed("hot", false) };
  intro();
  node.on("click", (e, d) => {
    e.stopPropagation();
    const nb = new Set([d.id]); links.forEach(l => { if (l.source.id === d.id) nb.add(l.target.id); if (l.target.id === d.id) nb.add(l.source.id) });
    node.classed("dim", x => !nb.has(x.id)); link.classed("dim", l => l.source.id !== d.id && l.target.id !== d.id).classed("hot", l => l.source.id === d.id || l.target.id === d.id);
    if (d.party) { const x = d.hero; side.innerHTML = `<div class="who">${x.img ? `<img src="${esc(x.img)}" alt="">` : ""}<h2>${esc(x.име)}</h2><p class="meta">${esc([x.раса, x.клас, x.ниво ? "ниво " + x.ниво : ""].filter(Boolean).join(" · "))}</p><p><a class="btn red" href="#geroi-${x.id}">Към залата на героите →</a></p><p class="meta">Връзки: ${nb.size - 1}</p><p><button class="btn" id="wback">← Цялата мрежа</button></p></div>` }
    else { const n = d.npc; side.innerHTML = `<div class="who">${n.img ? `<img src="${esc(n.img)}" alt="">` : ""}<h2>${esc(n.n)}</h2>${n.st ? `<span class="st ${n.st.replace(/ /g, "-")}">${esc(n.st)}</span> ` : ""}<span class="meta">${esc(n.g)}${n.s ? " · от " : ""}</span>${n.s ? h.sesLink(n.s, "сесия " + n.s) : ""}<p style="font-size:18px">${esc(n.d)}</p><p><button class="btn" id="wback">← Цялата мрежа</button></p></div>` }
    document.getElementById("wback").onclick = intro;
  });
  svg.on("click", intro);
};
}
