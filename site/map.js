// Атлас: карта от плочки с приближаване, влачене, щифтове и начертан път.
// createAtlas(елемент, {tiles, maps, onPin}) → {setMap, flyTo, setPins, setRoute, fit, view, cur, destroy}
window.createAtlas = function (root, opt) {
  const TL = opt.tiles, MAPS = opt.maps;
  root.classList.add("atlas");
  root.insertAdjacentHTML("afterbegin", `<canvas class="layer" aria-hidden="true"></canvas><svg class="route"></svg><div class="labels"></div><div class="pins"></div><div class="tip" hidden></div>`);
  const layer = root.querySelector(".layer"), pinsEl = root.querySelector(".pins"), labEl = root.querySelector(".labels"), svg = root.querySelector("svg.route"), tip = root.querySelector(".tip");
  const A = { cur: null, view: { k: 1, x: 0, y: 0 }, pins: [], route: [], now: null, sel: null };
  let cache = new Map(), want = [], ring = [], L = 0, raf = 0, anim = 0, lastK = 0, wait = 0, since = 0;
  let area = [0, 0, 0, 0];
  const T = () => TL.maps[A.cur];

  // Картата се рисува в платно колкото екрана. Един голям мащабиран слой (13 600 px) не се побира във видеопаметта
  // на телефона и при отдалечаване оставя черни правоъгълници.
  const ctx = layer.getContext("2d"), lq = {};
  let inked = 0;
  function paint() {
    inked = 0; if (!A.cur || !root.isConnected) return;
    const r = Math.min(3, devicePixelRatio || 1), w = Math.round(root.clientWidth * r), h = Math.round(root.clientHeight * r), v = A.view, s = v.k * r, t = T();
    if (!w || !h) return;
    if (layer.width !== w || layer.height !== h) { layer.width = w; layer.height = h } else ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingQuality = "high";
    // цели пиксели, за да няма шевове между плочките
    const put = (im, x, y, W, H) => { const x0 = Math.round(v.x * r + x * s), y0 = Math.round(v.y * r + y * s), x1 = Math.round(v.x * r + (x + W) * s), y1 = Math.round(v.y * r + (y + H) * s); if (x1 > 0 && y1 > 0 && x0 < w && y0 < h) ctx.drawImage(im, x0, y0, x1 - x0, y1 - y0) };
    if (t.lq) { let im = lq[A.cur]; if (!im) { im = lq[A.cur] = new Image(); im.onload = ink; im.src = t.lq } if (im.complete && im.naturalWidth) put(im, 0, 0, t.W, t.H) }
    for (const im of [...cache.values()].filter(im => im._ok && im.naturalWidth).sort((a, b) => b._L - a._L)) put(im, ...im._at);
  }
  const ink = () => { if (!inked) inked = requestAnimationFrame(paint) };

  function tile(l, j, i) {
    const lv = T().levels[l], key = A.cur + "/" + l + "/" + j + "-" + i;
    let im = cache.get(key);
    if (!im) {
      im = new Image(); im._L = l; const it = im, done = () => { if (cache.get(key) !== it) return; it._ok = 1; tidy(); ink() };
      const src = `t/${A.cur}/${l}/${j}-${i}.webp`, x = i * TL.T / lv.p, y = j * TL.T / lv.p; let n = 0;
      im._at = [x, y, Math.min(TL.T, lv.w - i * TL.T) / lv.p, Math.min(TL.T, lv.h - j * TL.T) / lv.p];
      im.onload = () => it.decode ? it.decode().then(done, done) : done();
      // при слаба връзка плочката се иска още три пъти, вместо да остане дупка
      im.onerror = () => { if (n++ < 3) setTimeout(() => { if (cache.get(key) === it) it.src = src + "?r=" + n }, 800 * n); else done() };
      if (l === T().levels.length - 1) im.fetchPriority = "high";
      im.src = src; cache.set(key, im);
    }
    return im;
  }
  const drop = (k, im) => { im.onload = im.onerror = null; if (!im._ok) im.src = ""; cache.delete(k) };
  const cover = (l, x0, y0, x1, y1) => { const lv = T().levels[l], u = TL.T / lv.p, a = []; for (let j = Math.max(0, Math.floor(y0 / u)); j <= Math.min(lv.r - 1, Math.floor(y1 / u)); j++) for (let i = Math.max(0, Math.floor(x0 / u)); i <= Math.min(lv.c - 1, Math.floor(x1 / u)); i++) a.push(tile(l, j, i)); return a };
  // докато се приближава или отдалечава, се вижда вече зареденото; нови плочки се искат, щом движението спре
  function tiles() {
    cover(T().levels.length - 1, 0, 0, T().W, T().H);
    clearTimeout(wait);
    if (lastK && Math.abs(A.view.k / lastK - 1) > .001 && performance.now() - since < 400) { lastK = A.view.k; wait = setTimeout(() => { if (A.cur && root.isConnected) detail() }, 110); return }
    lastK = A.view.k; detail();
  }
  function detail() {
    since = performance.now();
    const t = T(), top = t.levels.length - 1, need = A.view.k * (devicePixelRatio || 1), v = A.view, L0 = L;
    L = 0; for (let l = 0; l <= top; l++) if (t.levels[l].p >= need * .9) L = l;
    const x0 = -v.x / v.k, y0 = -v.y / v.k, x1 = x0 + root.clientWidth / v.k, y1 = y0 + root.clientHeight / v.k;
    area = [x0, y0, x1, y1]; want = L === top ? [] : cover(L, x0, y0, x1, y1); if (L !== L0) ring = [];
    // незаредени плочки, които вече не се виждат, се отказват, за да не бавят нужните
    for (const [k, im] of cache) if (!im._ok && im._L !== top && !want.includes(im) && !ring.includes(im)) drop(k, im);
    tidy();
  }
  function tidy() {
    const left = want.filter(im => !im._ok).length, top = T().levels.length - 1;
    opt.onLoad && opt.onLoad(left); if (left) return;
    // по-едрото ниво около екрана се зарежда предварително: то се вижда при отдалечаване
    if (L + 1 < top) { const [x0, y0, x1, y1] = area, w = (x1 - x0) / 2, h = (y1 - y0) / 2; ring = cover(L + 1, x0 - w, y0 - h, x1 + w, y1 + h) }
    for (const [k, im] of cache) if (im._L !== top && !want.includes(im) && !ring.includes(im)) drop(k, im);
  }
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
      tiles(); cancelAnimationFrame(inked); paint();
      for (const p of pinsEl.children) if (p._m) p.style.translate = `${sx(p._m)}px ${sy(p._m)}px`; // translate, а не transform: иначе уголемяването при посочване мести щифта
      // отдалеч щифтовете на града са дребни точки, за да се четат имената на кварталите
      root.classList.toggle("far", !!labEl.children.length && v.k < .24);
      for (const p of labEl.children) p.style.transform = `translate(${sx(p._m)}px,${sy(p._m)}px) translate(-50%,-50%)`;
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
    if (A.cur === id) return; A.cur = id; for (const [k, im] of cache) drop(k, im); want = []; ring = []; lastK = 0; clearTimeout(wait);
    tip.hidden = true;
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
      let t = reduce || !(ms > 0) ? 1 : Math.max(0, Math.min(1, (now - t0) / ms)); t = t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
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
  A.setNow = now => { A.now = now; pinsEl.querySelector(".pulse")?.remove(); if (now && now.m === A.cur) pinsEl.insertAdjacentHTML("beforeend", `<i class="pulse"></i>`); draw() };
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
  A.destroy = () => { ro.disconnect(); clearTimeout(wait); cancelAnimationFrame(inked); if (A.cur) for (const [k, im] of cache) drop(k, im); layer.width = layer.height = 0; cancelAnimationFrame(anim) };
  A.redraw = draw;
  return A;
};
