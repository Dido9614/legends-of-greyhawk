/**
 * @OnlyCurrentDoc
 * Бележките на играчите за чудовища, лица и места. Кодът живее в Google таблицата на ДМ-а (Разширения → Apps Script).
 * Сайтът чете оттук бележките, а пише само този, който е отворил линка с поканата.
 * Поканата се пази само тук, в настройките на скрипта – никога в кода на сайта.
 */
const SITE = "https://dido9614.github.io/legends-of-greyhawk/";
const SHEET = "Наблюдения";
const COLS = ["Дата", "За какво", "Вид", "Бележка", "Герой", "Скрий", "Код на страницата", "Код на бележката"];
const KINDS = ["Слабост", "Сила", "Мнение", "Бележка"];
const MAX = 200, ROWS = 3000, PER_MIN = 20;

function onOpen() {
  SpreadsheetApp.getUi().createMenu("Сайт")
    .addItem("Покажи линка с поканата", "pokana")
    .addItem("Смени поканата", "novaPokana").addToUi();
}
function pokana() {
  sheet_().getRange(1, 1, 1, COLS.length).setValues([COLS]);
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty("KEY")) p.setProperty("KEY", key_());
  const link = SITE + "#pokana=" + p.getProperty("KEY"), txt = "Прати го само на групата. Отваря се веднъж на всяко устройство:";
  // менюто липсва в приложението за телефон, затова линкът стои и в лист „Покана“
  const f = SpreadsheetApp.getActiveSpreadsheet(), s = f.getSheetByName("Покана") || f.insertSheet("Покана");
  s.getRange(1, 1, 2, 1).setValues([[txt], [link]]); s.setColumnWidth(1, 640);
  SpreadsheetApp.getUi().alert("Линк за играчите", txt + "\n\n" + link, SpreadsheetApp.getUi().ButtonSet.OK);
}
function novaPokana() {
  const ui = SpreadsheetApp.getUi();
  if (ui.alert("Да сменя ли поканата?", "Старият линк ще спре да работи и играчите ще трябва да отворят новия.", ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  PropertiesService.getScriptProperties().setProperty("KEY", key_());
  pokana();
}
function key_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "").slice(0, 32) }
function sheet_() {
  const b = SpreadsheetApp.getActiveSpreadsheet();
  let s = b.getSheetByName(SHEET);
  if (!s) {
    s = b.insertSheet(SHEET);
    s.getRange(1, 1, 1, COLS.length).setValues([COLS]).setFontWeight("bold");
    s.setFrozenRows(1); s.setColumnWidth(2, 180); s.setColumnWidth(4, 420);
  }
  return s;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON) }
function rows_(s) { const n = s.getLastRow(); return n < 2 ? [] : s.getRange(2, 1, n - 1, COLS.length).getValues() }
function list_() {
  return rows_(sheet_()).filter(r => r[3] !== "" && String(r[5]).trim() === "" && KINDS.indexOf(r[2]) >= 0)
    .map(r => ({ m: String(r[6]), k: r[2], t: String(r[3]), h: String(r[4]), id: String(r[7]) }));
}
function text_(v, max) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max) }
// апострофът пази таблицата: бележка, която започва с „=“, остава текст, а не формула
function safe_(v) { return /^[=+\-@']/.test(v) ? "'" + v : v }

function doGet() { return out_({ ok: true, list: list_() }) }

function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents) } catch (x) { return out_({ ok: false, err: "bad" }) }
  const key = PropertiesService.getScriptProperties().getProperty("KEY");
  if (!key || typeof q.key !== "string" || q.key !== key) return out_({ ok: false, err: "key" });
  if (q.do === "check") return out_({ ok: true });
  const id = String(q.id || "");
  if (!/^[a-z0-9]{12,40}$/.test(id)) return out_({ ok: false, err: "bad" });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return out_({ ok: false, err: "busy" });
  try {
    const s = sheet_(), rows = rows_(s), at = rows.findIndex(r => String(r[7]) === id);
    if (q.do === "remove") {
      if (at >= 0) s.getRange(at + 2, 6).setValue("изтрита от играч");
    } else if (q.do === "add") {
      const m = String(q.m || ""), t = text_(q.t, MAX), h = text_(q.h, 40);
      if (!/^[a-z0-9-]{1,80}$/.test(m) || KINDS.indexOf(q.k) < 0 || t.length < 3 || !h) return out_({ ok: false, err: "bad" });
      if (at < 0) { // същият код значи повторен опит при слаба връзка – не се записва втори път
        const c = CacheService.getScriptCache(), n = Number(c.get("n") || 0);
        if (rows.length >= ROWS || n >= PER_MIN) return out_({ ok: false, err: "busy" });
        c.put("n", String(n + 1), 60);
        s.appendRow([new Date(), safe_(text_(q.n, 80)), q.k, safe_(t), safe_(h), "", m, id]);
        SpreadsheetApp.flush();
      }
    } else return out_({ ok: false, err: "bad" });
    return out_({ ok: true, list: list_() });
  } finally { lock.releaseLock() }
}
