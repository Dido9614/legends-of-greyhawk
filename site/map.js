// Атлас: карта от плочки с приближаване, влачене, щифтове и начертан път.
// createAtlas(елемент, {tiles, maps, onPin}) → {setMap, flyTo, setPins, setRoute, fit, view, cur, destroy}
window.createAtlas = function (root, opt) {
  const TL = opt.tiles, MAPS = opt.maps;
  root.classList.add("atlas");
  root.insertAdjacentHTML("afterbegin", `<div class="layer"></div><svg class="route"></svg><div class="pins"></div><div class="labels"></div><div class="tip" hidden></div>`);
  const layer = root.querySelector(".layer"), pinsEl = root.querySelector(".pins"), labEl = root.querySelector(".labels"), svg = root.querySelector("svg.route"), tip = root.querySelector(".tip");
  const A = { cur: null, view: { k: 1, x: 0, y: 0 }, pins: [], route: [], now: null, sel: null, fog: {} };
  let cache = new Map(), want = [], L = 0, raf = 0, anim = 0;
  const T = () => TL.maps[A.cur];

  function tile(l, j, i) {
    const lv = T().levels[l], key = A.cur + "/" + l + "/" + j + "-" + i;
    let im = cache.get(key);
    if (!im) {
      im = new Image(); im.alt = ""; im.decoding = "async"; im._L = l;
      im.onload = im.onerror = () => { im._ok = 1; tidy() };
      im.src = `t/${A.cur}/${l}/${j}-${i}.webp`;
      const u = TL.T / lv.p;
      im.style.cssText = `left:${i * u}px;top:${j * u}px;width:${Math.min(TL.T, lv.w - i * TL.T) / lv.p + .5}px;height:${Math.min(TL.T, lv.h - j * TL.T) / lv.p + .5}px;z-index:${20 - l}`;
      layer.appendChild(im); cache.set(key, im);
    }
    return im;
  }
  function tiles() {
    const t = T(), top = t.levels.length - 1, need = A.view.k * (devicePixelRatio || 1), v = A.view;
    L = 0; for (let l = 0; l <= top; l++) if (t.levels[l].p >= need * .9) L = l;
    const x0 = -v.x / v.k, y0 = -v.y / v.k, x1 = x0 + root.clientWidth / v.k, y1 = y0 + root.clientHeight / v.k;
    for (let j = 0; j < t.levels[top].r; j++) for (let i = 0; i < t.levels[top].c; i++) tile(top, j, i);
    const lv = t.levels[L], u = TL.T / lv.p; want = [];
    if (L !== top) for (let j = Math.max(0, Math.floor(y0 / u)); j <= Math.min(lv.r - 1, Math.floor(y1 / u)); j++) for (let i = Math.max(0, Math.floor(x0 / u)); i <= Math.min(lv.c - 1, Math.floor(x1 / u)); i++) want.push(tile(L, j, i));
    tidy();
  }
  function tidy() {
    const left = want.filter(im => !im._ok).length;
    opt.onLoad && opt.onLoad(left);
    if (!left) { const top = T().levels.length - 1; for (const [k, im] of cache) if (im._L !== top && im._L !== L && !want.includes(im)) { im.remove(); cache.delete(k) } }
  }
  // мъгла на войната: тъмен слой върху картата, разкрит около познатите места
  function fogLayer() {
    const f = A.fog[A.cur]; if (!f) return;
    const t = T(), s = 8, c = document.createElement("canvas");
    c.width = Math.ceil(t.W / s); c.height = Math.ceil(t.H / s); c.className = "fog";
    c.style.cssText = `position:absolute;left:0;top:0;width:${t.W}px;height:${t.H}px;z-index:30;pointer-events:none`;
    const g = c.getContext("2d"); g.fillStyle = "rgba(34,27,19,.66)"; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = "destination-out";
    for (const [x, y] of f.pts) {
      const cx = x / s, cy = (t.H - y) / s, r = f.r / s, gr = g.createRadialGradient(cx, cy, r * .3, cx, cy, r);
      gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    }
    layer.appendChild(c);
  }
  A.setFog = (id, pts, r) => { A.fog[id] = pts && pts.length ? { pts, r } : null; if (A.cur === id) { layer.querySelector(".fog")?.remove(); fogLayer() } };
  const fitK = () => Math.min(root.clientWidth / T().W, root.clientHeight / T().H);
  function clamp() {
    const t = T(), w = root.clientWidth, h = root.clientHeight, v = A.view;
    v.k = Math.max(fitK() * .85, Math.min(MAPS[A.cur].maxK, v.k));
    const mw = t.W * v.k, mh = t.H * v.k;
    v.x = mw < w ? (w - mw) / 2 : Math.min(0, Math.max(w - mw, v.x));
    v.y = mh < h ? (h - mh) / 2 : Math.min(0, Math.max(h - mh, v.y));
  }
  const sx = m => A.view.x + m.x * A.view.k, sy = m => A.view.y + (T().H - m.y) * A.view.k;
  function draw() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0; if (!A.cur || !root.isConnected) return; clamp(); const v = A.view;
      layer.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.k})`; tiles();
      for (const p of pinsEl.children) if (p._m) p.style.transform = `translate(${sx(p._m)}px,${sy(p._m)}px)`;
      // отдалеч: дребни точки и ясни имена на кварталите; отблизо имената се прибират
      root.classList.toggle("far", !!labEl.children.length && v.k < .24); root.classList.toggle("near", v.k > .5);
      for (const p of labEl.children) {
        const m = p._m; p.style.transform = `translate(${sx(m)}px,${sy(m)}px) translate(-50%,-50%) rotate(${m.r || 0}deg)`;
        p.style.minWidth = (m.w || 0) * v.k + "px"; p.style.minHeight = Math.max(24, (m.h || 185) * v.k) + "px"; p.style.fontSize = Math.max(13, Math.min(30, 105 * v.k)) + "px";
      }
      const pulse = pinsEl.querySelector(".pulse"); if (pulse && A.now) pulse.style.setProperty("--t", `translate(${sx(A.now)}px,${sy(A.now)}px)`);
      drawRoute();
      if (!tip.hidden && tip._m) { tip.style.left = sx(tip._m) + "px"; tip.style.top = sy(tip._m) + "px" }
    });
  }
  function drawRoute() {
    const pts = A.route.filter(p => p.m === A.cur);
    if (pts.length < 1) { svg.innerHTML = ""; return }
    const d = pts.map((p, i) => (i ? "L" : "M") + sx(p).toFixed(1) + " " + sy(p).toFixed(1)).join(" ");
    svg.innerHTML = (pts.length > 1 ? `<path d="${d}"/>` : "") + pts.map(p => `<circle class="${p === A.now ? "now" : ""}" r="${p === A.now ? 8 : 5}" cx="${sx(p).toFixed(1)}" cy="${sy(p).toFixed(1)}"/>`).join("");
  }
  function zoomAt(f, cx, cy) { cancelAnimationFrame(anim); const v = A.view, k0 = v.k; v.k *= f; clamp(); const r = v.k / k0; v.x = cx - (cx - v.x) * r; v.y = cy - (cy - v.y) * r; draw() }
  A.zoomBy = f => zoomAt(f, root.clientWidth / 2, root.clientHeight / 2);
  A.fit = () => { A.view.k = fitK(); A.view.x = 0; A.view.y = 0; draw() };
  A.setMap = id => {
    if (A.cur === id) return; A.cur = id; layer.innerHTML = ""; cache = new Map(); want = [];
    layer.style.width = T().W + "px"; layer.style.height = T().H + "px"; tip.hidden = true; fogLayer();
    const w = root.clientWidth, h = root.clientHeight, cov = Math.max(w / T().W, h / T().H);
    // на тесен екран картата запълва височината (центрирана), за да не остават празни ленти
    A.view = w < 600 && h > 0 ? { k: cov, x: (w - T().W * cov) / 2, y: (h - T().H * cov) / 2 } : { k: fitK(), x: 0, y: 0 }; renderPins(); renderLabels(); draw();
  };
  // плавно прелитане до точка
  A.flyTo = (x, y, k, ms = 900) => {
    cancelAnimationFrame(anim);
    const v = A.view, w = root.clientWidth, h = root.clientHeight, H = T().H;
    const k1 = Math.min(MAPS[A.cur].maxK, Math.max(fitK(), k ?? v.k));
    const cx0 = (w / 2 - v.x) / v.k, cy0 = (h / 2 - v.y) / v.k, cx1 = x, cy1 = H - y, k0 = v.k;
    const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
    const t0 = performance.now();
    const step = now => {
      let t = reduce ? 1 : Math.min(1, (now - t0) / ms); t = t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const kk = k0 * Math.pow(k1 / k0, t), cx = cx0 + (cx1 - cx0) * t, cy = cy0 + (cy1 - cy0) * t;
      v.k = kk; v.x = w / 2 - cx * kk; v.y = h / 2 - cy * kk; draw();
      if (t < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  };
  // имена върху картата (кварталите на града)
  A.setLabels = list => { A.labels = list || []; renderLabels() };
  function renderLabels() {
    labEl.innerHTML = "";
    for (const m of (A.labels || []).filter(m => m.m === A.cur)) {
      const b = document.createElement("button"); b.className = "qlabel"; b.textContent = m.n; b._m = m;
      b.addEventListener("click", e => { e.stopPropagation(); if (!moved) opt.onPin && opt.onPin(m) });
      labEl.appendChild(b);
    }
    draw();
  }
  A.keep = (x, y) => { const px = sx({ x }), py = sy({ y }), w = root.clientWidth, h = root.clientHeight; if (px < 40 || py < 60 || px > w - 60 || py > h - 40) A.flyTo(x, y, null, 500); else draw() };
  A.setPins = list => { A.pins = list || []; renderPins() };
  A.setRoute = (pts, now) => {
    A.route = pts || []; A.now = now || null;
    pinsEl.querySelector(".pulse")?.remove();
    if (A.now && A.now.m === A.cur) pinsEl.insertAdjacentHTML("beforeend", `<i class="pulse"></i>`);
    draw();
  };
  A.select = m => { A.sel = m; for (const p of pinsEl.children) p.classList?.toggle("sel", p._m === m); if (m) { tip._m = m; tip.textContent = m.n; tip.hidden = false } draw() };
  function renderPins() {
    pinsEl.innerHTML = "";
    for (const m of A.pins.filter(m => m.m === A.cur)) {
      const b = document.createElement("button"); b.className = "pin " + (m.cls || ""); b.style.background = m.color || "#b3261e";
      b.innerHTML = m.icon || ""; b.setAttribute("aria-label", m.n); b._m = m;
      b.addEventListener("pointerenter", () => { tip._m = m; tip.textContent = m.n; tip.hidden = false; draw() });
      b.addEventListener("pointerleave", () => { if (A.sel !== m) tip.hidden = true });
      b.addEventListener("click", e => { e.stopPropagation(); if (moved) return; opt.onPin && opt.onPin(m) });
      pinsEl.appendChild(b);
    }
    if (A.now && A.now.m === A.cur) pinsEl.insertAdjacentHTML("beforeend", `<i class="pulse"></i>`);
    draw();
  }
  // влачене, колелце, щипване
  const pts = new Map(); let start = null, pinch = null, moved = false;
  root.addEventListener("pointerdown", e => {
    if (e.target.closest(".zoom,.mapbar,.where,button:not(.pin):not(.qlabel)")) return;
    cancelAnimationFrame(anim); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = false;
    if (pts.size === 1) start = { x: e.clientX, y: e.clientY, vx: A.view.x, vy: A.view.y };
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), k: A.view.k } }
    if (!e.target.closest(".pin,.qlabel")) root.setPointerCapture(e.pointerId);
  });
  root.addEventListener("pointermove", e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()], r = root.getBoundingClientRect(); zoomAt(pinch.k * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d / A.view.k, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); moved = true; return }
    if (start) { const dx = e.clientX - start.x, dy = e.clientY - start.y; if (Math.abs(dx) + Math.abs(dy) > 5) { moved = true; root.classList.add("drag") } if (moved) { A.view.x = start.vx + dx; A.view.y = start.vy + dy; draw() } }
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) { start = null; root.classList.remove("drag"); setTimeout(() => moved = false, 0) } else { const p = [...pts.values()][0]; start = { x: p.x, y: p.y, vx: A.view.x, vy: A.view.y } } };
  root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up);
  root.addEventListener("wheel", e => { e.preventDefault(); const r = root.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0018)), e.clientX - r.left, e.clientY - r.top) }, { passive: false });
  root.addEventListener("dblclick", e => { if (e.target.closest(".pin,.qlabel,.zoom,.mapbar,.where")) return; const r = root.getBoundingClientRect(); zoomAt(1.8, e.clientX - r.left, e.clientY - r.top) });
  const ro = new ResizeObserver(() => { if (A.cur) draw() }); ro.observe(root);
  A.destroy = () => { ro.disconnect(); cancelAnimationFrame(anim) };
  A.redraw = draw;
  return A;
};
