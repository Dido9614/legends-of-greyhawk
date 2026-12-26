// Бележки на играчите: силни и слаби страни на чудовищата, мнения за лицата, бележки по местата. Пазят се в Google таблица (tools/belezhki.gs).
// Четат всички; пише само устройство, което е отваряло линка с поканата (#pokana=…).
window.makeNotes = E => {
  const { $, esc } = E;
  // видът на страницата личи от началото на кода ѝ: lice-…, mqsto-…, а чудовищата са без представка
  const TYPE = {
    lice: ["Какво мислим", "Още никой не е казал какво мисли.", "Какво мислиш?", [["Мнение", "", "Вярвам му, но не докрай"]]],
    mqsto: ["Бележки на групата", "Още няма бележки за това място.", "Какво да запомним?", [["Бележка", "", "Ханджията ни е длъжник"]]],
    "": ["Наблюдения на играчите", "Още няма записани.", "Какво забеляза?", [["Слабост", "Слабости", "Огънят го наранява повече"], ["Сила", "Силни страни", "Отровата не му действа"]]]
  };
  const typeOf = m => TYPE[(/^(lice|mqsto)-/.exec(m) || [])[1] || ""];
  const get = k => { try { return localStorage.getItem(k) || "" } catch { return "" } }, put = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k) } catch { } };
  let list = [], state = "wait", key = get("lg-key"), hero = get("lg-hero"), form = null, busy = false, asked = 0;
  const mine = new Set(get("lg-mine").split(",").filter(Boolean));
  const heroes = () => E.D.party.filter(h => h.статус === "в групата").map(h => h.име);
  const ERR = { key: "Поканата вече не важи. Поискай нов линк от ДМ-а.", busy: "Таблицата е заета. Опитай пак след малко.", bad: "Бележката не мина. Провери текста и опитай пак.", net: "Няма връзка. Текстът ти е запазен тук, опитай пак." };
  async function call(body) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
    try {
      const r = await fetch(E.D.notes, body ? { method: "POST", body: JSON.stringify({ key, ...body }), signal: c.signal } : { signal: c.signal });
      const x = await r.json(); if (x.list) { list = x.list; state = "ok"; put("lg-notes", JSON.stringify(list)) } return x;
    } catch { return { ok: false, err: "net" } } finally { clearTimeout(t) }
  }
  async function load() {
    if (!E.D.notes || Date.now() - asked < 30000) return; asked = Date.now();
    const r = await call(); if (!r.ok && state !== "ok") state = "off"; paint();
  }
  const li = n => `<li><span>${esc(n.t)} <i>${esc(n.h)}</i></span>${key && mine.has(n.id) ? `<button type="button" data-del="${esc(n.id)}" aria-label="Изтрий бележката">✕</button>` : ""}</li>`;
  const who = () => `<fieldset class="obwho"><legend>Кой си ти?</legend>${heroes().map(h => `<label><input type="radio" name="obh" value="${esc(h)}"${h === hero ? " checked" : ""}><span>${esc(h)}</span></label>`).join("")}</fieldset>`;
  function body(m) {
    const l = list.filter(n => n.m === m), [title, none, ask, KIND] = typeOf(m);
    return `<h3>${title}</h3>${state === "off" && !l.length ? `<p class="obn">Бележките не се зареждат в момента.</p>` : ""}
     <div class="obg">${KIND.map(([k, h, eg]) => { const x = l.filter(n => n.k === k), on = form && form.m === m && form.k === k; return `<section>${h ? `<h4>${h}</h4>` : ""}${x.length ? `<ul>${x.map(li).join("")}</ul>` : on || state === "wait" ? "" : `<p class="obn">${none}</p>`}${on ? `<form data-k="${k}">${hero && !form.who ? "" : who()}<label class="obl">${ask}<textarea maxlength="200" rows="2" placeholder="${eg}" required>${esc(form.t)}</textarea></label>${form.err ? `<p class="oberr" role="alert">${esc(form.err)}</p>` : ""}<div class="obb"><button class="btn red"${busy ? " disabled" : ""}>${busy ? "Записвам…" : "Запиши"}</button><button type="button" class="btn" data-no>Отказ</button></div>${hero && !form.who ? `<p class="obn">Пишеш като ${esc(hero)}. <button type="button" class="oblink" data-who>Смени</button></p>` : ""}</form>` : key ? `<button type="button" class="btn" data-add="${k}">Добави</button>` : ""}</section>` }).join("")}</div>
     ${key ? "" : `<p class="obn">За да добавяш, отвори веднъж линка с поканата от ДМ-а.</p>`}`;
  }
  function paint() { for (const b of document.querySelectorAll("[data-obs]")) { const a = b.contains(document.activeElement) && document.activeElement.tagName === "TEXTAREA"; if (a && form) form.t = document.activeElement.value; b.innerHTML = body(b.dataset.obs); if (a) { const t = b.querySelector("textarea"); if (t) { t.focus(); t.selectionStart = t.value.length } } } }
  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-obs]"); if (!b) return; const t = e.target.closest("button"); if (!t) return; const m = b.dataset.obs;
    const keep = () => { if (form) form.t = b.querySelector("textarea")?.value ?? form.t };
    if (t.dataset.add) { form = { m, n: b.dataset.name, k: t.dataset.add, t: "", id: uid() }; paint(); b.querySelector(hero ? "textarea" : ".obwho input")?.focus() }
    else if ("no" in t.dataset) { form = null; paint() }
    else if ("who" in t.dataset) { keep(); form.who = true; paint() }
    else if (t.dataset.del) {
      if (t.dataset.sure) { t.disabled = true; const r = await call({ do: "remove", id: t.dataset.del }); if (r.ok) { mine.delete(t.dataset.del); put("lg-mine", [...mine].join(",")); paint() } else { t.disabled = false; t.textContent = "Не стана, пак?" } }
      else { t.dataset.sure = 1; t.textContent = "Изтрий" }
    }
  });
  document.addEventListener("submit", async e => {
    const b = e.target.closest("[data-obs]"); if (!b) return; e.preventDefault(); if (busy || !form) return;
    form.t = b.querySelector("textarea").value; const h = b.querySelector("[name=obh]:checked")?.value || (form.who ? "" : hero), t = form.t.trim();
    if (!h) { form.err = "Избери героя си."; return paint() } if (t.length < 3) { form.err = "Напиши поне една дума."; return paint() }
    hero = h; put("lg-hero", h); form.who = false; form.err = ""; busy = true; paint();
    const f = form, r = await call({ do: "add", id: f.id, m: f.m, n: f.n, k: f.k, t, h }); busy = false;
    if (r.ok) { mine.add(f.id); put("lg-mine", [...mine].join(",")); if (form === f) form = null } else { f.err = ERR[r.err] || ERR.net; if (r.err === "key") { key = ""; put("lg-key", "") } }
    paint();
  });
  const uid = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, "0")).join("");
  // еднократната покана: запомня се на устройството и веднага се маха от адреса
  async function invite() {
    const k = /^#pokana=([a-z0-9]{16,64})$/i.exec(location.hash); if (!k) return false;
    history.replaceState(null, "", "#lica"); if (!E.D.notes) return true;
    const old = key; key = k[1];
    const d = document.createElement("dialog"); d.className = "moredlg obd"; d.setAttribute("aria-label", "Покана"); document.body.append(d); d.addEventListener("close", () => d.remove());
    d.innerHTML = `<p>Проверявам поканата…</p>`; d.showModal();
    const r = await call({ do: "check" });
    if (!r.ok) { key = old; d.innerHTML = `<h2>Поканата не се отвори</h2><p>${esc(ERR[r.err === "key" ? "key" : "net"].replace(" Текстът ти е запазен тук, опитай пак.", " Отвори линка пак."))}</p><form method="dialog"><button class="btn red">Добре</button></form>`; return true }
    put("lg-key", key);
    d.innerHTML = `<h2>Вече можеш да пишеш</h2><p>Отвори лице, чудовище или място на картата и добави бележка. Това устройство ще те помни.</p><form method="dialog">${who()}<button class="btn red">Започни</button></form>`;
    d.addEventListener("change", e => { if (e.target.name === "obh") { hero = e.target.value; put("lg-hero", hero) } });
    paint(); return true;
  }
  return {
    slot: (id, name) => E.D.notes ? `<div class="obs" data-obs="${esc(id)}" data-name="${esc(name)}"></div>` : "",
    // извиква се, след като досието влезе в страницата
    fill() { if (!E.D.notes || !document.querySelector("[data-obs]")) return; if (state === "wait") try { list = JSON.parse(get("lg-notes") || "[]"); if (list.length) state = "ok" } catch { } form = null; paint(); load() },
    invite
  };
};
