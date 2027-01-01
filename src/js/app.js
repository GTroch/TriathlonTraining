/* TriTeam (Triathlon-Trainingssteuerung) – App-Logik, abgeleitet von der AVG-Leistungsteam-App (läuft komplett lokal, Daten im localStorage) */
'use strict';

/* ================= Logo, Manifest & Installation ================= */
const LOGO = window.AVG_LOGO || 'img/logo.png';
const IS_WEB = /^https?:$/.test(location.protocol);
const APP_VERSION = '1.1';
let run = null, runInt = null, wakeLock = null;   // Timer-Zustand (Paket 4)
const KA = { lock: null, dimT: null, dimmed: false };   // Bildschirm anlassen / abdunkeln
let updateInfo = null;   // { version }, wenn auf der Webseite eine neuere Version liegt
(function setupManifest() {
  if (!IS_WEB || document.querySelector('link[rel="manifest"]')) return;
  const page = location.href.split('#')[0].split('?')[0];
  const scope = page.replace(/[^/]*$/, '');
  const icons = window.AVG_ICONS || [
    { src: scope + 'img/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: scope + 'img/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: scope + 'img/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }];
  const m = { name: 'TriTeam – Trainingssteuerung Triathlon', short_name: 'TriTeam', lang: 'de', id: scope, start_url: page, scope,
    display: 'standalone', orientation: 'portrait', background_color: '#ffffff', theme_color: '#111111', icons };
  const l = document.createElement('link'); l.rel = 'manifest';
  l.href = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(JSON.stringify(m));
  document.head.appendChild(l);
})();
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; refreshInstallUi(); });
window.addEventListener('appinstalled', () => { installEvt = null; toast('✓ App installiert – du findest sie jetzt auf dem Startbildschirm.'); refreshInstallUi(); });
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const UA = navigator.userAgent;
const isIOS = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(UA);
function refreshInstallUi() {
  const show = !isStandalone();
  document.querySelectorAll('[data-install]').forEach(el => { el.hidden = !show; });
}
async function showInstall() {
  if (isStandalone()) return toast('Die App ist bereits installiert.');
  if (window.AVG_PREVIEW) {
    return openModal(`<h3>📲 App installieren</h3><p>Das ist die Vorschau. Installieren lässt sich die App erst über ihre eigene Webadresse (z. B. GitHub Pages).</p>
      <p class="small muted">Dort erscheint auf Android direkt das Installationsfenster, auf dem iPhone zeigt die App die Schritte „Teilen → Zum Home-Bildschirm“.</p>
      <button class="btn btn-dark btn-block" id="ic">OK</button>`, sh => { $('#ic', sh).onclick = closeModal; });
  }
  if (!IS_WEB) {
    return openModal(`<h3>Installation nicht möglich</h3><p>Die App wurde als Datei geöffnet. Zum Installieren bitte die Webadresse der App (z. B. auf GitHub Pages) im Browser öffnen.</p>
      <button class="btn btn-dark btn-block" id="ic">OK</button>`, sh => { $('#ic', sh).onclick = closeModal; });
  }
  if (installEvt) {
    installEvt.prompt();
    const r = await installEvt.userChoice.catch(() => null); installEvt = null;
    if (r && r.outcome === 'accepted') toast('Wird installiert …');
    refreshInstallUi(); return;
  }
  const share = '<svg viewBox="0 0 24 24" width="18" height="18" style="vertical-align:-3px" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
  let steps;
  if (isIOS) {
    steps = `<p class="muted small">iPhone/iPad (Safari, ab iOS 16.4 auch Chrome):</p><ol class="cue">
      <li>Unten (Safari) bzw. oben rechts (Chrome) auf <b>Teilen</b> ${share} tippen.</li>
      <li>Nach unten scrollen und <b>„Zum Home-Bildschirm“</b> wählen.</li>
      <li>Oben rechts <b>„Hinzufügen“</b> tippen.</li></ol>`;
  } else if (isAndroid) {
    steps = `<p class="muted small">Android:</p><ol class="cue">
      <li><b>Chrome:</b> Menü <b>⋮</b> oben rechts → <b>„App installieren“</b> oder <b>„Zum Startbildschirm hinzufügen“</b>.</li>
      <li><b>Samsung Internet:</b> Menü <b>☰</b> → <b>„Seite hinzufügen zu“</b> → <b>„Startbildschirm“</b>.</li>
      <li><b>Firefox:</b> Menü <b>⋮</b> → <b>„Installieren“</b>.</li></ol>
      <p class="tiny">Erscheint kein Eintrag, die Seite einmal neu laden und ein paar Sekunden warten.</p>`;
  } else {
    steps = `<p class="muted small">Am Computer (Chrome/Edge): auf das Installieren-Symbol rechts in der Adressleiste klicken. Für die Schüler: Diese Seite auf dem Handy öffnen – am einfachsten über den QR-Code unten.</p>
      <div class="qr-box" style="max-width:220px">${qrSvg(location.href.split('#')[0])}</div>`;
  }
  openModal(`<h3>📲 App aufs Handy holen</h3>${steps}
    <div class="card tip small">Danach startet die App wie jede andere App vom Startbildschirm – mit Vollbild und ohne Browserleiste. Deine Daten bleiben auf dem Handy.</div>
    <button class="btn btn-dark btn-block" id="ic">Alles klar</button>`, sh => { $('#ic', sh).onclick = closeModal; });
}

/* ================= Helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = d => new Date(d + (d.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: '2-digit' });
const fmtSec = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const clone = o => JSON.parse(JSON.stringify(o));
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const rid = id => String(id).replace(/_/g, '-');
const CHEV = '<svg class="chev" viewBox="0 0 24 24" width="20" height="20"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* ================= Speicher ================= */
const KEY = 'tri-team-v1';   // eigener Speicher, auch wenn die AVG-App auf derselben Domain liegt
function blank() {
  return { v: 1, profile: { name: '', sport: '', level: 'einsteiger', onboarded: false },
    plans: [], customEx: [], log: [], tests: [], complaints: [], types: [], events: [], kader: [], goals: [], dream: '', settings: { awake: 'always', dim: 2, reminder: false }, lastBackup: null, lastBackupLogCount: 0, lastReminderDate: null, activePlan: null, wip: null, tip: 0 };
}

/* ---- IndexedDB-Spiegel: stiller Zweitspeicher neben localStorage ----
   localStorage bleibt die primäre, synchrone Quelle (alles im Code liest/schreibt
   weiterhin S direkt + save()). IndexedDB bekommt bei jedem save() zusätzlich eine
   Kopie, hat ein deutlich höheres Speicherlimit und wird in manchen Browsern
   (v. a. mobil, iOS) seltener automatisch geleert als localStorage. Nur falls
   localStorage beim Start leer/beschädigt ist, dient IndexedDB als Rettungsanker. */
const IDB_NAME = 'tri-team', IDB_STORE = 'state';
function idbOpen() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('IndexedDB nicht verfügbar'));
    const r = indexedDB.open(IDB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(IDB_STORE);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function idbSave(state) {
  try {
    const db = await idbOpen();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(state, KEY);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (e) { /* kein hartes Problem – localStorage bleibt die primäre Quelle */ }
}
async function idbLoad() {
  try {
    const db = await idbOpen();
    const val = await new Promise((resolve, reject) => {
      const req = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return val || null;
  } catch (e) { return null; }
}

let S = (() => {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return Object.assign(blank(), s); } catch (e) { /* leer */ }
  return null;   // localStorage leer oder beschädigt -> unten per IndexedDB-Rettungsanker prüfen
})();
const needsIdbRecovery = S === null;
if (S === null) S = blank();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('⚠️ Speichern fehlgeschlagen – Speicher voll?'); }
  idbSave(S);
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

/* Einmalig beim Start: wenn localStorage leer/beschädigt war (z. B. nach Speicherbereinigung
   des Browsers) und die Oberfläche noch unberührt ist, aus der IndexedDB-Sicherung wiederherstellen. */
if (needsIdbRecovery) {
  idbLoad().then(backup => {
    if (!backup || backup.v !== 1) return;
    const stillBlank = !S.profile.onboarded && !S.log.length && !S.plans.length;
    const hasData = (backup.log && backup.log.length) || (backup.plans && backup.plans.length) || (backup.profile && backup.profile.onboarded);
    if (!stillBlank || !hasData) return;
    S = Object.assign(blank(), backup);
    save();
    toast('✓ Deine Daten wurden aus einer Sicherung wiederhergestellt');
    route();
  });
}

/* ================= Übungen ================= */
const EXMAP = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
function ex(id) { return EXMAP[id] || S.customEx.find(e => e.id === id) || { id, n: 'Unbekannte Übung', cat: 'kraft', d: '', c: [], sp: '' }; }
function allEx() { return EXERCISES.concat(S.customEx); }
function catDot(cat) { return `<span class="dot" style="background:${(CATS[cat] || CATS.kraft).color}"></span>`; }
function sportBadge(sp) { return sp && SPORTS[sp] ? `<span class="badge">${SPORTS[sp].icon} ${SPORTS[sp].name}</span>` : '<span class="badge">Allgemein</span>'; }

function planFromTemplate(t) {
  return { id: uid(), name: t.name, sport: t.sport, weeks: t.weeks, dl: t.dl, notes: t.notes, src: 'Vorlage', created: today(),
    days: t.days.map(d => ({ n: d.n, i: d.i.map(([e, sets, reps, rest, load, note]) => ({ ex: e, sets, reps, rest, load, note })) })) };
}

/* ================= UI-Grundgerüst ================= */
let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600);
}
function openModal(html, onMount) {
  const m = $('#modal'); $('#sheet').innerHTML = html; m.hidden = false;
  if (onMount) onMount($('#sheet'));
}
function closeModal() { $('#modal').hidden = true; $('#sheet').innerHTML = ''; stopCamera(); }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
function confirmBox(text, okLabel = 'OK', danger = false) {
  return new Promise(res => {
    openModal(`<h3>${esc(text)}</h3><div class="btns"><button class="btn" data-x="0">Abbrechen</button>
      <button class="btn ${danger ? 'btn-primary' : 'btn-dark'}" data-x="1">${esc(okLabel)}</button></div>`, sh => {
      $$('[data-x]', sh).forEach(b => b.onclick = () => { closeModal(); res(b.dataset.x === '1'); });
    });
  });
}

function setTitle(t, back) {
  $('#title').textContent = t;
  $('#backBtn').hidden = !back;
  $('#topLogo').hidden = !!back;
}
$('#backBtn').onclick = () => history.length > 1 ? history.back() : go('#home');
$('#scanBtn').onclick = () => go('#scan');
$('#fab').onclick = () => manualLog();
function go(h) { if (location.hash === h) route(); else location.hash = h; }

/* ================= Router ================= */
const ROUTES = {
  home: viewHome, plans: viewPlans, plan: viewPlan, edit: viewEdit, templates: viewTemplates,
  lib: viewLib, ex: viewEx, log: viewLog, tests: viewTests, fortschritt: viewProgress, more: viewMore,
  scan: viewScan, share: viewShare, workout: viewWorkout, onboard: viewOnboard, safety: viewSafety, profile: viewProfile, beschwerden: viewComplaints, wettkaempfe: viewEvents, arten: viewTypes, bericht: viewReport, kader: viewKader, athlet: viewAthlete, ziele: viewGoals, timer: viewTimer, archiv: viewArchiv, impressum: viewImpressum, datenschutz: viewDatenschutz
};
let pendingImport = null;
let pendingArchiv = null;
const ARCH = {};   // code -> { items:[{group,file,plans,xs}], bad:[], ts }
function route() {
  closeModal(); stopShareCycle(); if (!/^#timer/.test(location.hash)) stopTimerRun();
  const h = location.hash || '#home';
  if (h.startsWith('#import=')) { const code = decodeURIComponent(h.slice(8)); history.replaceState(null, '', '#home'); route(); if (S.profile.onboarded) handleCode(code); else pendingImport = code; return; }
  const m = /^#([a-z]+)(?:-(.*))?$/.exec(h) || [];
  const name = m[1] || 'home', arg = m[2] ? m[2].replace(/-/g, '_') : undefined;
  if (!S.profile.onboarded && name === 'archiv' && arg) pendingArchiv = arg;
  if (!S.profile.onboarded && name !== 'onboard' && name !== 'safety') { location.replace('#onboard'); return; }
  const fn = ROUTES[name] || viewHome;
  document.body.classList.toggle('workout', name === 'workout' || name === 'onboard');
  document.body.classList.toggle('no-fab', name === 'home');   // Home hat die Schnellaktion schon oben im Raster
  $$('.tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === tabOf(name)));
  $('#view').innerHTML = '';
  fn(arg);
  window.scrollTo(0, 0);
}
function tabOf(n) { return { plan: 'plans', edit: 'plans', templates: 'plans', share: 'plans', ex: 'lib', tests: 'more', fortschritt: 'more', safety: 'more', profile: 'more', beschwerden: 'log', wettkaempfe: 'log', arten: 'log', bericht: 'log', kader: 'more', athlet: 'more', ziele: 'home', timer: 'plans', archiv: 'plans', impressum: 'more', datenschutz: 'more' }[n] || n; }
window.addEventListener('hashchange', route);

function V(html) { $('#view').innerHTML = html; return $('#view'); }

/* ================= Onboarding ================= */
function viewOnboard() {
  setTitle('Willkommen', false);
  const p = S.profile;
  const v = V(`
    <img src="${LOGO}" alt="" class="inline-logo" style="max-width:200px;margin-top:8px">
    <h2>Servus! Lass uns starten.</h2>
    <p class="muted">Alle Daten bleiben nur auf deinem Handy. Kein Konto, keine Cloud.</p>
    <label class="f" for="obName">Vorname oder Spitzname (optional)</label>
    <input id="obName" maxlength="30" value="${esc(p.name)}" autocomplete="off">
    <label class="f">Dein Schwerpunkt</label>
    <div class="choice" id="obSport">${Object.entries(SPORTS).map(([k, s]) => `<button data-s="${k}" class="${p.sport === k ? 'on' : ''}"><span class="ic">${s.icon}</span>${s.name}</button>`).join('')}</div>
    <label class="f" for="obLevel">Trainingserfahrung im Ausdauer- und Athletiktraining</label>
    <select id="obLevel">${Object.entries(LEVELS).map(([k, l]) => `<option value="${k}" ${p.level === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <div class="card warn small" style="margin-top:16px">
      <b>Wichtig für deine Gesundheit</b>
      <ul class="cue"><li>Bei Schmerzen sofort aufhören und deinem Trainer bzw. deiner Lehrkraft Bescheid sagen.</li>
      <li>Bei Vorerkrankungen oder Verletzungen vorher ärztlich abklären lassen.</li>
      <li>Radfahren nur mit Helm, Freiwasser nie allein. Jede Einheit zählt zur Gesamtbelastung.</li></ul>
      <label class="row" style="margin-top:8px"><input type="checkbox" id="obOk" style="width:auto"> <span>Verstanden</span></label>
    </div>
    <button class="btn btn-primary btn-block btn-lg" id="obGo" style="margin-top:8px">Starten</button>
  `);
  let sport = p.sport;
  $$('#obSport button', v).forEach(b => b.onclick = () => { sport = b.dataset.s; $$('#obSport button', v).forEach(x => x.classList.toggle('on', x === b)); });
  $('#obGo', v).onclick = () => {
    if (!sport) return toast('Bitte wähle deinen Schwerpunkt.');
    if (!$('#obOk', v).checked) return toast('Bitte bestätige die Gesundheitshinweise.');
    const first = !S.profile.onboarded;
    S.profile = { name: $('#obName', v).value.trim(), sport, level: $('#obLevel', v).value, onboarded: true };
    if (first && !S.plans.length) {
      TEMPLATES.filter(t => t.sport === sport || (sport !== 'k' && t.tid === 'basis')).forEach(t => S.plans.push(planFromTemplate(t)));
      S.activePlan = { id: S.plans.find(pl => pl.sport === sport && pl.weeks)?.id || S.plans[0].id, start: today() };
    }
    save(); go('#home');
    if (pendingImport) { const c = pendingImport; pendingImport = null; setTimeout(() => handleCode(c), 50); }
    if (pendingArchiv) { const c = pendingArchiv; pendingArchiv = null; setTimeout(() => go('#archiv-' + c), 50); }
  };
}

/* ================= Start ================= */
function weekKey(d) {
  const dt = new Date(d + 'T12:00:00'); const day = (dt.getDay() + 6) % 7; dt.setDate(dt.getDate() - day);
  return dt.toISOString().slice(0, 10);
}
function weekLoads(n = 8) {
  const out = []; const now = new Date(); const mon = new Date(weekKey(today()) + 'T12:00:00');
  for (let i = n - 1; i >= 0; i--) {
    const k = new Date(mon); k.setDate(mon.getDate() - 7 * i); const key = k.toISOString().slice(0, 10);
    const entries = S.log.filter(l => weekKey(l.date) === key && l.type !== 'befinden');
    out.push({ key, load: entries.reduce((a, l) => a + (l.rpe || 0) * (l.dur || 0), 0), count: entries.length, min: entries.reduce((a, l) => a + (l.dur || 0), 0) });
  }
  void now; return out;
}
function loadWarning() {
  const w = weekLoads(5); const cur = w[4].load; const prev = w.slice(0, 4).map(x => x.load); const avg = prev.reduce((a, b) => a + b, 0) / 4;
  if (avg > 0 && cur > avg * 1.5 && cur > 600) return `Deine Belastung diese Woche (${cur}) liegt deutlich über deinem Schnitt der letzten 4 Wochen (${Math.round(avg)}). Plane genug Erholung ein!`;
  return '';
}
function planWeek(plan) {
  if (!S.activePlan || S.activePlan.id !== plan.id) return null;
  const days = Math.floor((new Date(today()) - new Date(S.activePlan.start)) / 864e5);
  return Math.floor(days / 7) + 1;
}
function isDeload(plan, wk) { return plan.dl > 0 && wk && wk % plan.dl === 0; }
function nextDayIdx(plan) {
  const last = S.log.find(l => l.planId === plan.id);
  return last ? (last.dayIdx + 1) % plan.days.length : 0;
}

/* ================= Trainingserinnerung =================
   Ohne eigenen Server kann keine Nachricht von selbst aufwachen - die Erinnerung
   kann nur ausgeloest werden, waehrend die App laeuft (beim Oeffnen oder wenn der
   Tab/die installierte App wieder sichtbar wird). Erscheint hoechstens einmal pro Tag. */
function dueTrainingDay() {
  const plan = S.activePlan && S.plans.find(x => x.id === S.activePlan.id); if (!plan) return null;
  const wkN = planWeek(plan); if (plan.weeks && wkN > plan.weeks) return null;   // Plan abgeschlossen
  if (S.log.some(l => l.date === today() && l.type !== 'befinden')) return null; // heute schon trainiert
  return plan.days[nextDayIdx(plan)] || null;
}
function checkTrainingReminder() {
  if (!(S.settings && S.settings.reminder)) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  if (S.lastReminderDate === today()) return;
  const day = dueTrainingDay(); if (!day) return;
  S.lastReminderDate = today(); save();
  try {
    const n = new Notification('TriTeam – Training steht an', { body: day.n, icon: 'icons/icon-192.png', tag: 'tri-reminder' });
    n.onclick = () => { window.focus(); location.hash = '#home'; n.close(); };
  } catch (e) { /* z. B. iOS ohne Unterstuetzung fuer die Notification-API */ }
}

/* ================= Befinden & Beschwerden (Paket 1) ================= */
const SLEEP_L = ['', 'sehr schlecht', 'eher schlecht', 'gut', 'sehr gut'];
const EN_IN_L = ['', 'kaum Energie', 'wenig Energie', 'gute Energie', 'volle Energie'];
const EN_OUT_L = ['', 'total platt', 'ziemlich müde', 'okay', 'noch viel Power'];
const EN_DAY_L = ['', 'kaum Energie', 'wenig Energie', 'gute Energie', 'volle Energie'];
const LABELS = { sl: SLEEP_L, ei: EN_IN_L, eo: EN_OUT_L, ed: EN_DAY_L };
function activeComplaints() { return S.complaints.filter(c => !c.healed); }
function complaintById(id) { return S.complaints.find(c => c.id === id); }
function scaleHtml(key, title, cur) {
  return `<label class="f">${title}</label><div class="scale" data-scale="${key}">${[1, 2, 3, 4].map(n => `<button type="button" data-v="${n}" class="${cur === n ? 'on' : ''}">${n}</button>`).join('')}</div>
    <p class="tiny scale-l" data-scale-l="${key}">${cur ? esc(LABELS[key][cur]) : 'optional – antippen zum Auswählen'}</p>`;
}
/* Befindens-Block für Trainings- und Pausetag-Einträge. mode: 'training' | 'day' */
function wellnessHtml(mode) {
  const act = activeComplaints();
  return `${scaleHtml('sl', 'Schlaf letzte Nacht', 0)}
    ${mode === 'training' ? scaleHtml('ei', 'Energie im Training', 0) + scaleHtml('eo', 'Energie direkt nach dem Training', 0) : scaleHtml('ed', 'Energie heute', 0)}
    <label class="f">Muskelkater</label><div class="scale two" data-toggle="mk"><button type="button" data-v="0">Nein</button><button type="button" data-v="1">Ja</button></div>
    <label class="f">Beschwerden <span class="tiny">Schmerz 0–10, leer = nicht gespürt</span></label>
    <div id="cpList">${act.map(c => cpRow(c)).join('') || '<p class="tiny" id="cpNone">Keine aktiven Beschwerden.</p>'}</div>
    <div class="row" style="margin-top:6px"><input id="cpNew" maxlength="40" placeholder="Neue Beschwerde, z. B. Knie rechts"><button type="button" class="btn btn-sm" id="cpAdd">＋</button></div>
    <div class="card warn small" id="painHint" hidden>Schmerz über 5: Training an dieser Stelle nicht fortsetzen und deiner Lehrkraft bzw. deinem Trainer Bescheid sagen.</div>`;
}
function cpRow(c) {
  return `<div class="row cp-row"><span class="grow small"><b>${esc(c.name)}</b></span><select data-cp="${c.id}" aria-label="Schmerz ${esc(c.name)}"><option value="">nicht gespürt</option>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<option value="${n}">${n}${n === 0 ? ' – kein Schmerz' : n === 3 ? ' – leicht' : n === 5 ? ' – mittel' : n === 7 ? ' – stark' : n === 10 ? ' – unerträglich' : ''}</option>`).join('')}</select></div>`;
}
/* verbindet die Bedienelemente und liefert eine Funktion, die die Werte ausliest */
function bindWellness(sh) {
  const st = { sl: 0, ei: 0, eo: 0, ed: 0, mk: null };
  $$('[data-scale]', sh).forEach(g => $$('button', g).forEach(b => b.onclick = () => {
    const k = g.dataset.scale, v = +b.dataset.v; st[k] = st[k] === v ? 0 : v;
    $$('button', g).forEach(x => x.classList.toggle('on', +x.dataset.v === st[k]));
    const l = $(`[data-scale-l="${k}"]`, sh); if (l) l.textContent = st[k] ? LABELS[k][st[k]] : 'optional – antippen zum Auswählen';
  }));
  $$('[data-toggle="mk"] button', sh).forEach(b => b.onclick = () => {
    const v = +b.dataset.v; st.mk = st.mk === v ? null : v; $$('[data-toggle="mk"] button', sh).forEach(x => x.classList.toggle('on', +x.dataset.v === st.mk));
  });
  const painCheck = () => { const hi = $$('[data-cp]', sh).some(x => x.value !== '' && +x.value > 5); $('#painHint', sh).hidden = !hi; };
  $('#cpList', sh).addEventListener('change', painCheck);
  $('#cpAdd', sh).onclick = () => {
    const n = $('#cpNew', sh).value.trim(); if (!n) return toast('Bitte die Beschwerde benennen, z. B. „Knie rechts“.');
    const c = { id: 'b' + uid(), name: n, start: today(), healed: null }; S.complaints.push(c); save();
    const none = $('#cpNone', sh); if (none) none.remove();
    $('#cpList', sh).insertAdjacentHTML('beforeend', cpRow(c)); $('#cpNew', sh).value = '';
  };
  return () => {
    const cp = {}; $$('[data-cp]', sh).forEach(x => { if (x.value !== '') cp[x.dataset.cp] = +x.value; });
    const vals = Object.values(cp); const out = { cp, pain: vals.length ? Math.max(...vals) : 0 };
    if (st.sl) out.sl = st.sl; if (st.ei) out.ei = st.ei; if (st.eo) out.eo = st.eo; if (st.ed) out.ed = st.ed; if (st.mk !== null) out.mk = !!st.mk;
    return out;
  };
}
function energyOf(l) { return l.ei || l.ed || 0; }
const byTimeDesc = (a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0);
/* Hinweis wie bei „Einfach festhalten“: die letzten 3 Einträge mit Energie-Angabe alle bei 1–2 */
function energyWarning() {
  const withE = S.log.filter(l => energyOf(l)).sort(byTimeDesc).slice(0, 3);
  if (withE.length === 3 && withE.every(l => energyOf(l) <= 2))
    return 'Mögliches Übertraining: Deine letzten drei Einträge zeigen wenig Energie. Gönn dir 1–2 Ruhetage, schlaf ausreichend und sprich mit deinem Trainer, wenn es so bleibt.';
  return '';
}
function complaintHistory(id) { return S.log.filter(l => l.cp && l.cp[id] != null).sort(byTimeDesc).reverse().map(l => ({ date: l.date, v: l.cp[id] })); }
function befindenLog(preDate) {
  openModal(`<h3>Befinden eintragen</h3><p class="small muted">Für Tage ohne Training. Alles ist freiwillig – so siehst du, ob deine Erholung reicht.</p>
    <label class="f" for="bdt">Datum</label><input id="bdt" type="date" value="${preDate || today()}" max="${today()}">
    ${wellnessHtml('day')}
    <label class="f" for="bn">Notiz</label><input id="bn" maxlength="200">
    <div class="btns"><button class="btn" id="bx">Abbrechen</button><button class="btn btn-primary" id="bs">Speichern</button></div>`, sh => {
    const read = bindWellness(sh);
    $('#bx', sh).onclick = closeModal;
    $('#bs', sh).onclick = () => {
      const w = read(); if (!w.sl && !w.ed && w.mk == null && !Object.keys(w.cp).length && !$('#bn', sh).value.trim()) return toast('Bitte mindestens einen Wert eintragen.');
      S.log.push({ id: uid(), ts: Date.now(), date: $('#bdt', sh).value || today(), type: 'befinden', dur: 0, rpe: 0, note: $('#bn', sh).value.trim(), ...w });
      S.log.sort(byTimeDesc); save(); closeModal(); toast('Befinden gespeichert'); route();
    };
  });
}
function viewComplaints() {
  setTitle('Beschwerden', true);
  const act = activeComplaints(), old = S.complaints.filter(c => c.healed);
  const card = c => { const h = complaintHistory(c.id), last = h[h.length - 1];
    return `<div class="card"><div class="row"><h3 class="grow">${esc(c.name)}</h3>${c.healed ? '<span class="badge ok">verheilt</span>' : last ? `<span class="badge ${last.v > 5 ? 'accent' : ''}">zuletzt ${last.v}/10</span>` : ''}</div>
      <p class="tiny">seit ${fmtDate(c.start)}${c.healed ? ' · verheilt am ' + fmtDate(c.healed) + ' · ' + (Math.round((new Date(c.healed) - new Date(c.start)) / 864e5) + 1) + ' Tage' : ''} · ${h.length} Einträge</p>
      ${sparkline(h.map(x => x.v))}
      ${h.length ? `<p class="small muted">${h.slice(-6).reverse().map(x => `${fmtDate(x.date)}: <b>${x.v}</b>`).join(' · ')}</p>` : '<p class="small muted">Noch kein Schmerzwert eingetragen.</p>'}
      <div class="btns">${c.healed ? `<button class="btn btn-sm" data-reopen="${c.id}">Wieder aktiv</button>` : `<button class="btn btn-sm btn-dark" data-heal="${c.id}">✓ Verheilt</button>`}<button class="btn btn-sm btn-danger" data-del="${c.id}">Löschen</button></div></div>`; };
  const v = V(`<p class="small muted" style="margin-top:6px">Eine Beschwerde bleibt aktiv, bis du sie als verheilt markierst. So siehst du den Verlauf über die Tage – auch für das Gespräch mit Lehrkraft, Arzt oder Physio.</p>
    <div class="row"><input id="ncName" maxlength="40" placeholder="Neue Beschwerde, z. B. Achillessehne links"><button class="btn btn-dark" id="ncAdd">＋</button></div>
    <h2>Aktiv</h2>${act.map(card).join('') || '<p class="muted small">Keine aktiven Beschwerden. 👍</p>'}
    ${old.length ? `<h2>Verheilt</h2>${old.slice().reverse().map(card).join('')}` : ''}
    <div class="card warn small">Bei starken oder zunehmenden Schmerzen: Training an dieser Stelle aussetzen und ärztlich abklären lassen.</div>`);
  $('#ncAdd', v).onclick = () => { const n = $('#ncName', v).value.trim(); if (!n) return toast('Bitte die Beschwerde benennen.'); S.complaints.push({ id: 'b' + uid(), name: n, start: today(), healed: null }); save(); route(); };
  $$('[data-heal]', v).forEach(b => b.onclick = () => { complaintById(b.dataset.heal).healed = today(); save(); toast('Als verheilt markiert ✓'); route(); });
  $$('[data-reopen]', v).forEach(b => b.onclick = () => { complaintById(b.dataset.reopen).healed = null; save(); route(); });
  $$('[data-del]', v).forEach(b => b.onclick = async () => { if (!await confirmBox('Beschwerde löschen? Die Schmerzwerte in den Einträgen bleiben erhalten.', 'Löschen', true)) return; S.complaints = S.complaints.filter(c => c.id !== b.dataset.del); save(); route(); });
}
/* ---------- Datensicherung: teilen oder herunterladen, mit Erinnerung ----------
   Fällig nach 14 Tagen ODER nach 15 neuen Tagebuch-Einträgen seit der letzten Sicherung
   (je nachdem, was zuerst eintritt) – wer viel trainiert, soll nicht erst nach einem Monat erinnert werden.
   Ab 45 Tagen ohne Sicherung gilt es als kritisch und wird deutlicher hervorgehoben. */
function newEntriesSinceBackup() { return S.log.length - (S.lastBackupLogCount || 0); }
function backupDue() {
  if (S.log.length < 5) return false;
  if (!S.lastBackup) return true;
  return (new Date(today()) - new Date(S.lastBackup)) / 864e5 >= 14 || newEntriesSinceBackup() >= 15;
}
function backupCritical() {
  if (!S.lastBackup) return S.log.length >= 15;
  return (new Date(today()) - new Date(S.lastBackup)) / 864e5 >= 45;
}
async function doBackup() {
  const name = `triteam-${today()}.json`; const json = JSON.stringify(S, null, 1);
  try {
    const file = new File([json], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'TriTeam – Datensicherung' });
      S.lastBackup = today(); S.lastBackupLogCount = S.log.length; save(); toast('Sicherung geteilt ✓'); route(); return;
    }
  } catch (e) { if (e && e.name === 'AbortError') return; /* sonst: Download */ }
  const blob = new Blob([json], { type: 'application/json' }); const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  S.lastBackup = today(); S.lastBackupLogCount = S.log.length; save(); toast('Sicherung gespeichert ✓'); route();
}

/* Serien-Flamme: je laenger die Serie, desto mehr Flammen - derselbe spielerische
   Belohnungs-Trick wie bei bekannten Lern-/Fitness-Apps, ohne neue Datenquelle. */
function streakFlame(n) { return n >= 8 ? '🔥🔥🔥' : n >= 4 ? '🔥🔥' : n >= 1 ? '🔥' : ''; }
function viewHome() {
  setTitle('TriTeam', false);
  const p = S.profile; const plan = S.activePlan && S.plans.find(x => x.id === S.activePlan.id);
  const wk = weekLoads(1)[0]; const sp = SPORTS[p.sport];
  const last12 = weekLoads(12);
  let streak = 0; { const ws = last12.slice().reverse(); if (!ws[0].count) ws.shift(); for (const w of ws) { if (w.count) streak++; else break; } }
  const warn = loadWarning(), ewarn = energyWarning(), act = activeComplaints();
  const tip = SAFETY_TIPS[S.tip % SAFETY_TIPS.length];
  let planHtml;
  if (S.wip) {
    const wp = S.plans.find(x => x.id === S.wip.planId);
    planHtml = `<div class="card hero"><div class="muted small">Training läuft</div><h3>${esc(S.wip.title)}</h3>
      <p class="muted small">${wp ? esc(wp.name) : ''}</p><a class="btn btn-primary btn-block" href="#workout" style="margin-top:8px">Weiter trainieren</a></div>`;
  } else if (plan) {
    const wkN = planWeek(plan); const di = nextDayIdx(plan); const dl = isDeload(plan, wkN);
    planHtml = `<div class="card hero"><div class="muted small">Aktiver Plan${plan.weeks ? ` · Woche ${Math.min(wkN, plan.weeks)}/${plan.weeks}` : ''}</div>
      <h3 style="margin:4px 0">${esc(plan.name)}</h3>
      <p class="muted small">Als Nächstes: <b>${esc(plan.days[di]?.n || '')}</b></p>
      ${dl ? '<p class="small"><span class="badge accent">Deload-Woche</span> Umfang etwa halbieren, Technik genießen.</p>' : ''}
      ${plan.weeks && wkN > plan.weeks ? '<p class="small"><span class="badge accent">Plan abgeschlossen</span> Zeit für den Retest im Leistungs-Check!</p>' : ''}
      <div class="btns"><button class="btn btn-primary" id="startNext">▶ Training starten</button><a class="btn" href="#plan-${plan.id}" style="flex:0 0 auto">Plan</a></div></div>`;
  } else {
    planHtml = `<div class="card"><h3>Noch kein aktiver Plan</h3><p class="muted small">Wähle einen Plan aus, öffne das Planarchiv oder scanne den QR-Code deines Trainers.</p>
      <div class="btns"><a class="btn btn-dark" href="#plans">Pläne</a><a class="btn" href="#scan">QR scannen</a></div></div>`;
  }
  const v = V(`
    <h2 style="margin-top:8px">${p.name ? 'Hi ' + esc(p.name) + '!' : 'Hi!'} ${sp ? sp.icon : ''}</h2>
    ${planHtml}
    <div class="stats">
      <div class="stat"><b>${wk.count}</b><span>Einheiten diese Woche</span></div>
      <div class="stat"><b>${wk.min}</b><span>Minuten</span></div>
      <div class="stat"><b>${streak}${streakFlame(streak) ? ' ' + streakFlame(streak) : ''}</b><span>Wochen in Folge</span></div>
    </div>
    <div class="streak-row" title="Trainingswochen der letzten 12 Wochen (aktuelle Woche rechts)">${last12.map((w, i) => `<span class="streak-dot ${w.count ? 'on' : ''} ${i === last12.length - 1 ? 'cur' : ''}"></span>`).join('')}</div>
    ${(() => { const k = kmOfWeek(wk.key); const f = v => v ? (Math.round(v * 10) / 10).toLocaleString('de-DE') : '–';
      return `<div class="stats" style="margin-top:8px">${Object.keys(DISC).map(d => `<div class="stat"><b>${f(k[d])}</b><span>${DISC[d].icon} km</span></div>`).join('')}</div>`; })()}
    ${warn ? `<div class="card warn small">⚠️ ${esc(warn)}</div>` : ''}
    ${ewarn ? `<div class="card warn small">🔋 ${esc(ewarn)}</div>` : ''}
    ${backupDue() ? `<div class="card row ${backupCritical() ? 'warn' : ''}" style="margin-top:14px"><div class="grow"><b>${backupCritical() ? '⚠️ Dringend: Datensicherung überfällig' : '💾 Zeit für eine Datensicherung'}</b><div class="small muted">${S.lastBackup ? 'Letzte Sicherung am ' + fmtDate(S.lastBackup) : 'Noch keine Sicherung'} – schützt dein Tagebuch beim Handywechsel oder wenn der Browser-Speicher geleert wird.</div></div><button class="btn ${backupCritical() ? 'btn-primary' : 'btn-dark'} btn-sm" id="homeBak">Sichern</button></div>` : ''}
    ${updateInfo ? `<div class="card row tip"><div class="grow"><b>🔄 Update verfügbar</b><div class="small muted">Version ${esc(updateInfo.version)} ist da. Deine Daten bleiben erhalten.</div></div><button class="btn btn-primary btn-sm" id="homeUp">Aktualisieren</button></div>` : ''}
    ${eventHints().map(h => `<div class="card ${h.cls || ''} small" ${h.go ? `data-go="${h.go}" style="cursor:pointer"` : ''}>${h.html}</div>`).join('')}
    ${S.profile.trainer && S.kader.length ? (() => { const ev = S.kader.map(a => evalReport(a.reports[0]).lvl); return `<a class="item" href="#kader"><div class="grow"><div class="t">👥 Kader: ${S.kader.length} Athleten</div><div class="s"><span style="color:${AMPEL.rot.c}">● ${ev.filter(x => x === 'rot').length} rot</span> · <span style="color:${AMPEL.gelb.c}">● ${ev.filter(x => x === 'gelb').length} gelb</span> · <span style="color:${AMPEL.gruen.c}">● ${ev.filter(x => x === 'gruen').length} grün</span></div></div>${CHEV}</a>`; })() : ''}
    ${act.length ? `<a class="item" href="#beschwerden"><div class="grow"><div class="t">🩹 Aktive Beschwerden</div><div class="s">${act.map(c => { const h = complaintHistory(c.id), l = h[h.length - 1]; return esc(c.name) + (l ? ' (zuletzt ' + l.v + '/10)' : ''); }).join(' · ')}</div></div>${CHEV}</a>` : ''}
    <div class="grid2">
      <button class="btn" id="qLog">＋ Training eintragen</button>
      <button class="btn" id="qBef">🌙 Befinden (Pausetag)</button>
      <a class="btn" href="#tests">⏱ Leistungs-Check</a>
      <a class="btn" href="#scan">▣ QR scannen</a>
    </div>
    ${isStandalone() ? '' : `<div class="card row" data-install style="margin-top:14px"><div class="grow"><b>📲 Als App installieren</b><div class="small muted">Vollbild, Start vom Homescreen, auch offline.</div></div><button class="btn btn-primary btn-sm" id="homeInst">Installieren</button></div>`}
    ${activeGoals().length ? goalCard(activeGoals()[0], true) : `<a class="item" href="#ziele"><div class="grow"><div class="t">🎯 Setz dir ein Ziel</div><div class="s">Mit Countdown und Fortschritt aus dem Leistungs-Check</div></div>${CHEV}</a>`}
    <div class="card tip small" style="margin-top:14px"><b>Tipp:</b> ${esc(tip)}</div>
    ${S.log.length ? `<h2>Zuletzt</h2>${S.log.slice(0, 3).map(logItem).join('')}` : ''}
  `);
  S.tip = (S.tip || 0) + 1; save();
  if ($('#startNext', v)) $('#startNext', v).onclick = () => startWorkout(plan.id, nextDayIdx(plan));
  $('#qLog', v).onclick = () => manualLog();
  $('#qBef', v).onclick = () => befindenLog();
  if ($('#homeUp', v)) $('#homeUp', v).onclick = showUpdate;
  $$('[data-go]', v).forEach(el => el.onclick = () => go(el.dataset.go));
  if ($('#homeBak', v)) $('#homeBak', v).onclick = doBackup;
  if ($('#homeInst', v)) $('#homeInst', v).onclick = showInstall;
}

/* ================= Pläne ================= */
function viewPlans() {
  setTimeout(() => { const b = $('#pfImp'); if (b) b.onclick = importPlanFile; }, 0);
  setTitle('Trainingspläne', false);
  const act = S.activePlan && S.activePlan.id;
  V(`
    <div class="btns"><a class="btn btn-dark" href="#edit-new">＋ Neuer Plan</a><a class="btn" href="#templates">Vorlagen</a><a class="btn" href="#scan">▣ Scannen</a><button class="btn" id="pfImp">📄 Datei</button><a class="btn" href="#archiv">🔐 Planarchiv</a></div>
    ${S.plans.length ? S.plans.map(p => `<a class="item" href="#plan-${p.id}">
        <div class="grow"><div class="t">${esc(p.name)} ${p.id === act ? '<span class="badge accent">aktiv</span>' : ''}</div>
        <div class="s">${p.days.length} ${p.days.length === 1 ? 'Einheit' : 'Einheiten'}${p.weeks ? ' · ' + p.weeks + ' Wochen' : ''} · ${p.src ? esc(p.src) : 'eigener Plan'}</div></div>
        ${sportBadge(p.sport)}${CHEV}</a>`).join('')
    : `<div class="empty"><div class="big">📋</div><p>Noch keine Pläne. Lege einen an, nimm eine Vorlage oder scanne einen QR-Code.</p></div>`}
  `);
}

function viewTemplates() {
  setTitle('Vorlagen', true);
  const order = [S.profile.sport, '', ...Object.keys(SPORTS).filter(k => k !== S.profile.sport)];
  const sorted = TEMPLATES.slice().sort((a, b) => order.indexOf(a.sport) - order.indexOf(b.sport));
  const v = V(`<p class="muted small">Vorlagen sind Startpunkte – nach dem Hinzufügen kannst du alles anpassen.</p>
    <div id="webTpl">${IS_WEB && !window.AVG_PREVIEW ? '<p class="tiny">Vorlagen des Trainers werden geladen …</p>' : ''}</div>
    <h2>Vorlagen der App</h2>
    ${sorted.map(t => `<div class="card"><div class="row"><div class="grow"><h3>${esc(t.name)}</h3></div>${sportBadge(t.sport)}</div>
      <p class="small muted">${esc(t.notes)}</p>
      <p class="tiny">${t.days.map(d => esc(d.n) + ' (' + d.i.length + ' Übungen)').join(' · ')}</p>
      <button class="btn btn-sm btn-dark" data-t="${t.tid}">＋ Hinzufügen</button></div>`).join('')}`);
  $$('[data-t]', v).forEach(b => b.onclick = () => {
    const p = planFromTemplate(TEMPLATES.find(t => t.tid === b.dataset.t)); S.plans.unshift(p); save();
    toast('Plan hinzugefügt'); go('#plan-' + p.id);
  });
  showWebTemplates();
}

function viewPlan(id) {
  const p = S.plans.find(x => x.id === id); if (!p) return go('#plans');
  setTitle(p.name, true);
  const active = S.activePlan && S.activePlan.id === p.id; const wk = planWeek(p);
  const v = V(`
    <div class="row wrap" style="margin-top:6px">${sportBadge(p.sport)} ${p.weeks ? `<span class="badge">${p.weeks} Wochen</span>` : '<span class="badge">Dauerprogramm</span>'}
      ${p.dl ? `<span class="badge">Deload jede ${p.dl}. Woche</span>` : ''} ${active ? `<span class="badge accent">aktiv · Woche ${wk}</span>` : ''}</div>
    ${p.notes ? `<p class="muted small" style="white-space:pre-line">${esc(p.notes)}</p>` : ''}
    ${p.src ? `<p class="tiny">Quelle: ${esc(p.src)}</p>` : ''}
    <div class="btns">
      ${active ? '<button class="btn" id="deact">Nicht mehr aktiv</button>' : '<button class="btn btn-dark" id="act">Als aktiven Plan setzen</button>'}
      <a class="btn" href="#share-${p.id}">▣ Per QR teilen</a><button class="btn" id="pfExp">📄 Als Datei</button>
    </div>
    ${p.days.map((d, di) => `<div class="card day">
      <div class="day-h"><h3 class="grow">${esc(d.n)}${volBadges(dayVols(d), dayMins(d))}</h3><button class="btn btn-sm" data-timer-start="${di}">⏱ Timer</button><button class="btn btn-sm btn-primary" data-start="${di}">▶ Start</button></div>
      ${d.i.map((it, k) => `<div class="ex-row"><span class="num">${k + 1}</span><div class="grow">
        <a href="#ex-${rid(it.ex)}" style="text-decoration:none"><b>${esc(ex(it.ex).n)}</b></a>
        <div class="small muted">${esc(it.sets)} × ${esc(it.reps)}${it.rest ? ' · Pause ' + esc(it.rest) + ' s' : ''}${it.load ? ' · ' + esc(it.load) : ''}</div>
        ${it.note ? `<div class="tiny">${esc(it.note)}</div>` : ''}</div>${catDot(ex(it.ex).cat)}</div>`).join('') || '<p class="muted small">Keine Übungen</p>'}
    </div>`).join('')}
    <div class="btns"><a class="btn" href="#edit-${p.id}">✎ Bearbeiten</a><button class="btn" id="dup">Duplizieren</button><button class="btn btn-danger" id="del">Löschen</button></div>
  `);
  $$('[data-start]', v).forEach(b => b.onclick = () => startWorkout(p.id, +b.dataset.start));
  $$('[data-timer-start]', v).forEach(b => b.onclick = () => timerSetup(p.id, +b.dataset.timerStart));
  if ($('#act', v)) $('#act', v).onclick = () => { S.activePlan = { id: p.id, start: today() }; save(); toast('Aktiver Plan gesetzt – Woche 1 beginnt heute'); route(); };
  if ($('#deact', v)) $('#deact', v).onclick = () => { S.activePlan = null; save(); route(); };
  $('#pfExp', v).onclick = () => exportPlanFile(p);
  $('#dup', v).onclick = () => { const c = clone(p); c.id = uid(); c.name += ' (Kopie)'; c.src = ''; S.plans.unshift(c); save(); go('#plan-' + c.id); };
  $('#del', v).onclick = async () => {
    if (!await confirmBox(`„${p.name}“ wirklich löschen?`, 'Löschen', true)) return;
    S.plans = S.plans.filter(x => x.id !== p.id); if (S.activePlan && S.activePlan.id === p.id) S.activePlan = null; save(); go('#plans');
  };
}

/* ---------- Plan-Editor ---------- */
let draft = null;
function viewEdit(id) {
  if (!draft || draft._for !== id) {
    const src = id === 'new' ? null : S.plans.find(x => x.id === id);
    if (id !== 'new' && !src) return go('#plans');
    draft = src ? clone(src) : { id: uid(), name: '', sport: S.profile.sport, weeks: 6, dl: 4, notes: '', src: '', created: today(), days: [{ n: 'Einheit A', i: [] }] };
    draft._for = id;
  }
  setTitle(id === 'new' ? 'Neuer Plan' : 'Plan bearbeiten', true);
  renderEdit();
}
function renderEdit() {
  const d = draft;
  const v = V(`
    <label class="f" for="pn">Name</label><input id="pn" maxlength="60" value="${esc(d.name)}" placeholder="z. B. Sprungkraft Herbst">
    <div class="grid2">
      <div><label class="f" for="psp">Sportart</label><select id="psp"><option value="">Allgemein</option>${Object.entries(SPORTS).map(([k, s]) => `<option value="${k}" ${d.sport === k ? 'selected' : ''}>${s.name}</option>`).join('')}</select></div>
      <div><label class="f" for="pw">Dauer (Wochen, 0 = offen)</label><input id="pw" type="number" min="0" max="52" inputmode="numeric" value="${d.weeks}"></div>
    </div>
    <label class="f" for="pdl">Deload (leichtere Woche) alle … Wochen (0 = keine)</label><input id="pdl" type="number" min="0" max="12" inputmode="numeric" value="${d.dl}">
    <label class="f" for="pno">Hinweise</label><textarea id="pno" maxlength="600">${esc(d.notes)}</textarea>
    ${d.days.map((day, di) => `<div class="card">
      <div class="row"><input class="grow" data-dn="${di}" value="${esc(day.n)}" maxlength="40" aria-label="Name der Einheit" style="font-weight:700">
        <button class="btn btn-sm btn-danger" data-deld="${di}" aria-label="Einheit löschen">✕</button></div>
      ${day.i.map((it, k) => `<div class="ed-item">
        <div class="row">${catDot(ex(it.ex).cat)}<b class="grow">${esc(ex(it.ex).n)}</b>
          <button class="btn btn-sm" data-up="${di}.${k}" aria-label="nach oben">↑</button>
          <button class="btn btn-sm" data-down="${di}.${k}" aria-label="nach unten">↓</button>
          <button class="btn btn-sm btn-danger" data-rm="${di}.${k}" aria-label="entfernen">✕</button></div>
        <div class="ed-grid">
          <div><div class="mini-l">Sätze</div><input data-f="sets" data-k="${di}.${k}" type="number" min="1" max="20" inputmode="numeric" value="${esc(it.sets)}"></div>
          <div><div class="mini-l">Wdh. / Dauer</div><input data-f="reps" data-k="${di}.${k}" maxlength="24" value="${esc(it.reps)}" placeholder="10 · 8–12 · 30 s · 5 min"></div>
          <div><div class="mini-l">Pause s</div><input data-f="rest" data-k="${di}.${k}" type="number" min="0" max="600" inputmode="numeric" value="${esc(it.rest)}"></div>
        </div>
        <div class="ed-grid2">
          <div><div class="mini-l">Intensität / Gewicht</div><input data-f="load" data-k="${di}.${k}" maxlength="30" value="${esc(it.load)}" placeholder="z. B. RPE 7, 8 kg"></div>
          <div><div class="mini-l">Hinweis</div><input data-f="note" data-k="${di}.${k}" maxlength="80" value="${esc(it.note)}"></div>
        </div></div>`).join('')}
      <button class="btn btn-sm btn-block" data-add="${di}">＋ Übung hinzufügen</button>
    </div>`).join('')}
    <button class="btn btn-block" id="addDay">＋ Einheit (Trainingstag) hinzufügen</button>
    <div class="btns" style="margin-top:16px"><button class="btn" id="cancel">Abbrechen</button><button class="btn btn-primary" id="savePlan">Speichern</button></div>
  `);
  const sync = () => {
    d.name = $('#pn', v).value; d.sport = $('#psp', v).value;
    d.weeks = Math.max(0, parseInt($('#pw', v).value) || 0); d.dl = Math.max(0, parseInt($('#pdl', v).value) || 0); d.notes = $('#pno', v).value;
    $$('[data-dn]', v).forEach(i => { d.days[+i.dataset.dn].n = i.value; });
    $$('[data-f]', v).forEach(i => { const [a, b] = i.dataset.k.split('.').map(Number); let val = i.value;
      if (i.dataset.f === 'sets') val = Math.max(1, parseInt(val) || 1); if (i.dataset.f === 'rest') val = Math.max(0, parseInt(val) || 0);
      d.days[a].i[b][i.dataset.f] = val; });
  };
  v.oninput = sync;
  const k2 = s => s.split('.').map(Number);
  $$('[data-rm]', v).forEach(b => b.onclick = () => { sync(); const [a, c] = k2(b.dataset.rm); d.days[a].i.splice(c, 1); renderEdit(); });
  $$('[data-up]', v).forEach(b => b.onclick = () => { sync(); const [a, c] = k2(b.dataset.up); if (c > 0) { const L = d.days[a].i; [L[c - 1], L[c]] = [L[c], L[c - 1]]; } renderEdit(); });
  $$('[data-down]', v).forEach(b => b.onclick = () => { sync(); const [a, c] = k2(b.dataset.down); const L = d.days[a].i; if (c < L.length - 1) [L[c + 1], L[c]] = [L[c], L[c + 1]]; renderEdit(); });
  $$('[data-deld]', v).forEach(b => b.onclick = async () => { sync(); if (d.days.length === 1) return toast('Ein Plan braucht mindestens eine Einheit.');
    if (d.days[+b.dataset.deld].i.length && !await confirmBox('Einheit mit allen Übungen löschen?', 'Löschen', true)) return; d.days.splice(+b.dataset.deld, 1); renderEdit(); });
  $$('[data-add]', v).forEach(b => b.onclick = () => { sync(); pickExercise(e => { const di = +b.dataset.add;
    d.days[di].i.push({ ex: e.id, sets: e.def ? e.def[0] : 3, reps: e.def ? e.def[1] : '10', rest: e.def ? e.def[2] : 60, load: '', note: '' }); renderEdit();
    setTimeout(() => $$('[data-add]')[di]?.scrollIntoView({ block: 'center' }), 30); }); });
  $('#addDay', v).onclick = () => { sync(); d.days.push({ n: 'Einheit ' + String.fromCharCode(65 + d.days.length), i: [] }); renderEdit(); };
  $('#cancel', v).onclick = () => { const f = d._for; draft = null; go(f === 'new' ? '#plans' : '#plan-' + f); };
  $('#savePlan', v).onclick = () => {
    sync(); if (!d.name.trim()) return toast('Bitte gib dem Plan einen Namen.');
    const f = d._for; delete d._for; d.name = d.name.trim();
    const idx = S.plans.findIndex(x => x.id === d.id); if (idx >= 0) S.plans[idx] = d; else S.plans.unshift(d);
    save(); draft = null; toast('Plan gespeichert'); location.replace('#plan-' + d.id); void f;
  };
}

/* ---------- Übungsauswahl ---------- */
function exFilterHtml(cat, sp) {
  return `<div class="chips" id="fc"><button class="chip ${!cat ? 'on' : ''}" data-c="">Alle</button>${Object.entries(CATS).map(([k, c]) => `<button class="chip ${cat === k ? 'on' : ''}" data-c="${k}">${c.name}</button>`).join('')}</div>
    <div class="chips" id="fs"><button class="chip ${!sp ? 'on' : ''}" data-s="">Alle Sportarten</button>${Object.entries(SPORTS).map(([k, s]) => `<button class="chip ${sp === k ? 'on' : ''}" data-s="${k}">${s.icon} ${s.name}</button>`).join('')}</div>`;
}
function filterEx(q, cat, sp) {
  q = q.trim().toLowerCase();
  return allEx().filter(e => (!cat || e.cat === cat) && (!sp || sp === 'k' || !e.sp || e.sp.includes(sp) || e.custom) && (!q || (e.n + ' ' + (e.d || '') + ' ' + (e.eq || '')).toLowerCase().includes(q)));
}
function exItem(e, tag = 'a') {
  return `<${tag} class="item" ${tag === 'a' ? `href="#ex-${rid(e.id)}"` : `data-pick="${esc(e.id)}"`}>${catDot(e.cat)}<div class="grow"><div class="t">${esc(e.n)}</div>
    <div class="s">${esc((CATS[e.cat] || {}).name || '')}${e.eq ? ' · ' + esc(e.eq) : ''}${e.custom ? ' · eigene Übung' : ''}</div></div>${tag === 'a' ? CHEV : '<span class="badge">＋</span>'}</${tag}>`;
}
function pickExercise(cb) {
  let cat = '', sp = S.profile.sport, q = '';
  openModal(`<h3>Übung auswählen</h3><input id="pq" placeholder="Suchen …" autocomplete="off">${exFilterHtml(cat, sp)}<div id="pl"></div>`, sh => {
    const draw = () => { $('#pl', sh).innerHTML = filterEx(q, cat, sp).map(e => exItem(e, 'div')).join('') || '<p class="muted">Keine Treffer</p>';
      $$('[data-pick]', sh).forEach(el => el.onclick = () => { closeModal(); cb(ex(el.dataset.pick)); }); };
    $('#pq', sh).oninput = e => { q = e.target.value; draw(); };
    $$('#fc .chip', sh).forEach(b => b.onclick = () => { cat = b.dataset.c; $$('#fc .chip', sh).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    $$('#fs .chip', sh).forEach(b => b.onclick = () => { sp = b.dataset.s; $$('#fs .chip', sh).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    draw();
  });
}

/* ================= Übungsbibliothek ================= */
let libState = { q: '', cat: '', sp: null };
function viewLib() {
  setTitle('Übungen', false);
  if (libState.sp === null) libState.sp = S.profile.sport;
  const v = V(`<input id="lq" placeholder="Übung suchen …" value="${esc(libState.q)}" autocomplete="off" style="margin-top:4px">${exFilterHtml(libState.cat, libState.sp)}
    <div id="ll"></div><button class="btn btn-block" id="newEx" style="margin-top:10px">＋ Eigene Übung anlegen</button>`);
  const draw = () => { const L = filterEx(libState.q, libState.cat, libState.sp); $('#ll', v).innerHTML = `<p class="tiny">${L.length} Übungen</p>` + L.map(e => exItem(e)).join(''); };
  $('#lq', v).oninput = e => { libState.q = e.target.value; draw(); };
  $$('#fc .chip', v).forEach(b => b.onclick = () => { libState.cat = b.dataset.c; $$('#fc .chip', v).forEach(x => x.classList.toggle('on', x === b)); draw(); });
  $$('#fs .chip', v).forEach(b => b.onclick = () => { libState.sp = b.dataset.s; $$('#fs .chip', v).forEach(x => x.classList.toggle('on', x === b)); draw(); });
  $('#newEx', v).onclick = () => editCustomEx();
  draw();
}
function editCustomEx(e) {
  const x = e || { id: 'c_' + uid(), n: '', cat: 'kraft', eq: '', d: '', c: [], sp: '', custom: true, def: [3, '10', 60] };
  openModal(`<h3>${e ? 'Eigene Übung bearbeiten' : 'Eigene Übung'}</h3>
    <label class="f" for="cn">Name</label><input id="cn" maxlength="50" value="${esc(x.n)}">
    <div class="grid2"><div><label class="f" for="cc">Kategorie</label><select id="cc">${Object.entries(CATS).map(([k, c]) => `<option value="${k}" ${x.cat === k ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div>
    <div><label class="f" for="ce">Material</label><input id="ce" maxlength="40" value="${esc(x.eq)}"></div></div>
    <label class="f" for="cd">Ausführung</label><textarea id="cd" maxlength="500">${esc(x.d)}</textarea>
    <label class="f" for="ck">Technik-Tipps (eine pro Zeile)</label><textarea id="ck" maxlength="300">${esc((x.c || []).join('\n'))}</textarea>
    <div class="btns"><button class="btn" id="cx">Abbrechen</button><button class="btn btn-primary" id="cs">Speichern</button></div>`, sh => {
    $('#cx', sh).onclick = closeModal;
    $('#cs', sh).onclick = () => {
      const n = $('#cn', sh).value.trim(); if (!n) return toast('Name fehlt');
      Object.assign(x, { n, cat: $('#cc', sh).value, eq: $('#ce', sh).value.trim(), d: $('#cd', sh).value.trim(), c: $('#ck', sh).value.split('\n').map(s => s.trim()).filter(Boolean) });
      if (!e) S.customEx.push(x); save(); closeModal(); toast('Übung gespeichert'); route();
    };
  });
}
function viewEx(id) {
  const e = ex(id); setTitle(e.n, true);
  const sp = (e.sp || '').split('').filter(k => SPORTS[k]);
  const hist = exerciseHistory(id).slice(0, 5);
  const v = V(`
    <div class="row wrap" style="margin-top:6px"><span class="badge" style="background:${(CATS[e.cat] || CATS.kraft).color};color:#fff">${esc((CATS[e.cat] || {}).name)}</span>
      ${sp.map(k => `<span class="badge">${SPORTS[k].icon} ${SPORTS[k].name}</span>`).join('')}</div>
    ${e.eq ? `<p class="small muted">Material: ${esc(e.eq)}</p>` : ''}
    ${e.def && !e.custom ? `<p class="small">Standard: <b>${esc(e.def[0])} × ${esc(e.def[1])}</b>${e.def[2] ? ', Pause ' + e.def[2] + ' s' : ''}</p>` : ''}
    <div class="card"><h3>Ausführung</h3><p>${esc(e.d) || '<span class="muted">–</span>'}</p></div>
    ${e.c && e.c.length ? `<div class="card"><h3>Darauf achten</h3><ul class="cue">${e.c.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
    ${e.e || e.h ? `<div class="card"><h3>Anpassen</h3>${e.e ? `<p>⬇️ <b>Leichter:</b> ${esc(e.e)}</p>` : ''}${e.h ? `<p>⬆️ <b>Schwerer:</b> ${esc(e.h)}</p>` : ''}</div>` : ''}
    ${hist.length ? `<div class="card"><h3>Deine letzten Einheiten</h3>${hist.map(h => `<p class="small"><b>${fmtDate(h.date)}</b>: ${esc(h.txt)}</p>`).join('')}</div>` : ''}
    <div class="card warn small">Bei Schmerzen abbrechen. Saubere Technik geht immer vor mehr Gewicht oder Tempo.</div>
    <div class="btns"><button class="btn btn-dark" id="toPlan">＋ Zu einem Plan hinzufügen</button>
      ${e.custom ? '<button class="btn" id="edEx">Bearbeiten</button><button class="btn btn-danger" id="rmEx">Löschen</button>' : ''}</div>
  `);
  $('#toPlan', v).onclick = () => {
    if (!S.plans.length) return toast('Lege zuerst einen Plan an.');
    openModal(`<h3>Zu welchem Plan / welcher Einheit?</h3>${S.plans.map(p => p.days.map((d, di) => `<div class="item" data-p="${p.id}" data-d="${di}"><div class="grow"><div class="t">${esc(p.name)}</div><div class="s">${esc(d.n)}</div></div><span class="badge">＋</span></div>`).join('')).join('')}`, sh => {
      $$('[data-p]', sh).forEach(el => el.onclick = () => {
        const p = S.plans.find(x => x.id === el.dataset.p);
        p.days[+el.dataset.d].i.push({ ex: e.id, sets: e.def ? e.def[0] : 3, reps: e.def ? e.def[1] : '10', rest: e.def ? e.def[2] : 60, load: '', note: '' });
        save(); closeModal(); toast('Hinzugefügt zu „' + p.name + '“');
      });
    });
  };
  if (e.custom) {
    $('#edEx', v).onclick = () => editCustomEx(e);
    $('#rmEx', v).onclick = async () => {
      if (S.plans.some(p => p.days.some(d => d.i.some(i => i.ex === e.id)))) return toast('Die Übung wird noch in einem Plan verwendet.');
      if (!await confirmBox('Eigene Übung löschen?', 'Löschen', true)) return;
      S.customEx = S.customEx.filter(x => x.id !== e.id); save(); go('#lib');
    };
  }
}
function exerciseHistory(id) {
  const out = [];
  for (const l of S.log) {
    const it = (l.items || []).find(i => i.ex === id); if (!it) continue;
    const sets = it.sets.filter(s => s.done);
    if (!sets.length) continue;
    const e = ex(id); out.push({ date: l.date, sets, txt: sets.map(s => setText(e, { reps: (l.items.find(i => i.ex === id).target || {}).reps || '' }, s)).join(' | ') });
  }
  return out;
}

/* ================= Training ================= */
async function startWorkout(planId, dayIdx) {
  if (S.wip) {
    if (!await confirmBox('Es läuft noch ein Training. Verwerfen und neu starten?', 'Neu starten', true)) { go('#workout'); return; }
  }
  const p = S.plans.find(x => x.id === planId); const d = p.days[dayIdx];
  const wk = planWeek(p); const dl = isDeload(p, wk);
  S.wip = { planId, dayIdx, title: d.n, start: Date.now(), deload: dl,
    items: d.i.map(it => {
      const h = exerciseHistory(it.ex)[0]; let n = parseInt(it.sets) || 1; if (dl) n = Math.max(1, Math.ceil(n / 2));
      const repGuess = isDistance(it.reps) ? '' : String(it.reps).match(/^\d+/) ? String(it.reps).match(/^\d+/)[0] : '';
      return { ex: it.ex, target: it, sets: Array.from({ length: n }, (_, k) => ({ r: h && h.sets[k] ? h.sets[k].r : repGuess, kg: h && h.sets[k] ? h.sets[k].kg || '' : '', pn: '', done: false })) };
    }) };
  save(); go('#workout');
}
/* Welche Eingaben passen zu dieser Übung? a = erste Spalte (Wdh./Sekunden/Minuten), b = zweite Spalte (kg, Schmerz) oder keine */
function exMeasure(e, t) {
  const reps = String(t.reps || ''), name = String(e.n || ''), load = String(t.load || '');
  const isMin = /\bmin\b/i.test(reps), timed = isTimed(reps);
  if (!timed && isDistance(reps)) return { a: { h: 'Zeit (Min:Sek)', ph: 'z. B. 1:25', unit: '', im: 'text' }, b: null };
  const side = /bein/i.test(reps) ? ' je Bein' : /arm/i.test(reps) ? ' je Arm' : /seite/i.test(reps) ? ' je Seite' : '';
  const a = timed ? { h: (isMin ? 'Minuten' : 'Sekunden') + side, ph: isMin ? 'min' : 's', unit: isMin ? ' min' : ' s' }
    : { h: side ? 'Wdh.' + side : 'Wiederholungen', ph: 'Anzahl', unit: '' };
  if (/schmerz/i.test(name)) return { a, b: { key: 'pn', h: 'Schmerz 0–10', ph: '0–10', max: 10 } };
  /* Gewicht-Spalte: freie Gewichte, Zusatzlast und Kraftgeräte (Maschinen, Pressen, Zugapparate) – Name, Material oder Intensität */
  const wtxt = String(e.eq || '') + ' ' + name + ' ' + load;
  const weighted = (/hantel|kettlebell|gewicht|rucksack|medizinball|zusatzlast|maschine|presse|latzug|kabelzug|seilzug|zugturm|kraftstation|kraftgerät|multipresse|smith/i.test(wtxt) && !/ergometer|eigengewicht|körpergewicht/i.test(String(e.eq || '') + ' ' + name)) || /\bkg\b/i.test(load);
  if (weighted) return { a, b: { key: 'kg', h: /medizinball/i.test(String(e.eq || '')) ? 'Ball (kg)' : 'Gewicht (kg)', ph: 'kg', max: 300 } };
  return { a, b: null };
}
function setText(e, t, st) {
  const m = exMeasure(e, t);
  return (st.r ? st.r + m.a.unit : '–') + (st.kg ? ' × ' + st.kg + ' kg' : '') + (st.pn !== undefined && st.pn !== '' ? ' · Schmerz ' + st.pn : '');
}
function isDistance(reps) { return /\d\s*(m|km)\b/i.test(String(reps)); }
function distRange(reps) {
  const m = /(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*(km|m)\b/i.exec(String(reps)); if (!m) return null;
  const f = m[3].toLowerCase() === 'km' ? 1000 : 1, n = x => parseFloat(x.replace(',', '.')) * f;
  const a = n(m[1]), b = m[2] ? n(m[2]) : a; return [Math.min(a, b), Math.max(a, b)];
}
function metersOf(list) { // list: [{sets, reps}]
  let lo = 0, hi = 0, any = false;
  list.forEach(x => { const r = distRange(x.reps); if (!r) return; any = true; lo += x.sets * r[0]; hi += x.sets * r[1]; });
  return any ? [Math.round(lo), Math.round(hi)] : null;
}
function fmtM(v) { return v.toLocaleString('de-DE') + ' m'; }
function fmtMR(r) { return r[0] === r[1] ? fmtM(r[1]) : r[0].toLocaleString('de-DE') + '–' + fmtM(r[1]); }
function dayMeters(d) { return metersOf(d.i.map(it => ({ sets: +it.sets || 0, reps: it.reps }))); }
/* Umfang je Disziplin (Triathlon): s = Schwimmen (m), r = Rad, l = Lauf (ab 1000 m in km) */
const DISC = { s: { icon: '🏊', n: 'Schwimmen' }, r: { icon: '🚴', n: 'Rad' }, l: { icon: '🏃', n: 'Lauf' } };
function discOf(id) {
  const e = ex(id);
  if (e.cat === 'rad') return 'r'; if (e.cat === 'lauf' || e.cat === 'koppel') return 'l'; if (e.cat === 'wasser') return 's';
  if (e.sp === 'r' || e.sp === 'l') return e.sp; return 's';
}
function volOf(list) { // list: [{ex, sets, reps}] -> { s: [lo, hi], r: …, l: … }
  const o = {};
  Object.keys(DISC).forEach(k => { const m = metersOf(list.filter(x => discOf(x.ex) === k)); if (m) o[k] = m; });
  return o;
}
function dayVols(d) { return volOf(d.i.map(it => ({ ex: it.ex, sets: +it.sets || 0, reps: it.reps }))); }
function fmtKm(v) { return (Math.round(v / 100) / 10).toLocaleString('de-DE') + ' km'; }
function fmtVol(k, r) { if (k === 's' || r[1] < 1000) return fmtMR(r); return r[0] === r[1] ? fmtKm(r[1]) : (Math.round(r[0] / 100) / 10).toLocaleString('de-DE') + '–' + fmtKm(r[1]); }
/* Minuten der Ausdauer-Einheiten je Disziplin (z. B. „60 min GA1“), damit Zeit-Einheiten im Umfang erscheinen */
const ENDU = { wasser: 's', rad: 'r', lauf: 'l', koppel: 'l' };
function dayMins(d) {
  const o = {};
  d.i.forEach(it => { const k = ENDU[ex(it.ex).cat]; const m = /(\d+)(?:\s*[–-]\s*(\d+))?\s*min\b/i.exec(String(it.reps)); if (!k || !m) return; o[k] = (o[k] || 0) + (+it.sets || 1) * +(m[2] || m[1]); });
  return o;
}
function fmtMin(v) { return v >= 60 ? Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') + ' h' : v + ' min'; }
function volParts(o, t = {}) { return Object.keys(DISC).filter(k => o[k] || t[k]).map(k => [k, [t[k] ? fmtMin(t[k]) : '', o[k] ? fmtVol(k, o[k]) : ''].filter(Boolean).join(' + ')]); }
function volTxt(o, t) { return volParts(o, t).map(([k, v]) => DISC[k].icon + ' ' + v).join(' · '); }
function volBadges(o, t) { return volParts(o, t).map(([k, v]) => `<span class="badge" style="margin-left:6px;vertical-align:middle">${DISC[k].icon} ${v}</span>`).join(''); }
/* Welche Disziplinen kommen in einer Einheit vor? (für die Strecken-Eingabe nach dem Training) */
function dayDiscs(items) {
  const set = new Set();
  items.forEach(it => { const e = ex(it.ex); if (e.cat === 'wasser') set.add('s'); else if (e.cat === 'rad') set.add('r'); else if (e.cat === 'lauf') set.add('l'); else if (e.cat === 'koppel') { if (/r/.test(e.sp)) set.add('r'); set.add('l'); } });
  Object.keys(volOf(items)).forEach(k => set.add(k));
  return Object.keys(DISC).filter(k => set.has(k));
}
function kmInputs(discs, pre = {}) {
  return discs.map(k => `<div><label class="f" for="km_${k}">${DISC[k].icon} ${DISC[k].n} (km)</label><input id="km_${k}" data-km="${k}" inputmode="decimal" placeholder="km" value="${pre[k] != null ? String(pre[k]).replace('.', ',') : ''}"></div>`).join('');
}
function readKm(root) {
  const kd = {}; $$('[data-km]', root).forEach(i => { const n = num(i.value); if (n != null && n > 0) kd[i.dataset.km] = Math.round(Math.min(n, 500) * 100) / 100; });
  return Object.keys(kd).length ? kd : null;
}
function kmSum(kd) { return Math.round(Object.values(kd).reduce((a, b) => a + b, 0) * 100) / 100; }
function kmOfWeek(key) {
  const o = { s: 0, r: 0, l: 0 };
  S.log.filter(l => weekKey(l.date) === key && l.kd).forEach(l => Object.keys(o).forEach(k => { o[k] += l.kd[k] || 0; }));
  return o;
}

function isTimed(reps) { return /\b(s|min|sek)\b/i.test(String(reps)); }
function timedSeconds(reps) {
  const m = String(reps).match(/(\d+)(?:\s*[–-]\s*(\d+))?\s*(s|min)/i); if (!m) return 30;
  const v = parseInt(m[1]); return m[3].toLowerCase() === 'min' ? v * 60 : v;
}
function viewWorkout() {
  const w = S.wip; if (!w) return go('#home');
  setTitle(w.title, true);
  const done = w.items.reduce((a, i) => a + i.sets.filter(s => s.done).length, 0), total = w.items.reduce((a, i) => a + i.sets.length, 0);
  const v = V(`
    <div class="row" style="margin-top:4px"><div class="grow"><div class="progress"><i style="width:${total ? done / total * 100 : 0}%"></i></div></div><span class="small"><b>${done}/${total}</b> Sätze</span></div>
    ${(() => { const vt = volOf(w.items.map(it => ({ ex: it.ex, sets: it.sets.length, reps: it.target.reps }))); const ks = Object.keys(vt); if (!ks.length) return '';
      const vd = volOf(w.items.map(it => ({ ex: it.ex, sets: it.sets.filter(x => x.done).length, reps: it.target.reps })));
      return `<p class="small" style="margin:6px 0 0">Umfang: ${ks.map(k => `${DISC[k].icon} <b>${vd[k] ? fmtVol(k, vd[k]) : '0'}</b> von ${fmtVol(k, vt[k])}`).join(' · ')}</p>`; })()}
    ${S.plans.some(x => x.id === w.planId) && done < total ? '<button class="btn btn-block" id="toTimer" style="margin-top:8px">⏱ Mit Timer durchlaufen (Ansage & Signaltöne)</button>' : ''}
    ${w.deload ? '<div class="card tip small"><b>Deload-Woche:</b> Sätze sind halbiert. Bleib bei moderater Intensität – Erholung macht stark.</div>' : ''}
    ${w.items.map((it, i) => { const e = ex(it.ex); const t = it.target; const last = exerciseHistory(it.ex)[0]; const allDone = it.sets.every(s => s.done); const m = exMeasure(e, t);
      return `<div class="wo-card ${allDone ? 'done' : ''}" id="wc${i}">
        <div class="row">${catDot(e.cat)}<a class="grow" href="#ex-${rid(it.ex)}" style="text-decoration:none"><b>${esc(e.n)}</b> <span class="tiny">ⓘ</span></a>${allDone ? '<span class="badge ok">✓</span>' : ''}</div>
        <div class="wo-target">Ziel: ${esc(t.sets)} × ${esc(t.reps)}${t.rest ? ' · Pause ' + esc(t.rest) + ' s' : ''}${t.load ? ' · ' + esc(t.load) : ''}${t.note ? '<br>' + esc(t.note) : ''}</div>
        ${last ? `<div class="last">Letztes Mal (${fmtDate(last.date)}): ${esc(last.txt)}</div>` : ''}
        ${isTimed(t.reps) ? `<button class="btn btn-sm" data-timer="${i}" style="margin-bottom:8px">⏱ ${fmtSec(timedSeconds(t.reps))} Timer</button>` : ''}
        <div class="sets ${m.b ? '' : 'one'}"><span class="h">Satz</span><span class="h">${m.a.h}</span>${m.b ? `<span class="h">${m.b.h}</span>` : ''}<span class="h" style="text-align:center">fertig</span>
          ${it.sets.map((s, k) => `<span class="small muted">${k + 1}</span>
            <input inputmode="${m.a.im || 'decimal'}" data-r="${i}.${k}" value="${esc(s.r)}" placeholder="${m.a.ph}" aria-label="${m.a.h} Satz ${k + 1}">
            ${m.b ? `<input inputmode="decimal" data-${m.b.key}="${i}.${k}" value="${esc(m.b.key === 'pn' ? (s.pn ?? '') : s.kg)}" placeholder="${m.b.ph}" aria-label="${m.b.h} Satz ${k + 1}">` : ''}
            <button class="chk ${s.done ? 'on' : ''}" data-done="${i}.${k}" aria-label="Satz ${k + 1} erledigt">✓</button>`).join('')}
        </div>
        ${m.b && m.b.key === 'pn' ? '<p class="tiny" style="margin-top:4px">Schmerz an der betroffenen Stelle: 0 = keiner, 10 = stärkster. 0–3 grün · 4–5 gelb · über 5 rot.</p>' : ''}
        <div class="row" style="margin-top:6px"><button class="btn btn-sm" data-addset="${i}">＋ Satz</button>${it.sets.length > 1 ? `<button class="btn btn-sm" data-rmset="${i}">− Satz</button>` : ''}</div>
      </div>`; }).join('')}
    <button class="btn btn-block" id="addEx">＋ Übung ergänzen</button>
    <div class="btns" style="margin-top:14px"><button class="btn btn-danger" id="abort">Abbrechen</button><button class="btn btn-primary" id="finish">Training beenden</button></div>
    <p class="tiny" style="text-align:center">Gestartet ${new Date(w.start).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr · Bei Schmerzen sofort aufhören.</p>
  `);
  const k2 = s => s.split('.').map(Number);
  v.addEventListener('input', e => {
    const t = e.target; if (t.dataset.r) { const [a, b] = k2(t.dataset.r); w.items[a].sets[b].r = t.value; }
    if (t.dataset.kg) { const [a, b] = k2(t.dataset.kg); w.items[a].sets[b].kg = t.value; }
    if (t.dataset.pn) { const [a, b] = k2(t.dataset.pn); const n = parseInt(t.value); const v = t.value === '' || isNaN(n) ? '' : String(Math.min(10, Math.max(0, n)));
      w.items[a].sets[b].pn = v; if (t.value !== v) { t.value = v; if (n > 10) toast('Schmerz geht nur bis 10'); } } save();
  });
  $$('[data-done]', v).forEach(b => b.onclick = () => {
    const [a, k] = k2(b.dataset.done); const s = w.items[a].sets[k]; s.done = !s.done; save();
    if (s.done) { const rest = parseInt(w.items[a].target.rest) || 0; const more = w.items.slice(a).some((it, j) => it.sets.some((x, kk) => !x.done && (j > 0 || kk > k)));
      if (rest && more) startRest(rest); if (navigator.vibrate) navigator.vibrate(30); }
    const y = window.scrollY; route(); window.scrollTo(0, y);
  });
  $$('[data-addset]', v).forEach(b => b.onclick = () => { const it = w.items[+b.dataset.addset]; const l = it.sets[it.sets.length - 1]; it.sets.push({ r: l.r, kg: l.kg, done: false }); save(); const y = window.scrollY; route(); window.scrollTo(0, y); });
  $$('[data-rmset]', v).forEach(b => b.onclick = () => { w.items[+b.dataset.rmset].sets.pop(); save(); const y = window.scrollY; route(); window.scrollTo(0, y); });
  $$('[data-timer]', v).forEach(b => b.onclick = () => exerciseTimer(timedSeconds(w.items[+b.dataset.timer].target.reps), ex(w.items[+b.dataset.timer].ex).n));
  $('#addEx', v).onclick = () => pickExercise(e => { w.items.push({ ex: e.id, target: { sets: e.def ? e.def[0] : 3, reps: e.def ? e.def[1] : '10', rest: e.def ? e.def[2] : 60, load: '', note: 'ergänzt' }, sets: Array.from({ length: e.def ? e.def[0] : 3 }, () => ({ r: '', kg: '', done: false })) }); save(); route(); });
  $('#abort', v).onclick = async () => { if (!await confirmBox('Training abbrechen? Nichts wird gespeichert.', 'Abbrechen', true)) return; S.wip = null; save(); stopRest(); go('#home'); };
  $('#finish', v).onclick = finishWorkout;
  if ($('#toTimer', v)) $('#toTimer', v).onclick = () => timerSetup(w.planId, w.dayIdx);
}
function finishWorkout() {
  const w = S.wip; const mins = Math.max(1, Math.round((Date.now() - w.start) / 60000));
  let rpe = 0;
  const fDiscs = dayDiscs(w.items.map(it => ({ ex: it.ex, sets: it.sets.length, reps: it.target.reps })));
  const fVd = volOf(w.items.map(it => ({ ex: it.ex, sets: it.sets.filter(x => x.done).length, reps: it.target.reps })));
  const fPre = {}; Object.keys(fVd).forEach(k => { fPre[k] = Math.round(fVd[k][1] / 10) / 100; });
  openModal(`<h3>Wie anstrengend war das Training?</h3>
    <p class="small muted">Gesamteindruck der Einheit (RPE 1–10)</p>
    <div class="rpe" id="rpe">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button data-v="${n}">${n}</button>`).join('')}</div>
    <p class="small" id="rpeL" style="text-align:center;min-height:1.4em"></p>
    <label class="f" for="fd">Dauer (Minuten)</label><input id="fd" type="number" min="1" max="600" inputmode="numeric" value="${Math.min(mins, 600)}">
    ${fDiscs.length ? `<div class="grid2">${kmInputs(fDiscs, fPre)}</div><p class="tiny">Strecken sind aus den abgehakten Sätzen vorausgefüllt. Bei Einheiten nach Zeit bitte selbst eintragen (z. B. vom Radcomputer).</p>` : ''}
    <details class="card small wb" open><summary><b>Befinden</b> <span class="tiny">(freiwillig, dauert 10 Sekunden)</span></summary>${wellnessHtml('training')}</details>
    <label class="f" for="fn">Notiz (optional)</label><textarea id="fn" maxlength="300" placeholder="Wie lief's? Was war schwer?"></textarea>
    <div class="btns"><button class="btn" id="fb">Zurück</button><button class="btn btn-primary" id="fs">Speichern</button></div>`, sh => {
    $$('#rpe button', sh).forEach(b => b.onclick = () => { rpe = +b.dataset.v; $$('#rpe button', sh).forEach(x => x.classList.toggle('on', x === b)); $('#rpeL', sh).textContent = RPE_LABELS[rpe]; });
    const readW = bindWellness(sh);
    $('#fb', sh).onclick = closeModal;
    $('#fs', sh).onclick = () => {
      if (!rpe) return toast('Bitte wähle einen RPE-Wert.');
      const p = S.plans.find(x => x.id === w.planId);
      S.log.unshift({ id: uid(), ts: Date.now(), date: today(), type: 'app', planId: w.planId, dayIdx: w.dayIdx, title: w.title, plan: p ? p.name : '',
        dur: Math.max(1, parseInt($('#fd', sh).value) || mins), rpe, ...readW(), note: $('#fn', sh).value.trim(), ...(kd => kd ? { kd, km: kmSum(kd) } : {})(readKm(sh)),
        items: w.items.map(i => ({ ex: i.ex, target: { reps: i.target.reps }, sets: i.sets })) });
      S.wip = null; save(); stopRest(); closeModal(); toast('💪 Stark! Training gespeichert.'); go('#log');
    };
  });
}

/* ---------- Pausen-Timer ---------- */
let restEnd = 0, restInt = null, audioCtx = null;
function beep(times = 3) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < times; i++) {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
      const t = audioCtx.currentTime + i * 0.25; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.start(t); o.stop(t + 0.2);
    }
  } catch (e) { /* kein Audio */ }
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
}
function startRest(sec) {
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) { /* */ }
  restEnd = Date.now() + sec * 1000; $('#restbar').hidden = false; $('#restbar').classList.remove('alarm');
  clearInterval(restInt); restInt = setInterval(tickRest, 250); tickRest();
}
function tickRest() {
  const left = (restEnd - Date.now()) / 1000; $('#restTime').textContent = fmtSec(Math.ceil(left));
  if (left <= 0) { clearInterval(restInt); restInt = null; $('#restbar').classList.add('alarm'); $('#restTime').textContent = 'Los!'; beep(); setTimeout(stopRest, 2500); }
}
function stopRest() { clearInterval(restInt); restInt = null; $('#restbar').hidden = true; }
$('#restPlus').onclick = () => { restEnd += 15000; tickRest(); };
$('#restMinus').onclick = () => { restEnd -= 15000; tickRest(); };
$('#restSkip').onclick = stopRest;

function exerciseTimer(sec, name) {
  let int = null;
  openModal(`<h3>${esc(name)}</h3><div class="timer-big" id="tb">${fmtSec(sec)}</div>
    <div class="btns"><button class="btn" id="tx">Schließen</button><button class="btn btn-primary" id="tg">Start</button></div>`, sh => {
    const tb = $('#tb', sh), tg = $('#tg', sh);
    const stop = () => { clearInterval(int); int = null; };
    $('#tx', sh).onclick = () => { stop(); closeModal(); };
    tg.onclick = () => {
      if (int) { stop(); tg.textContent = 'Start'; tb.textContent = fmtSec(sec); return; }
      try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) { /* */ }
      tg.textContent = 'Stopp';
      const t0 = Date.now() + 3000, end = t0 + sec * 1000; let started = false;
      const tick = () => {
        if (!document.body.contains(tb)) return stop();
        const now = Date.now();
        if (now < t0) { tb.textContent = Math.ceil((t0 - now) / 1000); return; }
        if (!started) { started = true; beep(1); }
        const left = (end - now) / 1000; tb.textContent = fmtSec(Math.ceil(left));
        if (left <= 0) { stop(); tb.textContent = 'Geschafft!'; beep(3); tg.textContent = 'Nochmal'; }
      };
      int = setInterval(tick, 200); tick();
    };
  });
}

/* ================= Tagebuch ================= */
const TYPES = { app: '📱 Plan-Training (App)', swim: '🏊 Schwimmtraining', rad: '🚴 Radtraining', lauf: '🏃 Lauftraining', koppel: '🔁 Koppeltraining', wettkampf: '🏆 Wettkampf', verein: '👥 Vereinstraining', schule: '🏫 Schulsport', sonst: '➕ Sonstiges', befinden: '🌙 Befinden (Pausetag)' };
/* Für welche Disziplinen fragt das Tagebuch Strecken ab? */
const TYPE_DISCS = { swim: ['s'], rad: ['r'], lauf: ['l'], koppel: ['r', 'l'], wettkampf: ['s', 'r', 'l'] };
function typeDiscs(t) { return t === 'befinden' ? [] : TYPE_DISCS[t] || ['s', 'r', 'l']; }
function painBadge(l) { if (!l.pain) return ''; if (l.pain === true) return ' <span class="badge accent">Schmerz</span>'; return ` <span class="badge ${l.pain > 5 ? 'accent' : ''}">Schmerz ${l.pain}</span>`; }
function wellLine(l) {
  const p = []; if (l.sl) p.push('Schlaf ' + l.sl + '/4'); if (energyOf(l)) p.push('Energie ' + energyOf(l) + '/4'); if (l.eo) p.push('danach ' + l.eo + '/4'); if (l.mk) p.push('Muskelkater');
  return p.join(' · ');
}
function logItem(l) {
  if (l.type === 'befinden') return `<div class="item" data-log="${l.id}"><span class="dot" style="background:${TYPE_COLORS.befinden}"></span><div class="grow"><div class="t">${TYPES.befinden}${painBadge(l)}</div>
    <div class="s">${fmtDate(l.date)}${wellLine(l) ? ' · ' + wellLine(l) : ''}</div></div></div>`;
  const wl = wellLine(l);
  const xl = extraLine(l);
  return `<div class="item" data-log="${l.id}"><span class="dot" style="background:${typeColor(l.type)}"></span><div class="grow"><div class="t">${esc(entryTitle(l))}${painBadge(l)}</div>
    <div class="s">${fmtDate(l.date)} · ${l.dur} min${l.rpe ? ' · RPE ' + l.rpe : ''}${xl ? ' · ' + xl : ''}${l.type === 'app' && l.plan ? ' · ' + esc(l.plan) : ''}</div>${wl ? `<div class="s">${wl}</div>` : ''}</div><span class="badge">${l.rpe ? l.dur * l.rpe : '–'}</span></div>`;
}
/* ================= Paket 2: Trainingsarten, Sportart-Felder, Wettkämpfe, Kalender ================= */
const TYPE_COLORS = { app: '#0077b6', swim: '#2563eb', rad: '#0d9488', lauf: '#db2777', koppel: '#9333ea', wettkampf: '#d97706', verein: '#475569', schule: '#16a34a', sonst: '#64748b', befinden: '#7c3aed' };
const CUSTOM_COLORS = ['#0891b2', '#db2777', '#65a30d', '#9333ea', '#ea580c', '#0d9488', '#4f46e5', '#a16207'];
function customType(id) { return S.types.find(t => t.id === id); }
function typeName(t) { return TYPES[t] || (customType(t) ? '• ' + customType(t).name : 'Training'); }
function typeColor(t) { return TYPE_COLORS[t] || (customType(t) ? customType(t).color : '#64748b'); }
function entryTitle(l) { return l.type === 'app' ? l.title : typeName(l.type); }
function extraLine(l) {
  if (l.kd) return Object.keys(DISC).filter(k => l.kd[k]).map(k => DISC[k].icon + ' ' + String(l.kd[k]).replace('.', ',') + ' km').join(' · ');
  const p = []; if (l.km) p.push(String(l.km).replace('.', ',') + ' km'); if (l.spielmin) p.push(l.spielmin + ' Spielminuten'); if (l.matches) p.push(l.matches + (l.matches === 1 ? ' Match' : ' Matches'));
  return p.join(' · ');
}
/* Zusatzwerte aus dem Garmin-Import (Kalorien, Ø Herzfrequenz, Garmins eigener Trainingseffekt) -
   bewusst getrennt von RPE/Belastung, da der Trainingseffekt eine andere (physiologische) Grösse
   misst als die subjektive Anstrengung und nicht einfach ineinander umgerechnet werden kann. */
function garminLine(l) {
  const p = [];
  if (l.cal) p.push('🔥 ' + l.cal.toLocaleString('de-DE') + ' kcal');
  if (l.hr) p.push('❤️ Ø ' + l.hr + ' bpm');
  if (l.te != null) p.push('Garmin-Trainingseffekt ' + String(l.te).replace('.', ','));
  return p.join(' · ');
}
/* Ø-Tempo je Disziplin aus Strecke + Dauer - für jede Einheit mit kd berechnet, nicht nur
   Garmin-Importe. Rad in km/h (üblich beim Radfahren), Schwimmen/Laufen als Minuten pro
   Strecken-Einheit (100 m bzw. km), wie auf jeder Stoppuhr/GPS-Uhr. */
function paceFor(discKey, km, durMin) {
  if (!km || !durMin) return '';
  if (discKey === 'r') return 'Ø ' + (Math.round(km / (durMin / 60) * 10) / 10).toLocaleString('de-DE') + ' km/h';
  const perUnit = discKey === 's' ? (durMin * 60) / (km * 10) : (durMin * 60) / km;   // Sek. je 100 m bzw. je km
  const m = Math.floor(perUnit / 60), s = Math.round(perUnit % 60);
  return 'Ø ' + m + ':' + String(s).padStart(2, '0') + ' min/' + (discKey === 's' ? '100 m' : 'km');
}
function paceLine(l) {
  if (!l.kd || !l.dur) return '';
  return Object.keys(l.kd).map(k => { const p = paceFor(k, l.kd[k], l.dur); return p ? DISC[k].icon + ' ' + p : ''; }).filter(Boolean).join(' · ');
}
function typeOptions(sel) {
  const base = Object.entries(TYPES).filter(([k]) => k !== 'app' && k !== 'befinden').map(([k, t]) => `<option value="${k}" ${sel === k ? 'selected' : ''}>${t}</option>`).join('');
  const own = S.types.map(t => `<option value="${t.id}" ${sel === t.id ? 'selected' : ''}>• ${esc(t.name)}</option>`).join('');
  return base + (own ? `<optgroup label="Eigene Arten">${own}</optgroup>` : '') + '<option value="__new">＋ Neue Trainingsart …</option>';
}
function addType(name) { const t = { id: 'x' + uid(), name: name.slice(0, 30), color: CUSTOM_COLORS[S.types.length % CUSTOM_COLORS.length] }; S.types.push(t); save(); return t; }
function viewTypes() {
  setTitle('Trainingsarten', true);
  const used = id => S.log.filter(l => l.type === id).length;
  const v = V(`<p class="small muted" style="margin-top:6px">Lege eigene Arten an, z. B. „Freiwasser“, „Rolle“, „Athletik im Verein“ oder „Skilanglauf“. Sie erscheinen beim Eintragen, im Kalender und in der Verteilung.</p>
    <div class="row"><input id="ntName" maxlength="30" placeholder="Neue Trainingsart"><button class="btn btn-dark" id="ntAdd">＋</button></div>
    <h2>Eigene Arten</h2>
    ${S.types.map(t => `<div class="item"><span class="dot" style="background:${t.color}"></span><div class="grow"><div class="t">${esc(t.name)}</div><div class="s">${used(t.id)} Einträge</div></div><button class="btn btn-sm btn-danger" data-delt="${t.id}">Löschen</button></div>`).join('') || '<p class="muted small">Noch keine eigenen Arten.</p>'}
    <h2>Vorgegeben</h2>
    ${Object.entries(TYPES).map(([k, n]) => `<div class="item" style="cursor:default"><span class="dot" style="background:${TYPE_COLORS[k]}"></span><div class="grow"><div class="t">${n}</div></div></div>`).join('')}`);
  $('#ntAdd', v).onclick = () => { const n = $('#ntName', v).value.trim(); if (!n) return toast('Bitte einen Namen eingeben.'); addType(n); toast('Trainingsart angelegt'); route(); };
  $$('[data-delt]', v).forEach(b => b.onclick = async () => {
    const n = used(b.dataset.delt);
    if (!await confirmBox(n ? `Art löschen? ${n} Einträge werden zu „Sonstiges“.` : 'Art löschen?', 'Löschen', true)) return;
    S.log.forEach(l => { if (l.type === b.dataset.delt) l.type = 'sonst'; }); S.types = S.types.filter(t => t.id !== b.dataset.delt); save(); route();
  });
}
/* ---------- Wettkämpfe ---------- */
const PRIO = { 1: 'Hauptwettkampf', 2: 'Aufbauwettkampf', 3: 'Trainingswettkampf' };
function daysUntil(d) { return Math.round((new Date(d + 'T12:00:00') - new Date(today() + 'T12:00:00')) / 864e5); }
function upcomingEvents() { return S.events.filter(e => daysUntil(e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date)); }
function eventHints() {
  const out = [];
  const next = upcomingEvents()[0];
  if (next) {
    const d = daysUntil(next.date);
    if (d === 0) out.push({ cls: 'tip', html: `🏆 <b>Heute: ${esc(next.name)}</b> – viel Erfolg! Gut aufwärmen und danach das Ergebnis eintragen.` });
    else if (next.prio === 1 && d <= 7) out.push({ cls: 'tip', html: `🏆 <b>${esc(next.name)} in ${d} ${d === 1 ? 'Tag' : 'Tagen'}.</b> Leichtere Woche: Umfang etwa halbieren, Intensität kurz und knackig halten, keine neuen Übungen, viel schlafen.` });
    else if (d <= 21) out.push({ cls: '', html: `🏆 Nächster Wettkampf: <b>${esc(next.name)}</b> am ${fmtDate(next.date)} (in ${d} Tagen)` });
  }
  const open = S.events.filter(e => !e.result && daysUntil(e.date) < 0 && daysUntil(e.date) >= -14);
  if (open.length) out.push({ cls: '', html: `📝 Ergebnis eintragen: <b>${esc(open[0].name)}</b> vom ${fmtDate(open[0].date)}`, go: '#wettkaempfe' });
  return out;
}
function editEvent(e) {
  const x = e || { id: 'w' + uid(), date: today(), name: '', prio: 2, result: null };
  openModal(`<h3>${e ? 'Wettkampf bearbeiten' : 'Wettkampf planen'}</h3>
    <label class="f" for="evN">Name</label><input id="evN" maxlength="50" value="${esc(x.name)}" placeholder="z. B. Bezirksmeisterschaft">
    <label class="f" for="evD">Datum</label><input id="evD" type="date" value="${x.date}">
    <label class="f" for="evP">Wichtigkeit</label><select id="evP">${[1, 2, 3].map(k => `<option value="${k}" ${x.prio === k ? 'selected' : ''}>${PRIO[k]}</option>`).join('')}</select>
    <p class="tiny">Vor einem Hauptwettkampf erinnert die App an eine leichtere Woche.</p>
    <div class="btns">${e ? '<button class="btn btn-danger" id="evDel">Löschen</button>' : ''}<button class="btn" id="evX">Abbrechen</button><button class="btn btn-primary" id="evS">Speichern</button></div>`, sh => {
    $('#evX', sh).onclick = closeModal;
    if ($('#evDel', sh)) $('#evDel', sh).onclick = async () => { closeModal(); if (await confirmBox('Wettkampf löschen?', 'Löschen', true)) { S.events = S.events.filter(y => y.id !== x.id); save(); route(); } };
    $('#evS', sh).onclick = () => {
      const n = $('#evN', sh).value.trim(); if (!n) return toast('Bitte einen Namen eingeben.');
      Object.assign(x, { name: n, date: $('#evD', sh).value || today(), prio: +$('#evP', sh).value }); if (!e) S.events.push(x); save(); closeModal(); toast('Gespeichert'); route();
    };
  });
}
function resultEvent(e) {
  const r = e.result || {};
  openModal(`<h3>Ergebnis: ${esc(e.name)}</h3><p class="small muted">${fmtDate(e.date)} · ${PRIO[e.prio]}</p>
    <div class="grid2"><div><label class="f" for="rP">Platz</label><input id="rP" inputmode="numeric" maxlength="6" value="${esc(r.place || '')}"></div>
    <div><label class="f" for="rZ">Zeit / Ergebnis</label><input id="rZ" maxlength="30" value="${esc(r.score || '')}" placeholder="z. B. 1:05,32 oder 3:1"></div></div>
    <label class="f" for="rN">Notiz</label><textarea id="rN" maxlength="300" placeholder="Was lief gut, was nehme ich mit?">${esc(r.note || '')}</textarea>
    <label class="row" style="margin-top:10px"><input type="checkbox" id="rL" style="width:auto" ${S.log.some(l => l.eventId === e.id) ? 'disabled' : 'checked'}> <span>${S.log.some(l => l.eventId === e.id) ? 'Bereits im Tagebuch eingetragen' : 'Danach als Einheit ins Tagebuch eintragen (Belastung)'}</span></label>
    <div class="btns"><button class="btn" id="rX">Abbrechen</button><button class="btn btn-primary" id="rS">Speichern</button></div>`, sh => {
    $('#rX', sh).onclick = closeModal;
    $('#rS', sh).onclick = () => {
      e.result = { place: $('#rP', sh).value.trim(), score: $('#rZ', sh).value.trim(), note: $('#rN', sh).value.trim() }; save();
      const toLog = $('#rL', sh).checked && !$('#rL', sh).disabled; closeModal();
      if (toLog) manualLog({ type: 'wettkampf', date: e.date, eventId: e.id, note: e.name + (e.result.place ? ' – Platz ' + e.result.place : '') + (e.result.score ? ' – ' + e.result.score : '') });
      else { toast('Ergebnis gespeichert'); route(); }
    };
  });
}
function viewEvents() {
  setTitle('Wettkämpfe', true);
  const up = upcomingEvents(), past = S.events.filter(e => daysUntil(e.date) < 0).sort((a, b) => b.date.localeCompare(a.date));
  const item = e => { const d = daysUntil(e.date); const r = e.result;
    return `<div class="item" data-ev="${e.id}"><span class="dot" style="background:${TYPE_COLORS.wettkampf};opacity:${e.prio === 1 ? 1 : e.prio === 2 ? .65 : .35}"></span><div class="grow"><div class="t">${esc(e.name)}</div>
      <div class="s">${fmtDate(e.date)} · ${PRIO[e.prio]}${d >= 0 ? ` · ${d === 0 ? 'heute' : 'in ' + d + (d === 1 ? ' Tag' : ' Tagen')}` : ''}</div>
      ${r ? `<div class="s">🏅 ${[r.place ? 'Platz ' + esc(r.place) : '', esc(r.score || '')].filter(Boolean).join(' · ') || 'Ergebnis eingetragen'}</div>` : ''}</div>
      ${d <= 0 ? `<button class="btn btn-sm ${r ? '' : 'btn-dark'}" data-res="${e.id}">${r ? 'Ergebnis' : 'Ergebnis eintragen'}</button>` : ''}</div>`; };
  const v = V(`<button class="btn btn-dark btn-block" id="evNew" style="margin-top:6px">＋ Wettkampf planen</button>
    <h2>Geplant</h2>${up.map(item).join('') || '<p class="muted small">Keine Wettkämpfe geplant.</p>'}
    ${past.length ? `<h2>Vergangen</h2>${past.map(item).join('')}` : ''}`);
  $('#evNew', v).onclick = () => editEvent();
  $$('[data-res]', v).forEach(b => b.onclick = ev => { ev.stopPropagation(); resultEvent(S.events.find(e => e.id === b.dataset.res)); });
  $$('[data-ev]', v).forEach(el => el.onclick = () => editEvent(S.events.find(e => e.id === el.dataset.ev)));
}
/* ---------- Kalender & Verteilung ---------- */
let logView = 'list', calMonth = null;
function ymd(y, m, d) { return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }
function calendarHtml(ym) {
  const [y, m] = ym.split('-').map(Number); const first = new Date(Date.UTC(y, m - 1, 1)); const lead = (first.getUTCDay() + 6) % 7; const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = []; for (let i = 0; i < lead; i++) cells.push('<div class="cal-d empty"></div>');
  for (let d = 1; d <= n; d++) {
    const ds = ymd(y, m, d); const es = S.log.filter(l => l.date === ds); const evs = S.events.filter(e => e.date === ds);
    const sick = ds <= today() && S.complaints.some(c => c.start <= ds && (!c.healed || c.healed >= ds));
    cells.push(`<button class="cal-d ${ds === today() ? 'today' : ''} ${evs.length ? 'ev' : ''}" data-day="${ds}"><span class="cal-n">${d}</span>
      <span class="cal-dots">${es.slice(0, 4).map(l => `<i style="background:${typeColor(l.type)}"></i>`).join('')}</span>${sick ? '<span class="cal-sick"></span>' : ''}</button>`);
  }
  const label = new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return `<div class="card"><div class="row"><button class="btn btn-sm" id="calPrev" aria-label="Vormonat">◀</button><h3 class="grow" style="text-align:center">${label}</h3><button class="btn btn-sm" id="calNext" aria-label="Folgemonat">▶</button></div>
    <div class="cal">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(w => `<div class="cal-h">${w}</div>`).join('')}${cells.join('')}</div>
    <div class="legend-row">${Object.entries(TYPE_COLORS).map(([k, c]) => `<span><i style="background:${c}"></i>${TYPES[k].replace(/^\S+\s/, '')}</span>`).join('')}${S.types.map(t => `<span><i style="background:${t.color}"></i>${esc(t.name)}</span>`).join('')}<span><i class="ring"></i>Wettkampf</span><span><i class="bar-s"></i>Beschwerde aktiv</span></div></div>`;
}
function dayModal(ds) {
  const es = S.log.filter(l => l.date === ds), evs = S.events.filter(e => e.date === ds);
  openModal(`<h3>${fmtDate(ds)}</h3>${evs.map(e => `<div class="card tip small">🏆 <b>${esc(e.name)}</b> · ${PRIO[e.prio]}${e.result ? ' · ' + [e.result.place ? 'Platz ' + esc(e.result.place) : '', esc(e.result.score || '')].filter(Boolean).join(' · ') : ''}</div>`).join('')}
    ${es.map(logItem).join('') || '<p class="muted small">Keine Einträge an diesem Tag.</p>'}
    <div class="btns"><button class="btn" id="dTr">＋ Training</button><button class="btn" id="dBef">🌙 Befinden</button><button class="btn" id="dEv">🏆 Wettkampf</button></div>
    <button class="btn btn-dark btn-block" id="dX">Schließen</button>`, sh => {
    $$('[data-log]', sh).forEach(el => el.onclick = () => showLog(el.dataset.log));
    $('#dTr', sh).onclick = () => manualLog({ date: ds }); $('#dBef', sh).onclick = () => befindenLog(ds);
    $('#dEv', sh).onclick = () => { closeModal(); editEvent(); setTimeout(() => { const i = $('#evD'); if (i) i.value = ds; }, 0); };
    $('#dX', sh).onclick = closeModal;
  });
}
function distributionHtml(weeks = 4) {
  const from = new Date(today() + 'T12:00:00'); from.setDate(from.getDate() - 7 * weeks + 1); const fs = from.toISOString().slice(0, 10);
  const es = S.log.filter(l => l.type !== 'befinden' && l.date >= fs); if (!es.length) return '';
  const g = {}; es.forEach(l => { const k = l.type; g[k] = g[k] || { n: 0, min: 0, load: 0 }; g[k].n++; g[k].min += l.dur || 0; g[k].load += (l.dur || 0) * (l.rpe || 0); });
  const rows = Object.entries(g).sort((a, b) => b[1].n - a[1].n); const tot = es.length;
  return `<div class="card"><div class="row"><h3 class="grow">Verteilung der Einheiten</h3><span class="tiny">letzte ${weeks} Wochen</span></div>
    <div class="stack">${rows.map(([k, x]) => `<i style="background:${typeColor(k)};width:${x.n / tot * 100}%" title="${esc(typeName(k))}"></i>`).join('')}</div>
    ${rows.map(([k, x]) => `<div class="row small dist-r"><span class="dot" style="background:${typeColor(k)}"></span><span class="grow">${esc(typeName(k).replace(/^\S+\s/, ''))}</span><b>${x.n} × </b><span class="muted">${Math.round(x.n / tot * 100)} % · ${x.min} min</span></div>`).join('')}
    <p class="tiny">Verglichen werden Einheiten, nicht Minuten – eine lange Radausfahrt verdrängt so nicht das kurze Athletiktraining.</p></div>`;
}

/* Letztes Training als Erfolgserlebnis oben im Tagebuch - dieselbe "hero"-Kartenoptik wie der
   aktive Plan auf der Startseite, damit es sofort als etwas Besonderes auffällt, nicht nur als
   ein weiterer Listeneintrag. Bewusst ohne Vorwurf bei laengerer Pause, nur ein sanfter Impuls. */
function relativeDay(d) {
  const diff = Math.round((new Date(today()) - new Date(d)) / 864e5);
  if (diff <= 0) return 'Heute'; if (diff === 1) return 'Gestern'; if (diff <= 6) return 'vor ' + diff + ' Tagen';
  return fmtDate(d);
}
function lastSessionHero() {
  const last = S.log.find(l => l.type !== 'befinden'); if (!last) return '';
  const diff = Math.round((new Date(today()) - new Date(last.date)) / 864e5);
  const msg = diff <= 0 ? 'Stark – heute schon erledigt! 💪' : diff === 1 ? 'Gestern dabei gewesen – weiter so!' : diff <= 3 ? 'Gut gemacht – bleib dran!' : 'Bereit fürs nächste Training? 👀';
  const xl = extraLine(last), pl = paceLine(last);
  return `<div class="card hero" style="cursor:pointer" data-log="${last.id}">
    <div class="muted small" style="opacity:.75">Letztes Training · ${relativeDay(last.date)}</div>
    <h3 style="margin:4px 0">${esc(entryTitle(last))}</h3>
    <p class="small" style="opacity:.85">${last.dur} min${last.rpe ? ' · RPE ' + last.rpe : ''}${xl ? ' · ' + xl : ''}${pl ? ' · ' + pl : ''}</p>
    <p class="small" style="margin-top:6px">${msg}</p>
  </div>`;
}
function viewLog() {
  setTitle('Trainingstagebuch', false);
  const w = weekLoads(8); const max = Math.max(1, ...w.map(x => x.load)); const warn = loadWarning();
  const v = V(`
    ${lastSessionHero()}
    <div class="card"><div class="row"><h3 class="grow">Belastung pro Woche</h3><span class="tiny">RPE × Minuten</span></div>
      <div class="bars">${w.map((x, i) => `<div class="bar ${i === 7 ? 'cur' : ''}" title="${x.load}"><span>${x.load || ''}</span><i style="height:${x.load / max * 80}%"></i><span>${new Date(x.key + 'T12:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}</span></div>`).join('')}</div>
      <p class="tiny">Zählt alle Einheiten – auch Verein, Wettkampf und Schulsport.</p></div>
    ${warn ? `<div class="card warn small">⚠️ ${esc(warn)}</div>` : ''}
    ${energyWarning() ? `<div class="card warn small">🔋 ${esc(energyWarning())}</div>` : ''}
    ${eventHints().map(h => `<div class="card ${h.cls || ''} small" ${h.go ? `data-go="${h.go}" style="cursor:pointer"` : ''}>${h.html}</div>`).join('')}
    <button class="btn btn-dark btn-block" id="addLog">＋ Training eintragen (Schwimmen, Rad, Lauf …)</button>
    <div class="btns"><button class="btn" id="addBef">🌙 Befinden</button><a class="btn" href="#beschwerden">🩹 Beschwerden${activeComplaints().length ? ' (' + activeComplaints().length + ')' : ''}</a><a class="btn" href="#wettkaempfe">🏆 Wettkämpfe</a></div>
    <div class="btns" style="margin-top:8px"><button class="btn" id="addGarmin">📥 Aus Garmin Connect importieren (CSV)</button><button class="btn" id="dupClean">🧹 Duplikate bereinigen</button></div>
    <a class="btn btn-block" href="#bericht">📤 Wochenbericht an Trainer</a>
    ${distributionHtml()}
    <div class="chips" style="margin-top:12px"><button class="chip ${logView === 'list' ? 'on' : ''}" data-lv="list">Liste</button><button class="chip ${logView === 'cal' ? 'on' : ''}" data-lv="cal">Kalender</button><a class="chip" href="#arten" style="text-decoration:none">Trainingsarten …</a></div>
    ${logView === 'cal' ? calendarHtml(calMonth || today().slice(0, 7)) : `<h2>Alle Einträge</h2>
    ${S.log.length ? S.log.map(logItem).join('') : '<div class="empty"><div class="big">📓</div><p>Noch keine Einträge. Nach jedem Training landet hier dein Protokoll.</p></div>'}`}
  `);
  $('#addLog', v).onclick = () => manualLog();
  $('#addBef', v).onclick = () => befindenLog();
  $('#addGarmin', v).onclick = () => importGarmin();
  $('#dupClean', v).onclick = () => showDuplicateCleanup();
  $$('[data-go]', v).forEach(el => el.onclick = () => go(el.dataset.go));
  $$('[data-lv]', v).forEach(b => b.onclick = () => { logView = b.dataset.lv; const y = window.scrollY; route(); window.scrollTo(0, y); });
  const shiftMonth = k => { const [y, m] = (calMonth || today().slice(0, 7)).split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + k, 1)); calMonth = d.toISOString().slice(0, 7); const yy = window.scrollY; route(); window.scrollTo(0, yy); };
  if ($('#calPrev', v)) { $('#calPrev', v).onclick = () => shiftMonth(-1); $('#calNext', v).onclick = () => shiftMonth(1); }
  $$('[data-day]', v).forEach(b => b.onclick = () => dayModal(b.dataset.day));
  $$('[data-log]', v).forEach(el => el.onclick = () => showLog(el.dataset.log));
}
function manualLog(pre = {}) {
  let rpe = pre.rpe || 0; const defType = pre.type || { s: 'swim', r: 'rad', l: 'lauf' }[S.profile.sport] || 'swim';
  const kmBox = t => { const ds = typeDiscs(t); if (!ds.length) return ''; const pk = pre.kd || {}; const g = `<div class="grid2">${kmInputs(ds, pk)}</div>`; return ds.length > 2 && !TYPE_DISCS[t] && !Object.keys(pk).length ? `<details class="small" style="margin-top:8px"><summary class="muted">Strecken eintragen (optional)</summary>${g}</details>` : `<p class="tiny" style="margin:8px 0 0">Strecken (optional)</p>${g}`; };
  openModal(`<h3>Training eintragen</h3>
    <label class="f" for="mt">Art</label><select id="mt">${typeOptions(defType)}</select>
    <div class="row" id="mtNewRow" hidden style="margin-top:6px"><input id="mtNew" maxlength="30" placeholder="Name der neuen Art, z. B. Wassertraining"><button class="btn btn-sm btn-dark" id="mtNewOk">OK</button></div>
    <div class="grid2"><div><label class="f" for="mdt">Datum</label><input id="mdt" type="date" value="${pre.date || today()}" max="${today()}"></div>
    <div><label class="f" for="mdu">Dauer der Einheit (min)</label><input id="mdu" type="number" min="1" max="600" inputmode="numeric" value="${pre.dur || 90}"></div></div>
    <div id="mkm">${kmBox(defType)}</div>
    <p class="tiny" id="mtHint">Koppeltraining oder Wettkampf? Als <b>eine</b> Einheit mit Gesamtdauer eintragen.</p>
    <label class="f">Anstrengung (RPE)</label><div class="rpe" id="rpe">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button data-v="${n}" class="${rpe === n ? 'on' : ''}">${n}</button>`).join('')}</div>
    <p class="small" id="rpeL" style="text-align:center;min-height:1.4em"></p>
    <details class="card small wb"><summary><b>Befinden</b> <span class="tiny">(freiwillig)</span></summary>${wellnessHtml('training')}</details>
    <label class="f" for="mn">Notiz</label><input id="mn" maxlength="200" value="${esc(pre.note || '')}">
    <div class="btns"><button class="btn" id="mx">Abbrechen</button><button class="btn btn-primary" id="ms">Speichern</button></div>`, sh => {
    if (rpe) $('#rpeL', sh).textContent = RPE_LABELS[rpe];
    let lastType = $('#mt', sh).value;
    $('#mt', sh).onchange = e => { if (e.target.value === '__new') { $('#mtNewRow', sh).hidden = false; $('#mtNew', sh).focus(); } else { lastType = e.target.value; $('#mtNewRow', sh).hidden = true; $('#mkm', sh).innerHTML = kmBox(lastType); } };
    $('#mtNewOk', sh).onclick = () => { const n = $('#mtNew', sh).value.trim(); if (!n) return toast('Bitte einen Namen eingeben.'); const t = addType(n); $('#mt', sh).innerHTML = typeOptions(t.id); lastType = t.id; $('#mtNewRow', sh).hidden = true; $('#mkm', sh).innerHTML = kmBox(lastType); toast('Neue Art „' + n + '“ angelegt'); };
    $$('#rpe button', sh).forEach(b => b.onclick = () => { rpe = +b.dataset.v; $$('#rpe button', sh).forEach(x => x.classList.toggle('on', x === b)); $('#rpeL', sh).textContent = RPE_LABELS[rpe]; });
    const readW = bindWellness(sh);
    $('#mx', sh).onclick = closeModal;
    $('#ms', sh).onclick = () => {
      if (!rpe) return toast('Bitte wähle einen RPE-Wert.');
      const ty = $('#mt', sh).value === '__new' ? lastType : $('#mt', sh).value; if (ty === '__new') return toast('Bitte eine Art wählen.');
      const entry = { id: uid(), ts: Date.now(), date: $('#mdt', sh).value || today(), type: ty, dur: Math.max(1, parseInt($('#mdu', sh).value) || 60), rpe, ...readW(), note: $('#mn', sh).value.trim() };
      { const kd = readKm($('#mkm', sh)); if (kd) { entry.kd = kd; entry.km = kmSum(kd); } }
      if (pre.eventId) entry.eventId = pre.eventId;
      S.log.push(entry);
      S.log.sort(byTimeDesc); save(); closeModal(); toast('Eingetragen'); route();
    };
  });
}
function showLog(id) {
  const l = S.log.find(x => x.id === id); if (!l) return;
  const cps = Object.entries(l.cp || {}).map(([id, v]) => `${esc((complaintById(id) || { name: 'gelöschte Beschwerde' }).name)}: <b>${v}/10</b>`);
  const wb = [l.sl ? 'Schlaf: ' + l.sl + '/4 (' + SLEEP_L[l.sl] + ')' : '', l.ei ? 'Energie im Training: ' + l.ei + '/4 (' + EN_IN_L[l.ei] + ')' : '', l.eo ? 'Energie danach: ' + l.eo + '/4 (' + EN_OUT_L[l.eo] + ')' : '', l.ed ? 'Energie: ' + l.ed + '/4 (' + EN_DAY_L[l.ed] + ')' : '', l.mk === true ? 'Muskelkater: ja' : l.mk === false ? 'Muskelkater: nein' : ''].filter(Boolean);
  const xl = extraLine(l);
  openModal(`<h3>${esc(entryTitle(l))}</h3>
    <p class="small muted">${fmtDate(l.date)}${l.type === 'befinden' ? '' : l.rpe ? ` · ${l.dur} min · RPE ${l.rpe} (${esc(RPE_LABELS[l.rpe])}) · Belastung ${l.dur * l.rpe}` : ` · ${l.dur} min · RPE nicht angegeben`}</p>
    ${l.plan ? `<p class="small">Plan: ${esc(l.plan)}</p>` : ''}
    ${xl ? `<p class="small">${xl}${paceLine(l) ? ' · ' + paceLine(l) : ''}</p>` : ''}
    ${garminLine(l) ? `<p class="small muted">${garminLine(l)}</p>` : ''}
    ${wb.length ? `<p class="small">${wb.map(esc).join('<br>')}</p>` : ''}
    ${cps.length ? `<p class="small">Beschwerden: ${cps.join(' · ')}</p>` : ''}
    ${(l.pain === true || l.pain > 5) ? '<div class="card warn small">Deutliche Schmerzen angegeben – bitte mit Lehrkraft/Trainer besprechen.</div>' : ''}
    ${l.note ? `<p>${esc(l.note)}</p>` : ''}
    ${(l.items || []).map(i => { const s = i.sets.filter(x => x.done); return `<div class="ex-row"><div class="grow"><b>${esc(ex(i.ex).n)}</b><div class="small muted">${s.length ? s.map(x => esc(x.r || '–') + (x.kg ? ' × ' + esc(x.kg) + ' kg' : '')).join(' | ') : 'nicht absolviert'}</div></div></div>`; }).join('')}
    ${l.type !== 'app' && l.type !== 'befinden' ? '<button class="btn btn-block" id="lr" style="margin-top:10px">↻ Wiederholen (heute gleich eintragen)</button>' : ''}
    <div class="btns"><button class="btn btn-danger" id="ld">Löschen</button><button class="btn btn-dark" id="lc">Schließen</button></div>`, sh => {
    $('#lc', sh).onclick = closeModal;
    if ($('#lr', sh)) $('#lr', sh).onclick = () => manualLog({ type: customType(l.type) || TYPES[l.type] ? l.type : 'sonst', dur: l.dur, rpe: l.rpe, km: l.km, kd: l.kd, spielmin: l.spielmin, matches: l.matches });
    $('#ld', sh).onclick = async () => { closeModal(); if (await confirmBox('Eintrag löschen?', 'Löschen', true)) { S.log = S.log.filter(x => x.id !== id); save(); route(); } };
  });
}

/* ================= Garmin-Connect-Import (CSV) =================
   Live-Kontoanbindung ist mit dieser rein clientseitigen App nicht möglich - Garmins
   API liefert Daten per Webhook an einen eigenen Server, den es hier nicht gibt.
   Stattdessen: manueller Import der CSV-Exportliste aus Garmin Connect
   (Aktivitäten → auswählen → "Exportieren CSV"). Übernommen werden nur Datum, Art
   und Dauer (robust gegen Spaltenreihenfolge/-benennung); Strecken/GPS/Puls werden
   bewusst nicht interpretiert, um keine falschen Einheiten zu erzeugen. RPE bleibt
   0 (unbewertet) - zählt im Fortschritt beim Umfang mit, aber nicht beim Ø-RPE. */
function parseCsvLine(line) {
  const out = []; let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQ) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else inQ = false; } else cur += c; }
    else if (c === '"') inQ = true;
    else if (c === ',') { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out;
}
function parseCSV(text) { return text.replace(/^﻿/, '').replace(/\r\n/g, '\n').split('\n').filter(l => l.trim()).map(parseCsvLine); }
function csvCol(headers, candidates) {
  const low = headers.map(h => h.trim().toLowerCase());
  for (const c of candidates) { const i = low.indexOf(c); if (i >= 0) return i; }
  for (const c of candidates) { const i = low.findIndex(h => h.includes(c)); if (i >= 0) return i; }
  return -1;
}
function parseGarminDuration(str) {
  if (!str) return null;
  const s = str.trim();
  let m = /^(\d+):(\d{2}):(\d{2})$/.exec(s); if (m) return Math.round((+m[1] * 3600 + +m[2] * 60 + +m[3]) / 60);
  m = /^(\d+):(\d{2})$/.exec(s); if (m) return Math.round((+m[1] * 60 + +m[2]) / 60);
  const n = num(s); return n != null && n > 0 ? Math.round(n) : null;
}
function parseGarminDate(str) {
  if (!str) return null;
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(str.trim()); if (m) return m[1];
  const d = new Date(str); return isNaN(d) ? null : d.toISOString().slice(0, 10);
}
function garminType(raw) {
  const s = (raw || '').toLowerCase();
  const custom = S.types.find(t => t.name && s.includes(t.name.toLowerCase()));
  if (custom) return custom.id;
  if (s.includes('swim') || s.includes('schwimm')) return 'swim';
  if (s.includes('cycl') || s.includes('bik') || s.includes('rad')) return 'rad';
  if (s.includes('run') || s.includes('lauf')) return 'lauf';
  return 'sonst';
}
/* Garmin schreibt Zahlen im DE-Format (Tausenderpunkt, Komma als Dezimaltrennzeichen) und "--" fuer
   fehlende Werte. Tausenderpunkte lassen sich gefahrlos entfernen, bevor das Komma zum Punkt wird -
   "3.150" (Meter) wie "1.234,56" werden beide richtig interpretiert. */
function parseGarminNumber(str) {
  if (!str) return null;
  const s = str.trim(); if (!s || s === '--') return null;
  const n = parseFloat(s.replace(/\./g, '').replace(',', '.'));
  return isFinite(n) ? n : null;
}
const GARMIN_DISC = { swim: 's', rad: 'r', lauf: 'l' };   // nur diese drei Arten haben eine Strecken-Disziplin
function parseGarminCsv(text) {
  const rows = parseCSV(text); if (rows.length < 2) throw new Error('keine Zeilen gefunden');
  const headers = rows[0];
  const iDate = csvCol(headers, ['date', 'activity date', 'datum']);
  const iDur = csvCol(headers, ['time', 'moving time', 'duration', 'dauer', 'zeit']);
  const iType = csvCol(headers, ['activity type', 'aktivitätstyp', 'type', 'art', 'typ']);
  const iTitle = csvCol(headers, ['title', 'activity name', 'name', 'titel']);
  const iDist = csvCol(headers, ['distance', 'distanz']);
  const iCal = csvCol(headers, ['calories', 'kalorien']);
  const iHr = csvCol(headers, ['avg hr', 'average heart rate', 'ø herzfrequenz', 'durchschnittliche herzfrequenz']);
  const iTe = csvCol(headers, ['aerobic te', 'aerober te', 'training effect']);
  if (iDate < 0 || iDur < 0) throw new Error('Spalten „Datum“/„Zeit“ nicht gefunden');
  const items = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i]; if (!row.some(c => c.trim())) continue;
    const date = parseGarminDate(row[iDate]), dur = parseGarminDuration(row[iDur]);
    if (!date || !dur) { items.push({ bad: true }); continue; }
    const title = iTitle >= 0 ? row[iTitle].trim() : '';
    const type = garminType(iType >= 0 ? row[iType] : '');
    // Fingerabdruck aus dem vollen Garmin-Zeitstempel (Sekunden-genau) + Titel: ein- und dieselbe
    // Aktivität liefert bei jedem Export denselben Schlüssel, auch wenn sich die Datei überschneidet.
    const gid = (row[iDate].trim() + '|' + title).toLowerCase();
    const cal = iCal >= 0 ? parseGarminNumber(row[iCal]) : null;
    const hr = iHr >= 0 ? parseGarminNumber(row[iHr]) : null;
    const te = iTe >= 0 ? parseGarminNumber(row[iTe]) : null;
    let kd = null;
    const discKey = GARMIN_DISC[type];
    if (discKey && iDist >= 0) {
      const raw = parseGarminNumber(row[iDist]);
      if (raw != null && raw > 0) {
        const km = discKey === 's' ? raw / 1000 : raw;   // Schwimmbad-Strecken liefert Garmin in Metern, der Rest in km
        kd = { [discKey]: Math.round(Math.min(km, 500) * 100) / 100 };
      }
    }
    items.push({ date, dur, rawType: iType >= 0 ? row[iType] : '', title, type, gid, cal, hr, te, kd });
  }
  return items;
}
function showGarminPreview(items) {
  const ok = items.filter(x => !x.bad);
  if (!ok.length) return openModal(`<h3>Keine lesbaren Zeilen gefunden</h3><p class="small muted">Ist die Datei ein CSV-Export aus der Garmin-Connect-Aktivitätenliste? Erwartet werden Spalten für Datum und Dauer.</p><button class="btn btn-block" id="gpX">Schließen</button>`, sh => { $('#gpX', sh).onclick = closeModal; });
  ok.sort((a, b) => b.date.localeCompare(a.date));
  // Exakt: dieselbe Garmin-Aktivität (Zeitstempel+Titel) schon mal importiert. Ungefähr: eine Einheit mit
  // gleichem Datum/Art/ähnlicher Dauer existiert bereits (z. B. von Hand eingetragen, ohne Garmin-Kennung).
  const exactDup = it => S.log.some(l => l.gid && l.gid === it.gid);
  const fuzzyDup = it => S.log.some(l => l.date === it.date && l.type === it.type && Math.abs(l.dur - it.dur) <= 2);
  openModal(`<h3>📥 ${ok.length} Aktivität${ok.length === 1 ? '' : 'en'} gefunden</h3>
    <p class="small muted">Wähle aus, was ins Tagebuch übernommen werden soll.${items.length > ok.length ? ` ${items.length - ok.length} Zeile${items.length - ok.length === 1 ? '' : 'n'} war${items.length - ok.length === 1 ? '' : 'en'} nicht lesbar und wird${items.length - ok.length === 1 ? '' : 'en'} übersprungen.` : ''}</p>
    <div class="row"><button class="btn btn-sm" id="gpAll">Alle</button><button class="btn btn-sm" id="gpNone">Keine</button></div>
    <div style="max-height:50vh;overflow-y:auto;margin-top:8px">${ok.map((it, i) => {
      const ex = exactDup(it), fz = !ex && fuzzyDup(it);
      return `<label class="item" style="cursor:pointer"><input type="checkbox" data-gi="${i}" style="width:auto" ${(ex || fz) ? '' : 'checked'}>
        <div class="grow"><div class="t">${TYPES[it.type]}${it.title ? ' · ' + esc(it.title) : ''}</div>
        <div class="s">${fmtDate(it.date)} · ${it.dur} min${it.kd ? ' · ' + Object.values(it.kd)[0].toLocaleString('de-DE') + ' km' : ''}${it.cal ? ' · ' + Math.round(it.cal) + ' kcal' : ''}${it.rawType ? ' · Garmin: ' + esc(it.rawType) : ''}${ex ? ' · ✓ bereits importiert' : fz ? ' · evtl. schon im Tagebuch' : ''}</div></div></label>`;
    }).join('')}</div>
    <button class="btn btn-primary btn-block" id="gpGo" style="margin-top:10px">Ausgewählte übernehmen</button>
    <button class="btn btn-block" id="gpX" style="margin-top:8px">Abbrechen</button>`, sh => {
    $('#gpX', sh).onclick = closeModal;
    $('#gpAll', sh).onclick = () => $$('[data-gi]', sh).forEach(c => c.checked = true);
    $('#gpNone', sh).onclick = () => $$('[data-gi]', sh).forEach(c => c.checked = false);
    $('#gpGo', sh).onclick = () => {
      const chosen = $$('[data-gi]', sh).filter(c => c.checked).map(c => ok[+c.dataset.gi]);
      if (!chosen.length) return toast('Nichts ausgewählt.');
      chosen.forEach(it => {
        const entry = { id: uid(), ts: Date.now(), date: it.date, type: it.type, dur: it.dur, rpe: 0, gid: it.gid, note: it.title ? 'Garmin: ' + it.title : 'Garmin-Import' };
        if (it.kd) { entry.kd = it.kd; entry.km = kmSum(it.kd); }
        if (it.cal) entry.cal = Math.round(it.cal);
        if (it.hr) entry.hr = Math.round(it.hr);
        if (it.te != null) entry.te = it.te;
        S.log.push(entry);
      });
      S.log.sort(byTimeDesc); save(); closeModal(); toast(chosen.length + (chosen.length === 1 ? ' Einheit' : ' Einheiten') + ' importiert ✓'); route();
    };
  });
}
function importGarmin() {
  openModal(`<h3>📥 Aus Garmin Connect importieren</h3>
    <p class="small muted">Auf connect.garmin.com: <b>Aktivitäten</b> öffnen, gewünschte Aktivitäten auswählen, <b>„Exportieren CSV“</b>. Übernommen werden Datum, Art, Dauer, Strecke, Kalorien, Ø Herzfrequenz und Garmins Trainingseffekt – kein GPS, kein Streckenverlauf. Eine Live-Verbindung zu deinem Garmin-Konto gibt es nicht, da diese App ohne eigenen Server läuft.</p>
    <label class="btn btn-dark btn-block" for="gcFile">CSV-Datei auswählen</label><input type="file" id="gcFile" accept=".csv,text/csv" hidden>
    <button class="btn btn-block" id="gcX" style="margin-top:8px">Abbrechen</button>`, sh => {
    $('#gcX', sh).onclick = closeModal;
    $('#gcFile', sh).onchange = e => {
      const f = e.target.files[0]; if (!f) return; const rd = new FileReader();
      rd.onload = () => { try { showGarminPreview(parseGarminCsv(rd.result)); } catch (err) { toast('Datei nicht lesbar (' + err.message + ').'); } };
      rd.readAsText(f);
    };
  });
}
/* ---------- Duplikate im Tagebuch finden & bereinigen ----------
   Zwei Stufen, wie beim Import: exakt (gleiche Garmin-Kennung - mehrfach importiert) wird automatisch
   zum Löschen vorausgewählt; ungefähr (gleiches Datum/Art/ähnliche Dauer, z. B. von Hand doppelt
   eingetragen) wird nur zur Durchsicht angezeigt, nichts wird ohne Bestätigung gelöscht. */
function findLogDuplicates() {
  const entries = S.log.filter(l => l.type !== 'befinden');
  const used = new Set(); const groups = [];
  const byGid = {};
  entries.forEach(l => { if (l.gid) (byGid[l.gid] = byGid[l.gid] || []).push(l); });
  Object.values(byGid).forEach(g => { if (g.length > 1) { groups.push({ exact: true, entries: g }); g.forEach(l => used.add(l.id)); } });
  const rest = entries.filter(l => !used.has(l.id));
  rest.forEach((l, i) => {
    if (used.has(l.id)) return;
    const matches = rest.filter((o, j) => j > i && !used.has(o.id) && o.date === l.date && o.type === l.type && Math.abs(o.dur - l.dur) <= 2);
    if (matches.length) { const g = [l, ...matches]; groups.push({ exact: false, entries: g }); g.forEach(x => used.add(x.id)); }
  });
  return groups;
}
function showDuplicateCleanup() {
  const groups = findLogDuplicates();
  if (!groups.length) return toast('Keine Duplikate gefunden ✓');
  openModal(`<h3>🧹 ${groups.length} mögliche${groups.length === 1 ? 's' : ''} Duplikat${groups.length === 1 ? '' : 'e'} gefunden</h3>
    <p class="small muted">Je Gruppe ist automatisch ein Eintrag zum Behalten vorausgewählt (nicht angehakt) - hake an, was zusätzlich gelöscht werden soll, oder passe die Auswahl an.</p>
    <div style="max-height:55vh;overflow-y:auto">${groups.map((g, gi) => `
      <div class="card small" style="margin-top:8px">
        <b>${g.exact ? '✓ dieselbe Garmin-Aktivität' : 'Ähnliche Einträge'}</b>
        ${g.entries.map((l, ei) => `<label class="row" style="margin-top:6px;cursor:pointer">
          <input type="checkbox" data-dg="${gi}" data-de="${ei}" style="width:auto" ${ei === 0 ? '' : 'checked'}>
          <span class="grow small">${esc(entryTitle(l))} · ${fmtDate(l.date)} · ${l.dur} min${l.note ? ' · ' + esc(l.note) : ''}</span>
        </label>`).join('')}
      </div>`).join('')}</div>
    <button class="btn btn-danger btn-block" id="dcGo" style="margin-top:10px">Ausgewählte löschen</button>
    <button class="btn btn-block" id="dcX" style="margin-top:8px">Abbrechen</button>`, sh => {
    $('#dcX', sh).onclick = closeModal;
    $('#dcGo', sh).onclick = async () => {
      const toDelete = $$('[data-dg]', sh).filter(c => c.checked).map(c => groups[+c.dataset.dg].entries[+c.dataset.de].id);
      if (!toDelete.length) return toast('Nichts ausgewählt.');
      if (!await confirmBox(toDelete.length + (toDelete.length === 1 ? ' Eintrag' : ' Einträge') + ' endgültig löschen?', 'Löschen', true)) return;
      S.log = S.log.filter(l => !toDelete.includes(l.id));
      save(); closeModal(); toast(toDelete.length + (toDelete.length === 1 ? ' Eintrag' : ' Einträge') + ' gelöscht'); route();
    };
  });
}

/* ================= Athletik-Check ================= */
function tFmt(T, v) {
  if (T && T.time) { const s = Math.round(v), m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0') + ' min'; }
  return String(v).replace('.', ',') + (T ? ' ' + T.u : '');
}
function tDelta(T, d) {
  if (T.time) { const a = Math.abs(Math.round(d)); return (d > 0 ? '+' : '−') + Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0'); }
  return (d > 0 ? '+' : '') + String(Math.round(d * 100) / 100).replace('.', ',');
}
function tParse(T, str) {
  if (T && T.time) { const m = /^\s*(\d{1,3})\s*[:.,']\s*(\d{1,2})\s*$/.exec(String(str)); if (m && +m[2] < 60) return +m[1] * 60 + +m[2]; const n = num(str); return n == null ? null : Math.round(n * 60); }
  return num(str);
}
function testResults(tid) { return S.tests.filter(t => t.t === tid).sort((a, b) => a.date.localeCompare(b.date)); }
function viewTests() {
  setTitle('Leistungs-Check', true);
  const v = V(`<p class="muted small">Teste dich zu Beginn eines Plans und nach dem Plan (Retest). Vergleiche dich mit dir selbst – nicht mit anderen.</p>
    ${TESTS.map(t => { const r = testResults(t.id); const last = r[r.length - 1], prev = r[r.length - 2];
      let trend = ''; if (last && prev && t.better !== 'none') { const d = last.v - prev.v; const good = t.better === 'hi' ? d > 0 : d < 0;
        trend = d === 0 ? '<span class="badge">＝</span>' : `<span class="badge ${good ? 'ok' : ''}">${tDelta(t, d)}</span>`; }
      return `<div class="item" data-test="${t.id}"><div class="grow"><div class="t">${esc(t.n)}</div><div class="s">${last ? `${esc(tFmt(t, last.v))} · ${fmtDate(last.date)}` : 'noch kein Ergebnis'}</div></div>${trend}${CHEV}</div>`; }).join('')}
    <div class="card warn small">Tests nur gesund, ausgeruht und gut aufgewärmt. Für Vergleiche immer dieselbe Strecke und ähnliche Bedingungen wählen.</div>`);
  $$('[data-test]', v).forEach(el => el.onclick = () => testSheet(el.dataset.test));
}
function sparkline(vals) {
  if (vals.length < 2) return '';
  const mn = Math.min(...vals), mx = Math.max(...vals), W = 300, H = 70, P = 8; const rng = mx - mn || 1;
  const pts = vals.map((v, i) => [P + i * (W - 2 * P) / (vals.length - 1), H - P - (v - mn) / rng * (H - 2 * P)]);
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    ${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--accent)"/>`).join('')}</svg>`;
}
function testSheet(tid) {
  const t = TESTS.find(x => x.id === tid); const r = testResults(tid);
  const best = r.length && t.better !== 'none' ? (t.better === 'hi' ? Math.max(...r.map(x => x.v)) : Math.min(...r.map(x => x.v))) : null;
  openModal(`<h3>${esc(t.n)}</h3><p class="small muted">${esc(t.p)}</p>
    ${best != null ? `<p class="small">Bestwert: <b>${esc(tFmt(t, best))}</b></p>` : ''}
    ${sparkline(r.map(x => x.v))}
    <div class="grid2"><div><label class="f" for="tv">Ergebnis (${t.time ? 'Min:Sek' : esc(t.u)})</label><input id="tv" inputmode="${t.time ? 'text' : 'decimal'}" autocomplete="off" placeholder="${t.time ? 'z. B. 7:45' : ''}"></div>
      <div><label class="f" for="td">Datum</label><input id="td" type="date" value="${today()}" max="${today()}"></div></div>
    <button class="btn btn-primary btn-block" id="ts" style="margin-top:10px">Speichern</button>
    ${r.length ? `<h3 style="margin-top:16px">Verlauf</h3>${r.slice().reverse().map(x => `<div class="row small" style="padding:6px 0;border-top:1px solid var(--line)"><span class="grow">${fmtDate(x.date)}</span><b>${esc(tFmt(t, x.v))}</b><button class="btn btn-sm btn-danger" data-rm="${x.id}" aria-label="löschen">✕</button></div>`).join('')}` : ''}
    <button class="btn btn-block" id="tc" style="margin-top:12px">Schließen</button>`, sh => {
    $('#tc', sh).onclick = closeModal;
    $('#ts', sh).onclick = () => { const val = tParse(t, $('#tv', sh).value); if (val == null) return toast(t.time ? 'Bitte die Zeit als Min:Sek eingeben, z. B. 7:45.' : 'Bitte eine Zahl eingeben.');
      S.tests.push({ id: uid(), t: tid, v: val, date: $('#td', sh).value || today() }); save(); toast('Ergebnis gespeichert'); route(); testSheet(tid); };
    $$('[data-rm]', sh).forEach(b => b.onclick = () => { S.tests = S.tests.filter(x => x.id !== b.dataset.rm); save(); route(); testSheet(tid); });
  });
}

/* ================= Fortschritt ================= */
function weekRPE(n = 12) {
  const out = []; const mon = new Date(weekKey(today()) + 'T12:00:00');
  for (let i = n - 1; i >= 0; i--) {
    const k = new Date(mon); k.setDate(mon.getDate() - 7 * i); const key = k.toISOString().slice(0, 10);
    const vals = S.log.filter(l => weekKey(l.date) === key && l.type !== 'befinden' && l.rpe).map(l => l.rpe);
    out.push({ key, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null });
  }
  return out;
}
function niceMax(v) { if (v <= 0) return 60; const mag = Math.pow(10, Math.floor(Math.log10(v))); const n = v / mag; const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10; return step * mag; }
function wkLabel(key) { return new Date(key + 'T12:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }); }
/* Balken wachsen von der Grundlinie, oben abgerundet, unten eckig (siehe Chart-Richtlinien) */
function roundedTopPath(x, y, w, h, r) {
  if (h <= 0) return ''; r = Math.max(0, Math.min(r, w / 2, h));
  return `M${x},${y + h} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h} Z`;
}
function volumeChart(weeks) {
  const W = 320, H = 150, PL = 30, PR = 6, PT = 10, PB = 22;
  const plotW = W - PL - PR, plotH = H - PT - PB;
  const max = niceMax(Math.max(1, ...weeks.map(w => w.min)));
  const n = weeks.length, slot = plotW / n, barW = Math.min(24, slot * 0.6);
  const y0 = PT + plotH;
  const bars = weeks.map((w, i) => {
    const h = w.min / max * plotH; const x = PL + i * slot + (slot - barW) / 2; const y = y0 - h;
    return `<path class="mark" data-i="${i}" d="${roundedTopPath(x, y, barW, h, 4)}" fill="var(--chart)"></path>`;
  }).join('');
  const grid = [0, .5, 1].map(f => { const y = y0 - f * plotH;
    return `<line class="chart-grid" x1="${PL}" y1="${y}" x2="${W - PR}" y2="${y}"/><text class="chart-axis" x="${PL - 5}" y="${y + 3}" text-anchor="end">${Math.round(max * f)}</text>`; }).join('');
  const everyNth = Math.ceil(n / 5);
  const labels = weeks.map((w, i) => (i % everyNth === 0 || i === n - 1)
    ? `<text class="chart-axis" x="${PL + i * slot + slot / 2}" y="${H - 6}" text-anchor="middle">${wkLabel(w.key)}</text>` : '').join('');
  return {
    svg: `<svg viewBox="0 0 ${W} ${H}" class="chart-svg">${grid}${bars}${labels}</svg>`,
    tip: i => `KW ab ${wkLabel(weeks[i].key)} · ${fmtMin(weeks[i].min)} · ${weeks[i].count} Einheit${weeks[i].count === 1 ? '' : 'en'}`
  };
}
function rpeChart(weeks) {
  const W = 320, H = 150, PL = 22, PR = 6, PT = 10, PB = 22;
  const plotW = W - PL - PR, plotH = H - PT - PB;
  const n = weeks.length, slot = plotW / n;
  const x = i => PL + i * slot + slot / 2;
  const y = val => PT + plotH - (val - 1) / 9 * plotH; // RPE-Skala 1–10
  const grid = [1, 5.5, 10].map(val => `<line class="chart-grid" x1="${PL}" y1="${y(val)}" x2="${W - PR}" y2="${y(val)}"/><text class="chart-axis" x="${PL - 5}" y="${y(val) + 3}" text-anchor="end">${Math.round(val)}</text>`).join('');
  const segs = []; let cur = [];
  weeks.forEach((w, i) => { if (w.avg == null) { if (cur.length) segs.push(cur); cur = []; } else cur.push([x(i), y(w.avg), i]); });
  if (cur.length) segs.push(cur);
  const lines = segs.map(seg => `<polyline points="${seg.map(p => p[0] + ',' + p[1]).join(' ')}" fill="none" stroke="var(--chart)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`).join('');
  const dots = segs.flat().map(([px, py, i]) => `<circle class="mark" data-i="${i}" cx="${px}" cy="${py}" r="5" fill="var(--chart)" stroke="var(--card)" stroke-width="2"/>`).join('');
  const everyNth = Math.ceil(n / 5);
  const labels = weeks.map((w, i) => (i % everyNth === 0 || i === n - 1)
    ? `<text class="chart-axis" x="${x(i)}" y="${H - 6}" text-anchor="middle">${wkLabel(w.key)}</text>` : '').join('');
  return {
    svg: `<svg viewBox="0 0 ${W} ${H}" class="chart-svg">${grid}${lines}${dots}${labels}</svg>`,
    tip: i => `KW ab ${wkLabel(weeks[i].key)} · Ø RPE ${weeks[i].avg == null ? '–' : (Math.round(weeks[i].avg * 10) / 10).toLocaleString('de-DE')}`
  };
}
/* Tippen auf einen Balken/Punkt zeigt den Wert (Touch-Äquivalent zu Hover); Tippen daneben blendet ihn wieder aus. */
function wireChartTip(wrap, chart) {
  if (!wrap || !chart) return;
  let tipEl = null;
  const hide = () => { if (tipEl) tipEl.classList.remove('on'); };
  wrap.addEventListener('click', e => {
    const mark = e.target.closest('.mark');
    if (!mark) return hide();
    e.stopPropagation();
    if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'chart-tip'; wrap.appendChild(tipEl); }
    tipEl.textContent = chart.tip(+mark.dataset.i);
    const r = mark.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    let left = r.left + r.width / 2 - wr.left;
    tipEl.style.left = left + 'px';
    tipEl.style.top = (r.top - wr.top) + 'px';
    tipEl.classList.add('on');
    const tr = tipEl.getBoundingClientRect();   // nach dem Rendern: nicht über den Kartenrand hinausragen
    if (tr.left < wr.left) left += wr.left - tr.left; else if (tr.right > wr.right) left -= tr.right - wr.right;
    tipEl.style.left = left + 'px';
  });
  $('#view').addEventListener('click', e => { if (!wrap.contains(e.target)) hide(); });
}
/* ---------- Wochen-/Monats-/Jahresübersicht ----------
   Eine Statistik-Berechnung für drei Zeitraum-Arten, mit Vor-/Zurück-Navigation wie beim
   Kalender im Tagebuch. "ref" ist je nach Art ein Montags-Datum, "YYYY-MM" oder "YYYY". */
let statKind = 'week', statRef = null;
function periodBounds(kind, ref) {
  if (kind === 'week') { const d = new Date(ref + 'T12:00:00'); d.setDate(d.getDate() + 6); return { from: ref, to: d.toISOString().slice(0, 10) }; }
  if (kind === 'month') { const [y, m] = ref.split('-').map(Number); return { from: ref + '-01', to: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) }; }
  return { from: ref + '-01-01', to: ref + '-12-31' };
}
function periodLabel(kind, ref) {
  if (kind === 'week') { const b = periodBounds(kind, ref); return wkLabel(b.from) + '–' + wkLabel(b.to); }
  if (kind === 'month') return new Date(ref + '-01T12:00:00').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  return ref;
}
function currentStatRef(kind) { return kind === 'week' ? weekKey(today()) : kind === 'month' ? today().slice(0, 7) : today().slice(0, 4); }
function isCurrentPeriod(kind, ref) { return ref === currentStatRef(kind); }
function statShift(dir) {
  if (statKind === 'week') { const d = new Date(statRef + 'T12:00:00'); d.setDate(d.getDate() + 7 * dir); statRef = weekKey(d.toISOString().slice(0, 10)); }
  else if (statKind === 'month') { const [y, m] = statRef.split('-').map(Number); statRef = new Date(Date.UTC(y, m - 1 + dir, 1)).toISOString().slice(0, 7); }
  else statRef = String(+statRef + dir);
}
function periodStats(from, to) {
  const entries = S.log.filter(l => l.type !== 'befinden' && l.date >= from && l.date <= to);
  const rpeVals = entries.filter(l => l.rpe).map(l => l.rpe);
  const kd = { s: 0, r: 0, l: 0 };
  entries.forEach(l => { if (l.kd) Object.keys(kd).forEach(k => { kd[k] += l.kd[k] || 0; }); });
  const byType = {};
  entries.forEach(l => { byType[l.type] = (byType[l.type] || 0) + 1; });
  return {
    count: entries.length, min: entries.reduce((a, l) => a + (l.dur || 0), 0),
    avgRpe: rpeVals.length ? rpeVals.reduce((a, b) => a + b, 0) / rpeVals.length : null,
    cal: entries.reduce((a, l) => a + (l.cal || 0), 0), kd, byType
  };
}
function statsCard() {
  if (!statRef) statRef = currentStatRef(statKind);
  const { from, to } = periodBounds(statKind, statRef);
  const st = periodStats(from, to);
  const kdParts = Object.keys(DISC).filter(k => st.kd[k] > 0).map(k => DISC[k].icon + ' ' + (Math.round(st.kd[k] * 10) / 10).toLocaleString('de-DE') + ' km');
  const typeParts = Object.entries(st.byType).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<span class="badge" style="margin:2px 4px 2px 0">${esc(typeName(t))}: ${n}</span>`);
  return `<div class="card" style="margin-top:14px">
    <div class="chips">${[['week', 'Woche'], ['month', 'Monat'], ['year', 'Jahr']].map(([k, l]) => `<button class="chip ${statKind === k ? 'on' : ''}" data-sk="${k}">${l}</button>`).join('')}</div>
    <div class="row" style="margin-top:10px">
      <button class="btn btn-sm" id="statPrev">◀</button>
      <h3 class="grow" style="text-align:center;margin:0">${esc(periodLabel(statKind, statRef))}</h3>
      <button class="btn btn-sm" id="statNext" ${isCurrentPeriod(statKind, statRef) ? 'disabled' : ''}>▶</button>
    </div>
    ${st.count ? `
    <div class="stats" style="margin-top:10px">
      <div class="stat"><b>${st.count}</b><span>Einheiten</span></div>
      <div class="stat"><b>${fmtMin(st.min)}</b><span>Gesamtzeit</span></div>
      <div class="stat"><b>${st.avgRpe != null ? (Math.round(st.avgRpe * 10) / 10).toLocaleString('de-DE') : '–'}</b><span>Ø RPE</span></div>
    </div>
    ${kdParts.length ? `<p class="small" style="margin-top:10px">${kdParts.join(' · ')}</p>` : ''}
    ${st.cal ? `<p class="tiny">🔥 ${Math.round(st.cal).toLocaleString('de-DE')} kcal gesamt</p>` : ''}
    ${typeParts.length ? `<p style="margin-top:8px">${typeParts.join('')}</p>` : ''}
    ` : '<p class="muted small" style="margin-top:10px">Keine Einheiten in diesem Zeitraum.</p>'}
  </div>`;
}
function wireStatsCard(v) {
  $$('[data-sk]', v).forEach(b => b.onclick = () => { statKind = b.dataset.sk; statRef = currentStatRef(statKind); route(); });
  if ($('#statPrev', v)) $('#statPrev', v).onclick = () => { statShift(-1); route(); };
  if ($('#statNext', v)) $('#statNext', v).onclick = () => { statShift(1); route(); };
}
function viewProgress() {
  setTitle('Fortschritt', true);
  const weeks = weekLoads(12), rpeWeeks = weekRPE(12);
  const hasLog = S.log.some(l => l.type !== 'befinden');
  const vol = hasLog ? volumeChart(weeks) : null;
  const rpe = rpeWeeks.some(w => w.avg != null) ? rpeChart(rpeWeeks) : null;
  const doneTests = TESTS.filter(t => testResults(t.id).length);
  const v = V(`
    <p class="small muted" style="margin-top:6px">Dein Trainingsumfang, deine Belastung und deine Testergebnisse über die Zeit.</p>
    ${hasLog ? `<div class="card"><h3 style="margin-top:0">Trainingsumfang</h3><p class="tiny">Minuten pro Woche, letzte 12 Wochen</p>
      <div class="chart-wrap" id="volWrap">${vol.svg}</div></div>`
      : `<div class="card"><p class="muted small">Noch keine Trainings im Tagebuch – trag ein paar Einheiten ein, dann erscheint hier dein Trainingsumfang.</p></div>`}
    ${rpe ? `<div class="card" style="margin-top:14px"><h3 style="margin-top:0">Empfundene Anstrengung</h3><p class="tiny">Ø RPE pro Woche (1 = sehr leicht, 10 = maximal)</p>
      <div class="chart-wrap" id="rpeWrap">${rpe.svg}</div></div>` : ''}
    <h2>Statistik</h2>
    ${statsCard()}
    ${doneTests.length ? `<h2>Leistungs-Tests</h2>${doneTests.map(t => { const r = testResults(t.id); const last = r[r.length - 1];
      return `<a class="item" data-test="${t.id}"><div class="grow"><div class="t">${esc(t.n)}</div><div class="s">${esc(tFmt(t, last.v))} · ${fmtDate(last.date)}</div></div><div class="item-spark">${sparkline(r.map(x => x.v))}</div></a>`; }).join('')}`
      : '<h2>Leistungs-Tests</h2><p class="muted small">Noch keine Testergebnisse – im <a href="#tests">Leistungs-Check</a> eintragen.</p>'}
  `);
  $$('[data-test]', v).forEach(el => el.onclick = () => testSheet(el.dataset.test));
  if (vol) wireChartTip($('#volWrap', v), vol);
  if (rpe) wireChartTip($('#rpeWrap', v), rpe);
  wireStatsCard(v);
}

/* ================= QR: Kodieren / Teilen ================= */
/* QR-Format 2: Plan -> JSON -> LZ-komprimiert (Bytes) -> Base44 (nur QR-Alphanumerik-Zeichen, ohne Leerzeichen).
   Alphanumerik-Modus + Fehlerkorrektur L + max. ~440 Zeichen je Code = höchstens Version 11 (61 × 61 Module):
   grob genug für jede Handykamera, auch ausgedruckt. Das alte Format (AVGLT1) wird weiterhin gelesen. */
/* Format 3 (Standard): wie Format 2, aber mit Deflate statt LZ komprimiert (ca. 40 % weniger Zeichen → weniger Codes).
   Braucht CompressionStream (Chrome/Android ab 80, Safari/iOS ab 16.4); sonst automatisch Format 2. */
const QR_PREFIX = 'AVG2';
const HAS_DEFLATE = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
async function deflate(str) {
  const s = new Blob([new TextEncoder().encode(str)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
async function inflate(bytes, maxBytes = 300000) {
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const chunks = []; let total = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; total += value.length;
    if (total > maxBytes) { reader.cancel(); throw new Error('Daten zu groß'); } chunks.push(value); }
  const out = new Uint8Array(total); let o = 0; chunks.forEach(c => { out.set(c, o); o += c.length; });
  return new TextDecoder().decode(out);
}
const QR_MAX = 440;
const B44 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$%*+-./:';
function b44enc(bytes) {
  let o = '';
  for (let i = 0; i < bytes.length; i += 2) {
    if (i + 1 < bytes.length) { let v = bytes[i] * 256 + bytes[i + 1]; const c = v % 44; v = (v - c) / 44; const d = v % 44; o += B44[c] + B44[d] + B44[(v - d) / 44]; }
    else { const v = bytes[i]; o += B44[v % 44] + B44[Math.floor(v / 44)]; }
  }
  return o;
}
function b44dec(str) {
  const out = []; const val = ch => { const k = B44.indexOf(ch); if (k < 0) throw new Error('Zeichen'); return k; };
  for (let i = 0; i < str.length; i += 3) {
    if (i + 2 < str.length) { const v = val(str[i]) + val(str[i + 1]) * 44 + val(str[i + 2]) * 1936; if (v > 65535) throw new Error('Daten'); out.push(v >> 8, v & 255); }
    else if (i + 1 < str.length) { const v = val(str[i]) + val(str[i + 1]) * 44; if (v > 255) throw new Error('Daten'); out.push(v); }
    else throw new Error('Länge');
  }
  return new Uint8Array(out);
}
function trimArr(a) { a = a.slice(); while (a.length && (a[a.length - 1] === '' || a[a.length - 1] == null)) a.pop(); return a; }
async function encodePlans(plans) {
  const usedCustom = new Set(); plans.forEach(p => p.days.forEach(d => d.i.forEach(i => { if (!EXMAP[i.ex]) usedCustom.add(i.ex); })));
  const payload = { k: 'plans',
    x: [...usedCustom].map(id => { const e = ex(id); return trimArr([id, e.n, e.cat, e.eq || '', e.d || '', (e.c || []).join('\n')]); }),
    p: plans.map(p => [p.name, p.sport || '', p.weeks || 0, p.dl || 0, p.notes || '', p.days.map(d => [d.n, d.i.map(i => trimArr([i.ex, i.sets, i.reps, i.rest, i.load || '', i.note || '']))])]) };
  return encodeObj(payload);
}
async function encodeObj(payload) {
  const json = JSON.stringify(payload);
  if (HAS_DEFLATE) { try { return { ver: 'AVG3', data: b44enc(await deflate(json)) }; } catch (e) { /* Fallback */ } }
  return { ver: 'AVG2', data: b44enc(LZString.compressToUint8Array(json)) };
}
function chunksFor(enc) {
  const data = enc.data, ver = enc.ver;
  const n = Math.max(1, Math.ceil(data.length / QR_MAX)); const size = Math.ceil(data.length / n);
  const gid = Array.from({ length: 4 }, () => '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 34)]).join('');
  return Array.from({ length: n }, (_, i) => `${ver}:${i + 1}/${n}:${gid}:${data.slice(i * size, (i + 1) * size)}`);
}
function qrSvg(text) {
  const alnum = /^[0-9A-Z $%*+\-./:]*$/.test(text);
  const q = qrcode(0, alnum ? 'L' : 'M'); q.addData(text, alnum ? 'Alphanumeric' : 'Byte'); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 4, scalable: true });   // 4 Module Ruhezone (Norm)
}
let shareCycle = null;
function stopShareCycle() { clearInterval(shareCycle); shareCycle = null; }
function appUrl() { return location.href.split('#')[0]; }
async function viewShare(id) {
  const plans = id === 'all' ? S.plans : S.plans.filter(p => p.id === id);
  if (!plans.length) return go('#plans');
  setTitle('Per QR teilen', true);
  const token = location.hash; V('<p class="muted" style="text-align:center;margin-top:30px">QR-Codes werden erzeugt …</p>');
  const enc = await encodePlans(plans); if (location.hash !== token) return;
  const data = enc.data; const parts = chunksFor(enc); let cur = 0;
  const link = appUrl() + '#import=' + encodeURIComponent(`${enc.ver}:1/1:LINK:${data}`);
  const v = V(`
    <p class="small muted">${plans.length === 1 ? `„${esc(plans[0].name)}“` : plans.length + ' Pläne'} – Schüler öffnen die App, tippen oben rechts auf <b>▣</b> und scannen den Code.</p>
    <div class="qr-box" id="qr"></div>
    ${parts.length > 1 ? `<p style="text-align:center"><b id="pi">Code 1 von ${parts.length}</b></p>
      <p class="small muted" style="text-align:center">Großer Plan: Die Codes wechseln automatisch. Einfach die Kamera ruhig draufhalten, bis alle Teile erfasst sind. Klappt es nicht, mit ◀ ▶ einzeln weiterschalten.</p>
      <div class="btns"><button class="btn" id="prev">◀</button><button class="btn" id="auto">⏸ Pause</button><button class="btn" id="next">▶</button></div>` : ''}
    <div class="btns"><button class="btn" id="shLink">🔗 Link teilen</button><button class="btn" id="cpCode">Code kopieren</button></div>
    <p class="tiny">Tipp für die Halle: Bildschirmhelligkeit hoch, Code ggf. auf dem Beamer zeigen oder ausdrucken.</p>
    <button class="btn btn-block" id="print">🖨 QR-Codes drucken</button>
  `);
  const show = () => { $('#qr', v).innerHTML = qrSvg(parts[cur]); if ($('#pi', v)) $('#pi', v).textContent = `Code ${cur + 1} von ${parts.length}`; };
  show();
  if (parts.length > 1) {
    const auto = () => { stopShareCycle(); shareCycle = setInterval(() => { cur = (cur + 1) % parts.length; show(); }, 2000); };
    auto();
    $('#prev', v).onclick = () => { stopShareCycle(); $('#auto', v).textContent = '▶ Auto'; cur = (cur - 1 + parts.length) % parts.length; show(); };
    $('#next', v).onclick = () => { stopShareCycle(); $('#auto', v).textContent = '▶ Auto'; cur = (cur + 1) % parts.length; show(); };
    $('#auto', v).onclick = () => { if (shareCycle) { stopShareCycle(); $('#auto', v).textContent = '▶ Auto'; } else { auto(); $('#auto', v).textContent = '⏸ Pause'; } };
  }
  $('#shLink', v).onclick = async () => {
    if (!/^https?:/.test(location.protocol)) return toast('Links funktionieren erst, wenn die App online gehostet ist.');
    if (navigator.share) { try { await navigator.share({ title: 'Trainingsplan', text: plans.map(p => p.name).join(', '), url: link }); } catch (e) { /* abgebrochen */ } }
    else copyText(link, 'Link kopiert');
  };
  $('#cpCode', v).onclick = () => copyText(`${enc.ver}:1/1:TEXT:${data}`, 'Code kopiert – kann im Scanner eingefügt werden');
  $('#print', v).onclick = () => {
    const w = window.open('', '_blank'); if (!w) return toast('Pop-up blockiert');
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>QR – ${esc(plans.map(p => p.name).join(', '))}</title>
      <style>body{font-family:system-ui,sans-serif;margin:20px}.q{display:inline-block;width:30%;min-width:55mm;margin:1.5%;text-align:center;page-break-inside:avoid}.q svg{width:100%;height:auto}img{height:60px}</style></head><body>
      <img src="${LOGO}" alt=""><h2>${esc(plans.map(p => p.name).join(', '))}</h2><p>In der TriTeam-App auf ▣ tippen und ${parts.length > 1 ? 'alle Codes nacheinander' : 'den Code'} scannen.</p>
      ${parts.map((p, i) => `<div class="q">${qrSvg(p)}<b>${parts.length > 1 ? `Teil ${i + 1} / ${parts.length}` : ''}</b></div>`).join('')}
      <script>setTimeout(()=>print(),400)<\/script></body></html>`);
    w.document.close();
  };
}
function copyText(t, msg) {
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast(msg), () => fallbackCopy(t, msg)); else fallbackCopy(t, msg);
}
function fallbackCopy(t, msg) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); toast(msg); } catch (e) { toast('Kopieren nicht möglich'); } a.remove(); }

/* ================= QR: Scannen / Import ================= */
/* jsQR wird nicht mehr in index.html eingebettet (ca. 10.000 Zeilen, nur fuer
   das QR-Scannen gebraucht), sondern erst bei Bedarf nachgeladen. */
let jsQRPromise = null;
function loadJsQR() {
  if (window.jsQR) return Promise.resolve();
  if (jsQRPromise) return jsQRPromise;
  jsQRPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = pageUrl().replace(/[^/]*$/, '') + 'vendor/jsqr.js';
    s.onload = resolve;
    s.onerror = () => { jsQRPromise = null; reject(new Error('jsQR konnte nicht geladen werden')); };
    document.head.appendChild(s);
  });
  return jsQRPromise;
}
let camStream = null, scanLoop = null, scanParts = null;
function stopCamera() {
  if (scanLoop) { cancelAnimationFrame(scanLoop); clearTimeout(scanLoop); scanLoop = null; }
  if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; }
}
function viewScan() {
  setTitle('QR-Code scannen', true);
  scanParts = null;
  loadJsQR().catch(() => { /* egal - erst beim tatsaechlichen Scannen noetig, dann erneut versucht */ });
  const v = V(`
    <p class="small muted">Halte die Kamera auf den QR-Code deines Trainers.</p>
    <div class="scan-wrap" id="sw"><video id="vid" playsinline muted></video><div class="scan-frame"></div></div>
    <div id="scanStatus" class="small" style="text-align:center;min-height:2.6em"></div>
    <div class="btns"><button class="btn btn-danger" id="scanCancel">✕ Abbrechen</button><button class="btn" id="scanReset" hidden>↺ Neu beginnen</button><button class="btn btn-dark" id="camStart">📷 Kamera starten</button></div>
    <div class="card small" id="scanHelp" hidden><b>Klappt nicht?</b><ul class="cue">
      <li>Abstand ändern: Der Code sollte etwa zwei Drittel des Rahmens füllen.</li>
      <li>Bildschirm des Trainers heller stellen, Spiegelungen vermeiden.</li>
      <li>Handy ruhig halten. Bei mehreren Codes kann der Trainer mit ◀ ▶ einzeln weiterschalten.</li>
      <li>Oder ein Foto bzw. einen Screenshot des Codes verwenden: <b>Foto wählen</b>.</li></ul></div>
    <div class="btns"><label class="btn" for="imgIn">🖼 Foto wählen</label></div>
    <input type="file" id="imgIn" accept="image/*" hidden>
    <details class="card small"><summary><b>Code von Hand einfügen</b></summary>
      <textarea id="codeIn" placeholder="AVG3:…" style="margin-top:8px"></textarea><button class="btn btn-sm btn-dark" id="codeGo" style="margin-top:6px">Importieren</button></details>
  `);
  const status = $('#scanStatus', v);
  let helpT = setTimeout(() => { const h = $('#scanHelp', v); if (h) h.hidden = false; }, 15000);
  $('#scanCancel', v).onclick = () => { clearTimeout(helpT); stopCamera(); scanParts = null; toast('Scan abgebrochen'); go(S.plans.length ? '#plans' : '#home'); };
  $('#scanReset', v).onclick = () => { scanParts = null; status.textContent = 'Neu gestartet – suche QR-Code …'; $('#scanReset', v).hidden = true; };
  const start = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { status.textContent = 'Kamera nicht verfügbar. Nutze „Foto wählen“ (die App muss über https geöffnet sein).'; return; }
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      try { const tr = camStream.getVideoTracks()[0]; const cap = tr.getCapabilities ? tr.getCapabilities() : {};
        if (cap.focusMode && cap.focusMode.includes('continuous')) await tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) { /* optional */ }
    } catch (e) { status.textContent = 'Kein Kamerazugriff. Erlaube die Kamera in den Browser-Einstellungen oder nutze „Foto wählen“.'; return; }
    const vid = $('#vid', v); if (!vid) return stopCamera(); vid.srcObject = camStream; await vid.play().catch(() => {});
    $('#camStart', v).hidden = true; status.textContent = 'Suche QR-Code …';
    const det = ('BarcodeDetector' in window) ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;
    const cv = document.createElement('canvas'); const ctx = cv.getContext('2d', { willReadFrequently: true });
    const tick = async () => {
      if (!camStream) return;
      if (vid.readyState >= 2) {
        let txt = null;
        try {
          if (det) { const r = await det.detect(vid); if (r[0]) txt = r[0].rawValue; }
          else if (window.jsQR) {
            // mittleren Bildausschnitt in voller Auflösung auswerten (bessere Erkennung als das verkleinerte Gesamtbild)
            const vw = vid.videoWidth, vh = vid.videoHeight, side = Math.round(Math.min(vw, vh) * 0.8);
            const out = Math.min(side, 800); cv.width = cv.height = out;
            ctx.drawImage(vid, (vw - side) / 2, (vh - side) / 2, side, side, 0, 0, out, out);
            const img = ctx.getImageData(0, 0, out, out);
            const r = jsQR(img.data, out, out, { inversionAttempts: 'dontInvert' }); if (r) txt = r.data; }
          // sonst: jsQR laedt noch (wird in viewScan() angestossen) - naechster Tick versucht es erneut
        } catch (e) { /* weiter */ }
        if (txt && onScanned(txt, status)) return;
      }
      scanLoop = setTimeout(tick, 150);
    };
    tick();
  };
  $('#camStart', v).onclick = start;
  start();
  $('#imgIn', v).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    e.target.value = '';
    try { await loadJsQR(); } catch (err) { status.textContent = 'Foto-Erkennung konnte nicht geladen werden (offline?). Bitte erneut versuchen.'; return; }
    const img = new Image(); img.onload = () => {
      const cv = document.createElement('canvas'); const s = Math.min(1600, Math.max(img.width, img.height)) / Math.max(img.width, img.height);
      cv.width = img.width * s; cv.height = img.height * s; const c = cv.getContext('2d'); c.drawImage(img, 0, 0, cv.width, cv.height);
      const r = jsQR(c.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height); URL.revokeObjectURL(img.src);
      if (!r) status.textContent = 'Im Foto wurde kein QR-Code gefunden.'; else onScanned(r.data, status);
    }; img.src = URL.createObjectURL(f);
  };
  $('#codeGo', v).onclick = () => { const t = $('#codeIn', v).value.trim(); if (t) onScanned(t, status); };
  v.addEventListener('scanprogress', () => { $('#scanReset', v).hidden = false; clearTimeout(helpT); });
}
/* liefert true, wenn fertig */
function onScanned(txt, status) {
  const m = /^(AVGLT1|AVG2|AVG3):(\d+)\/(\d+):([A-Za-z0-9]+):(.*)$/s.exec(txt.trim());
  if (!m) { status.textContent = 'Das ist kein Trainingsplan-Code der App.'; return false; }
  const ver = m[1], i = +m[2], n = +m[3], gid = m[4];
  if (n < 1 || n > 60 || i < 1 || i > n) return false;
  if (!scanParts || scanParts.gid !== gid) scanParts = { gid, n, ver, got: {} };
  if (!scanParts.got[i]) { scanParts.got[i] = m[5]; if (navigator.vibrate) navigator.vibrate(40); $('#view').dispatchEvent(new Event('scanprogress')); }
  const have = Object.keys(scanParts.got).length;
  if (have < n) {
    const missing = Array.from({ length: n }, (_, k) => k + 1).filter(k => !scanParts.got[k]);
    status.innerHTML = `<div class="progress"><i style="width:${have / n * 100}%"></i></div><b>${have} von ${n} Teilen erfasst</b><br><span class="muted">Fehlt noch: ${missing.join(', ')}</span>`;
    return false;
  }
  const data = Array.from({ length: n }, (_, k) => scanParts.got[k + 1]).join('');
  stopCamera(); scanParts = null; status.textContent = '✓ Code vollständig';
  handleCode(`${ver}:1/1:X:${data}`);
  return true;
}
async function decodePayload(code) {
  const m = /^(AVGLT1|AVG2|AVG3):1\/1:[A-Za-z0-9]+:(.*)$/s.exec(code.trim()); if (!m) throw new Error('Format');
  if (m[1] === 'AVG3' && !HAS_DEFLATE) throw new Error('Browser zu alt – bitte Handy/Browser aktualisieren (iPhone: ab iOS 16.4)');
  const json = m[1] === 'AVG3' ? await inflate(b44dec(m[2])) : m[1] === 'AVG2' ? LZString.decompressFromUint8Array(b44dec(m[2])) : LZString.decompressFromEncodedURIComponent(m[2]);
  if (!json) throw new Error('Daten beschädigt');
  const o = JSON.parse(json);
  if (o && o.k === 'report') return { report: sanitizeReport(o) };
  if (!o || o.k !== 'plans' || !Array.isArray(o.p)) throw new Error('Unbekannter Inhalt');
  return sanitizePlans(o);
}
function sanitizePlans(o, big) {   // big: Plan-Dateien/Archiv (mehr Pläne und Übungen als per QR)
  const str = (v, max) => String(v == null ? '' : v).slice(0, max);
  const int = (v, lo, hi) => Math.min(hi, Math.max(lo, parseInt(v) || 0));
  const xs = (Array.isArray(o.x) ? o.x : []).slice(0, big ? 5000 : 100).map(a => ({ oid: str(a[0], 40), n: str(a[1], 50) || 'Übung', cat: CATS[a[2]] ? a[2] : 'kraft', eq: str(a[3], 40), d: str(a[4], 500), c: str(a[5], 300).split('\n').filter(Boolean) }));
  const plans = o.p.slice(0, big ? 500 : 30).map(a => ({ name: str(a[0], 60) || 'Plan', sport: SPORTS[a[1]] ? a[1] : '', weeks: int(a[2], 0, 52), dl: int(a[3], 0, 12), notes: str(a[4], 600),
    days: (Array.isArray(a[5]) ? a[5] : []).slice(0, 14).map(d => ({ n: str(d[0], 40) || 'Einheit', i: (Array.isArray(d[1]) ? d[1] : []).slice(0, 40).map(i => ({
      ex: str(i[0], 40), sets: int(i[1], 1, 20), reps: str(i[2], 24), rest: int(i[3], 0, 600), load: str(i[4], 30), note: str(i[5], 80) })) })) }));
  return { plans, xs };
}
async function handleCode(code) {
  let res; try { res = await decodePayload(code); } catch (e) { toast('Code konnte nicht gelesen werden (' + e.message + ').'); return; }
  if (res.report) return receiveReport(res.report);
  showPlanImport(res, 'per QR empfangen');
}
function showPlanImport(res, srcLabel) {
  const { plans } = res;
  const used = new Set(plans.flatMap(p => p.days.flatMap(d => d.i.map(i => i.ex))));
  const xs = (res.xs || []).filter(x => used.has(x.oid));   // nur Übungen der gewählten Pläne
  if (!plans.length) return toast('Keine Pläne gefunden.');
  openModal(`<h3>Trainingsplan empfangen 📥</h3>
    ${plans.map(p => `<div class="card"><div class="row"><b class="grow">${esc(p.name)}</b>${sportBadge(p.sport)}</div>
      <p class="small muted">${p.days.length} Einheiten · ${p.days.reduce((a, d) => a + d.i.length, 0)} Übungen${p.weeks ? ' · ' + p.weeks + ' Wochen' : ''}</p>
      ${p.notes ? `<p class="small">${esc(p.notes)}</p>` : ''}</div>`).join('')}
    ${xs.length ? `<p class="small muted">Enthält ${xs.length} eigene Übung(en) des Trainers.</p>` : ''}
    <label class="row"><input type="checkbox" id="impAct" style="width:auto" ${plans.length === 1 ? 'checked' : ''}> <span>Als aktiven Plan setzen</span></label>
    <div class="btns"><button class="btn" id="ix">Abbrechen</button><button class="btn btn-primary" id="ii">Importieren</button></div>`, sh => {
    $('#ix', sh).onclick = () => { closeModal(); route(); };
    $('#ii', sh).onclick = () => {
      const idMap = {};
      xs.forEach(x => { const same = S.customEx.find(c => c.n === x.n && c.d === x.d);
        if (same) idMap[x.oid] = same.id; else { const nid = 'c_' + uid(); idMap[x.oid] = nid; S.customEx.push({ id: nid, n: x.n, cat: x.cat, eq: x.eq, d: x.d, c: x.c, sp: '', custom: true, def: [3, '10', 60] }); } });
      const added = plans.map(p => { p.days.forEach(d => { d.i = d.i.map(i => ({ ...i, ex: EXMAP[i.ex] ? i.ex : (idMap[i.ex] || i.ex) })).filter(i => EXMAP[i.ex] || S.customEx.some(c => c.id === i.ex)); });
        return { ...p, id: uid(), src: srcLabel + ' am ' + new Date().toLocaleDateString('de-DE'), created: today() }; });
      S.plans.unshift(...added);
      if ($('#impAct', sh).checked) S.activePlan = { id: added[0].id, start: today() };
      save(); closeModal(); toast(added.length === 1 ? 'Plan importiert ✓' : added.length + ' Pläne importiert ✓'); go('#plan-' + added[0].id);
    };
  });
}

/* ================= Mehr ================= */
function viewMore() {
  setTitle('Mehr', false);
  const p = S.profile; const standalone = isStandalone();
  const v = V(`
    <a class="item" href="#profile"><div class="grow"><div class="t">Profil</div><div class="s">${esc(p.name || 'ohne Namen')} · ${SPORTS[p.sport] ? SPORTS[p.sport].name : ''} · ${esc((LEVELS[p.level] || '').split(' (')[0])}</div></div>${CHEV}</a>

    <h2>Training &amp; Fortschritt</h2>
    <a class="item" href="#fortschritt"><div class="grow"><div class="t">📈 Fortschritt</div><div class="s">Trainingsumfang, Belastung und Testergebnisse über die Zeit</div></div>${CHEV}</a>
    <a class="item" href="#tests"><div class="grow"><div class="t">⏱ Leistungs-Check</div><div class="s">Schwimm-, Rad-, Lauf- und Athletiktests mit Verlauf</div></div>${CHEV}</a>
    <a class="item" href="#ziele"><div class="grow"><div class="t">🎯 Ziele</div><div class="s">${activeGoals().length} aktiv · ${S.goals.filter(g => g.done).length} erreicht</div></div>${CHEV}</a>
    <a class="item" href="#wettkaempfe"><div class="grow"><div class="t">🏆 Wettkämpfe</div><div class="s">Planen, Ergebnisse eintragen</div></div>${CHEV}</a>
    <a class="item" href="#arten"><div class="grow"><div class="t">🎨 Trainingsarten</div><div class="s">Eigene Arten für das Tagebuch</div></div>${CHEV}</a>
    <a class="item" href="#templates"><div class="grow"><div class="t">📋 Planvorlagen</div><div class="s">Triathlon, Schwimmen, Radfahren, Laufen</div></div>${CHEV}</a>

    <h2>Sicherheit &amp; Erinnerungen</h2>
    <a class="item" href="#safety"><div class="grow"><div class="t">❤️ Sicherheit &amp; Gesundheit</div><div class="s">Die wichtigsten Regeln</div></div>${CHEV}</a>
    <label class="item" style="cursor:pointer"><div class="grow"><div class="t">🔔 Trainingserinnerung</div><div class="s">Erinnert dich, wenn für heute ein Training ansteht und du noch nichts eingetragen hast</div></div><input type="checkbox" id="remMode" style="width:auto" ${S.settings && S.settings.reminder ? 'checked' : ''}></label>
    <p class="tiny">${!('Notification' in window) ? '⚠️ Dieser Browser unterstützt keine Benachrichtigungen.' : 'Ohne eigenen Server kann die Erinnerung nicht von selbst aufwachen – sie erscheint, sobald du die App an einem Trainingstag öffnest. Am zuverlässigsten, wenn die App installiert ist und im Hintergrund offen bleibt.'}</p>

    <h2>Trainer &amp; Team</h2>
    <a class="item" href="#bericht"><div class="grow"><div class="t">📤 Wochenbericht an Trainer</div><div class="s">Per QR-Code oder Text-Code, du entscheidest, was übertragen wird</div></div>${CHEV}</a>
    <label class="item" style="cursor:pointer"><div class="grow"><div class="t">👥 Trainer-Modus</div><div class="s">Wochenberichte der Schüler empfangen und auswerten</div></div><input type="checkbox" id="trMode" style="width:auto" ${S.profile.trainer ? 'checked' : ''}></label>
    ${S.profile.trainer ? `<a class="item" href="#kader"><div class="grow"><div class="t">👥 Kader (${S.kader.length})</div><div class="s">Übersicht mit Ampel je Athlet</div></div>${CHEV}</a>` : ''}
    <a class="item" href="#share-all"><div class="grow"><div class="t">▣ Alle Pläne per QR teilen</div><div class="s">${S.plans.length} Pläne in einem Code-Paket</div></div>${CHEV}</a>
    <p class="small muted">Einzelne Pläne teilst du in der Planansicht über „Per QR teilen“. Plan erstellen → teilen → Schüler scannen. Fertig.</p>

    <h2>Bildschirm</h2>
    <div class="card small">
      <label class="f" for="setAwake" style="margin-top:0">Bildschirm anlassen</label>
      <select id="setAwake"><option value="always" ${kaSettings().awake === 'always' ? 'selected' : ''}>Immer, solange die App offen ist</option><option value="training" ${kaSettings().awake === 'training' ? 'selected' : ''}>Nur während eines Trainings oder Timers</option><option value="off" ${kaSettings().awake === 'off' ? 'selected' : ''}>Nie (Einstellung des Handys gilt)</option></select>
      <label class="f" for="setDim">Abdunkeln nach</label>
      <select id="setDim" ${kaSettings().awake === 'off' ? 'disabled' : ''}>${[[1, '1 Minute ohne Berührung'], [2, '2 Minuten ohne Berührung'], [5, '5 Minuten ohne Berührung'], [0, 'nie abdunkeln']].map(([m, l]) => `<option value="${m}" ${kaSettings().dim === m ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <p class="tiny" style="margin-top:8px">${HAS_WAKELOCK ? '✓ Dieses Gerät unterstützt das Anlassen des Bildschirms.' : '⚠️ Dieser Browser kann den Bildschirm nicht anlassen. Abhilfe: in den Handy-Einstellungen die automatische Bildschirmsperre verlängern.'} Während der Timer läuft, wird nicht abgedunkelt. Ein angelassener Bildschirm braucht mehr Akku.</p>
    </div>

    <h2>App &amp; Daten</h2>
    ${standalone ? '<p class="small">✓ App ist auf diesem Gerät installiert.</p>' : '<button class="btn btn-primary btn-block" id="inst">📲 App aufs Handy installieren</button>'}
    <button class="btn btn-block" id="appUpd" style="margin-top:8px">🔄 Nach Update suchen <span class="tiny">(installiert: Version ${APP_VERSION})</span></button>
    <button class="btn btn-block" id="appQr" style="margin-top:8px">▣ QR-Code zur App-Adresse zeigen</button>
    <div class="btns"><button class="btn" id="exp">💾 Sicherung teilen/speichern</button><label class="btn" for="impF">⬆ Sicherung laden</label></div>
    <p class="tiny">${S.lastBackup ? 'Letzte Sicherung: ' + fmtDate(S.lastBackup) : 'Noch keine Sicherung erstellt.'}</p>
    <input type="file" id="impF" accept="application/json,.json" hidden>
    <div class="btns"><button class="btn" id="csvLog">📊 Tagebuch als Tabelle</button><button class="btn" id="csvTests">📊 Tests als Tabelle</button></div>
    <p class="tiny">Tabellen (CSV) lassen sich direkt mit Excel oder Numbers öffnen.</p>
    <button class="btn btn-danger btn-block" id="wipe">Alle Daten löschen</button>
    <p class="tiny" style="margin-top:16px">Alle Daten liegen ausschließlich auf diesem Gerät (Browser-Speicher). Beim Löschen der Browserdaten gehen sie verloren – mache gelegentlich eine Datensicherung.<br>
    TriTeam · Version ${APP_VERSION} · Beispiellogo · Enthält jsQR (Apache-2.0), qrcode-generator (MIT), lz-string (MIT).</p>

    <h2>Rechtliches</h2>
    <a class="item" href="#impressum"><div class="grow"><div class="t">Impressum</div></div>${CHEV}</a>
    <a class="item" href="#datenschutz"><div class="grow"><div class="t">Datenschutz</div></div>${CHEV}</a>
  `);
  if ($('#inst', v)) $('#inst', v).onclick = showInstall;
  $('#trMode', v).onchange = async e => {
    if (e.target.checked) {
      const ok = await confirmBox('Trainer-Modus einschalten? Empfangene Berichte enthalten Gesundheitsdaten (Schlaf, Beschwerden). Bitte nur nach Absprache mit Schulleitung bzw. Verein nutzen.', 'Einschalten');
      S.profile.trainer = ok;
    } else S.profile.trainer = false;
    save(); route();
  };
  $('#appUpd', v).onclick = async () => { $('#appUpd', v).disabled = true; await checkUpdate(false); if ($('#appUpd')) $('#appUpd').disabled = false; };
  $('#appQr', v).onclick = () => {
    if (!IS_WEB) return toast('Erst verfügbar, wenn die App online ist.');
    const url = location.href.split('#')[0];
    openModal(`<h3>App-Adresse</h3><p class="small muted">Schüler scannen diesen Code mit der normalen Handy-Kamera, öffnen die Seite und installieren die App.</p>
      <div class="qr-box">${qrSvg(url)}</div><p class="small" style="text-align:center;word-break:break-all">${esc(url)}</p>
      <button class="btn btn-dark btn-block" id="qc">Schließen</button>`, sh => { $('#qc', sh).onclick = closeModal; });
  };
  $('#exp', v).onclick = doBackup;
  $('#remMode', v).onchange = async e => {
    if (e.target.checked) {
      if (!('Notification' in window)) { e.target.checked = false; return toast('Dieser Browser unterstützt keine Benachrichtigungen.'); }
      let perm = Notification.permission;
      if (perm === 'default') perm = await Notification.requestPermission();
      if (perm !== 'granted') { e.target.checked = false; return toast('Bitte erlaube Benachrichtigungen in den Browser- bzw. Handy-Einstellungen.'); }
      S.settings = Object.assign(S.settings || {}, { reminder: true }); save(); toast('Trainingserinnerung aktiviert ✓');
      checkTrainingReminder();
    } else { S.settings = Object.assign(S.settings || {}, { reminder: false }); save(); }
  };
  $('#setAwake', v).onchange = e => { S.settings = Object.assign(kaSettings(), { awake: e.target.value }); save(); kaUpdate(); route(); };
  $('#setDim', v).onchange = e => { S.settings = Object.assign(kaSettings(), { dim: +e.target.value }); save(); kaUpdate(); toast('Gespeichert'); };
  $('#csvLog', v).onclick = () => S.log.length ? exportLog() : toast('Noch keine Tagebuch-Einträge.');
  $('#csvTests', v).onclick = () => S.tests.length ? exportTests() : toast('Noch keine Testergebnisse.');
  $('#impF', v).onchange = e => {
    const f = e.target.files[0]; if (!f) return; const r = new FileReader();
    r.onload = async () => { try { const o = JSON.parse(r.result); if (!o || o.v !== 1 || !Array.isArray(o.plans) || !Array.isArray(o.log)) throw 0;
        if (!await confirmBox('Sicherung laden? Die aktuellen Daten werden ersetzt.', 'Laden', true)) return;
        S = Object.assign(blank(), o); save(); toast('Sicherung geladen'); go('#home'); } catch (err) { toast('Datei ist keine gültige Sicherung.'); } };
    r.readAsText(f); e.target.value = '';
  };
  $('#wipe', v).onclick = async () => { if (!await confirmBox('Wirklich ALLE Daten (Pläne, Tagebuch, Tests) löschen?', 'Alles löschen', true)) return; localStorage.removeItem(KEY); idbSave(blank()); S = blank(); go('#onboard'); };
}
function viewProfile() {
  setTitle('Profil', true); const p = S.profile;
  const v = V(`<label class="f" for="pn">Vorname / Spitzname</label><input id="pn" maxlength="30" value="${esc(p.name)}">
    <label class="f" for="ps">Sportart</label><select id="ps">${Object.entries(SPORTS).map(([k, s]) => `<option value="${k}" ${p.sport === k ? 'selected' : ''}>${s.icon} ${s.name}</option>`).join('')}</select>
    <label class="f" for="pl">Trainingserfahrung</label><select id="pl">${Object.entries(LEVELS).map(([k, l]) => `<option value="${k}" ${p.level === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <label class="f" for="pk">Kürzel für Berichte an den Trainer</label><input id="pk" maxlength="6" value="${esc(p.kuerzel || '')}" placeholder="z. B. MB oder LK12">
    <p class="tiny">Statt deines Namens steht im Wochenbericht nur dieses Kürzel. Sprich es mit deinem Trainer ab.</p>
    <button class="btn btn-primary btn-block" id="psv" style="margin-top:16px">Speichern</button>`);
  $('#psv', v).onclick = () => { Object.assign(S.profile, { name: $('#pn', v).value.trim(), sport: $('#ps', v).value, level: $('#pl', v).value, kuerzel: $('#pk', v).value.trim().toUpperCase() }); libState.sp = null; save(); toast('Gespeichert'); history.back(); };
}
function viewSafety() {
  setTitle('Sicherheit & Gesundheit', true);
  V(`<div class="card"><h3>🛑 Schmerz = Stopp</h3><p>Bei Schmerzen sofort aufhören und Lehrkraft, Trainer oder Eltern informieren. Muskelkater ist okay – stechender Schmerz oder Gelenkschmerz nicht.</p></div>
    <div class="card"><h3>🩺 Gesundheit klären</h3><p>Bei Vorerkrankungen, Verletzungen oder Unsicherheit vor dem Training ärztlich abklären lassen.</p></div>
    <div class="card"><h3>🎯 Technik vor Last</h3><p>Erst saubere Bewegung, dann mehr Wiederholungen, dann mehr Gewicht. Keine Maximalversuche mit freien Gewichten ohne Anleitung.</p></div>
    <div class="card"><h3>📈 Gesamtbelastung</h3><p>Schwimmen, Rad, Lauf, Vereins- und Schulsport zählen alle mit. Trage jede Einheit im Tagebuch ein. In Wachstumsphasen lieber etwas weniger.</p></div>
    <div class="card"><h3>😴 Erholung</h3><p>8–10 Stunden Schlaf, mindestens ein freier Tag pro Woche, regelmäßige Deload-Wochen.</p></div>
    <div class="card"><h3>🍝 Essen &amp; Trinken</h3><p>Iss ausreichend und regelmäßig und trink genug – besonders an Trainingstagen. Keine Diäten, keine Nahrungsergänzungsmittel ohne ärztlichen Rat.</p></div>
    <div class="card"><h3>💬 Sprich darüber</h3><p>Wenn du dich dauernd erschöpft fühlst, Druck spürst oder die Freude verlierst: Sprich mit deiner Lehrkraft, deinen Eltern oder der Schulpsychologie.</p></div>
    <div class="card"><h3>RPE-Skala (Anstrengung)</h3>${RPE_LABELS.slice(1).map((l, i) => `<div class="small"><b>${i + 1}</b> – ${esc(l)}</div>`).join('')}</div>`);
}

/* ================= Impressum & Datenschutz =================
   VORLAGEN, keine fertigen Rechtsdokumente: Platzhalter unten durch echte Angaben ersetzen,
   bevor die App live geht. Rechtsgrundlage (Deutschland, Privatperson, unentgeltlich):
   § 5 DDG (Digitale-Dienste-Gesetz, hat seit 14.5.2024 das TMG abgelöst) fürs Impressum,
   Art. 13 DSGVO für die Datenschutzerklärung. Im Zweifel gilt: lieber aufnehmen als weglassen
   (Abmahnrisiko). Das ersetzt keine Rechtsberatung; bei Unsicherheit anwaltlich pruefen lassen -
   insbesondere wenn die App im Schulkontext mit Minderjaehrigen eingesetzt wird (dort ggf.
   zusaetzliche Vorgaben der Schule/des Schultraegers bzw. eines Datenschutzbeauftragten). */
const LEGAL = { name: 'Gerhard Troch', str: 'Eckener Str. 1', plz: '84375 Kirchdorf a. Inn', mail: 'gerhadel@web.de' };
/* Platzhalter (Form "[...]") werden als "noch auszufüllen" markiert; sobald echte Werte
   eingetragen sind, verschwindet die Markierung automatisch - keine zwei Stellen zu pflegen. */
const legalPh = (label) => /^\[.*\]$/.test(label) ? `<span class="badge warn" title="Platzhalter - bitte ersetzen">${label}</span>` : esc(label);
const legalFilled = () => !Object.values(LEGAL).some(v => /^\[.*\]$/.test(v));
function viewImpressum() {
  setTitle('Impressum', true);
  V(`<div class="card warn small">${legalFilled()
    ? '<b>⚠️ Vorlage, kein fertiges Impressum.</b> Inhaltlich nicht anwaltlich geprüft - bei Unsicherheit Rechtsberatung einholen.'
    : '<b>⚠️ Vorlage, kein fertiges Impressum.</b> Die markierten Felder sind Platzhalter und müssen vor der Veröffentlichung durch echte Angaben ersetzt werden (in <code>src/js/app.js</code>, Konstante <code>LEGAL</code>). Das ist keine Rechtsberatung.'}</div>
    <div class="card"><h3 style="margin-top:0">Angaben gemäß § 5 DDG</h3>
      <p>${legalPh(LEGAL.name)}<br>${legalPh(LEGAL.str)}<br>${legalPh(LEGAL.plz)}<br>Deutschland</p>
      <h3>Kontakt</h3>
      <p>E-Mail: ${legalPh(LEGAL.mail)}</p>
      <h3>Verantwortlich für den Inhalt</h3>
      <p>${legalPh(LEGAL.name)} (Anschrift wie oben)</p>
    </div>
    <div class="card"><h3 style="margin-top:0">Haftungsausschluss</h3>
      <p class="small"><b>Haftung für Inhalte:</b> Als Diensteanbieter bin ich gemäß § 7 Abs. 1 DDG für eigene Inhalte auf diesen Seiten nach den allgemeinen Gesetzen verantwortlich. Nach §§ 8 bis 10 DDG bin ich als Diensteanbieter jedoch nicht verpflichtet, übermittelte oder gespeicherte fremde Informationen zu überwachen oder nach Umständen zu forschen, die auf eine rechtswidrige Tätigkeit hinweisen.</p>
      <p class="small"><b>Haftung für Links:</b> Diese App kann Links zu externen Webseiten Dritter enthalten (z. B. GitHub, Garmin Connect), auf deren Inhalte ich keinen Einfluss habe. Für diese fremden Inhalte kann ich daher keine Gewähr übernehmen. Für die Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter verantwortlich.</p>
      <p class="small"><b>Urheberrecht:</b> Die durch mich erstellten Inhalte und Werke auf diesen Seiten unterliegen dem deutschen Urheberrecht. Vervielfältigung, Bearbeitung, Verbreitung und jede Art der Verwertung außerhalb der Grenzen des Urheberrechts bedürfen der schriftlichen Zustimmung.</p>
    </div>
    <div class="card"><h3 style="margin-top:0">Hinweis zu Trainingsinhalten</h3>
      <p class="small">Die in dieser App bereitgestellten Trainingspläne und -hinweise ersetzen keine ärztliche oder sportmedizinische Beratung. Die Nutzung erfolgt auf eigene Verantwortung (siehe auch <a href="#safety">Sicherheit &amp; Gesundheit</a>).</p>
    </div>
    <p class="small" style="margin-top:8px"><a href="#datenschutz">→ Datenschutzerklärung</a></p>`);
}
function viewDatenschutz() {
  setTitle('Datenschutz', true);
  V(`<div class="card warn small">${legalFilled()
    ? '<b>⚠️ Vorlage, keine fertige Datenschutzerklärung.</b> Inhaltlich nicht anwaltlich geprüft - bei Einsatz mit minderjährigen Schülerinnen/Schülern zusätzlich mit der Schule/dem Datenschutzbeauftragten abstimmen.'
    : '<b>⚠️ Vorlage, keine fertige Datenschutzerklärung.</b> Platzhalter wie beim <a href="#impressum">Impressum</a> ersetzen (Konstante <code>LEGAL</code> in <code>src/js/app.js</code>). Keine Rechtsberatung - bei Einsatz mit minderjährigen Schülerinnen/Schülern zusätzlich mit der Schule/dem Datenschutzbeauftragten abstimmen.'}</div>
    <div class="card"><h3 style="margin-top:0">Verantwortlicher</h3>
      <p>${legalPh(LEGAL.name)}<br>${legalPh(LEGAL.str)}<br>${legalPh(LEGAL.plz)}<br>Deutschland<br>E-Mail: ${legalPh(LEGAL.mail)}</p></div>
    <div class="card"><h3 style="margin-top:0">Grundsätzliches: Alle Daten bleiben auf deinem Gerät</h3>
      <p class="small">Profil, Trainingspläne, Tagebuch, Testergebnisse, Beschwerden und Einstellungen werden ausschließlich im Browser-Speicher deines Geräts abgelegt (localStorage, zusätzlich eine IndexedDB-Kopie als Absicherung gegen Datenverlust). Diese Daten werden zu keinem Zeitpunkt an einen Server übertragen - ich als Verantwortlicher habe keinen Zugriff darauf und keine Möglichkeit, sie einzusehen. Es gibt kein Nutzerkonto und keine Cloud-Synchronisierung.</p></div>
    <div class="card"><h3 style="margin-top:0">Besondere Kategorien personenbezogener Daten</h3>
      <p class="small">Wenn du freiwillig Angaben zu Schlaf, Energie, Schmerzen oder Beschwerden einträgst, verarbeitet die App damit gesundheitsbezogene Daten (Art. 9 DSGVO). Auch diese verlassen dein Gerät nicht von selbst - sie werden nur dann sichtbar für Dritte, wenn du sie aktiv über einen Wochenbericht teilst (siehe unten).</p></div>
    <div class="card"><h3 style="margin-top:0">Hosting (GitHub Pages)</h3>
      <p class="small">Diese Seite wird über GitHub Pages (GitHub Inc. bzw. GitHub B.V.) bereitgestellt. Beim Aufruf verarbeitet GitHub technisch notwendige Zugriffsdaten (u. a. IP-Adresse, Zeitpunkt, abgerufene Datei, Browser-Kennung) in Server-Logs. Das liegt außerhalb meines Einflusses; Details siehe die <a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">Datenschutzerklärung von GitHub</a>.</p></div>
    <div class="card"><h3 style="margin-top:0">Planarchiv</h3>
      <p class="small">Zum Laden der vom Trainer bereitgestellten Pläne ruft die App statische Dateien von GitHub Pages ab. Ist die reguläre Übersichtsdatei einmal nicht erreichbar, fragt sie ersatzweise die öffentliche GitHub-API ab - auch dabei wird deine IP-Adresse an GitHub übertragen, aber keine deiner Trainingsdaten.</p></div>
    <div class="card"><h3 style="margin-top:0">Wochenbericht an den Trainer</h3>
      <p class="small">Teilst du einen Wochenbericht, überträgst du die von dir ausgewählten Daten direkt per QR-Code oder Text-Code an das Gerät deines Trainers bzw. deiner Lehrkraft - ohne einen zwischengeschalteten Server. Du entscheidest selbst, was im Bericht enthalten ist. Für die weitere Verarbeitung auf Seiten des Trainers (z. B. im Trainer-Modus dieser App) ist der Trainer bzw. die Schule verantwortlich.</p></div>
    <div class="card"><h3 style="margin-top:0">Keine Cookies, kein Tracking</h3>
      <p class="small">Diese App verwendet keine Cookies, keine Analyse- oder Tracking-Tools und keine Werbung.</p></div>
    <div class="card"><h3 style="margin-top:0">Speicherdauer &amp; deine Rechte</h3>
      <p class="small">Da alle Daten ausschließlich bei dir liegen, übst du deine Rechte auf Auskunft, Berichtigung und Datenübertragbarkeit direkt über die App aus: Ansehen und Bearbeiten jederzeit im Tagebuch, vollständige Kopie über „Sicherung teilen/speichern“ (Mehr → App &amp; Daten). Dein Recht auf Löschung übst du über den Button „Alle Daten löschen“ an derselben Stelle aus - danach sind die Daten auf diesem Gerät unwiederbringlich entfernt. Es gibt kein serverseitiges Backup, das darüber hinaus fortbesteht.</p></div>
    <div class="card"><h3 style="margin-top:0">Beschwerderecht</h3>
      <p class="small">Du hast das Recht, dich bei einer Datenschutz-Aufsichtsbehörde zu beschweren, z. B. bei der für ${legalPh(LEGAL.plz)} zuständigen Landesdatenschutzbehörde.</p></div>`);
}

/* ================= Start ================= */
function hideSplash() { const s = $('#splash'); if (!s || s.classList.contains('out')) return; s.classList.add('out'); setTimeout(() => s.remove(), 450); }
$('#splash').addEventListener('click', hideSplash);
$('#splash').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') hideSplash(); });
const splashInst = $('#splashInstall');
if (splashInst) {
  splashInst.hidden = isStandalone();
  splashInst.addEventListener('click', e => { e.stopPropagation(); hideSplash(); showInstall(); });
}
setTimeout(hideSplash, isStandalone() ? 1800 : 4000);
/* ================= Bildschirm anlassen & abdunkeln ================= */
const HAS_WAKELOCK = 'wakeLock' in navigator;
function kaSettings() { return Object.assign({ awake: 'always', dim: 2 }, S.settings || {}); }
function kaWanted() { const m = kaSettings().awake; return m === 'always' || (m === 'training' && !!(S.wip || run)); }
async function kaAcquire() {
  if (!HAS_WAKELOCK || document.visibilityState !== 'visible' || KA.lock) return;
  try { KA.lock = await navigator.wakeLock.request('screen'); KA.lock.addEventListener('release', () => { KA.lock = null; }); } catch (e) { /* abgelehnt, z. B. Energiesparmodus */ }
}
function kaRelease() { if (KA.lock) { KA.lock.release().catch(() => {}); KA.lock = null; } }
function kaUpdate() { if (kaWanted() || run) kaAcquire(); else kaRelease(); kaResetDim(); }
function kaResetDim() {
  clearTimeout(KA.dimT); if (KA.dimmed) undim();
  const min = kaSettings().dim; if (!min || !kaWanted()) return;
  KA.dimT = setTimeout(() => { if (run) return kaResetDim(); dim(); }, min * 60000);
}
function dim() { const d = $('#dimmer'); if (!d) return; d.hidden = false; requestAnimationFrame(() => d.classList.add('on')); KA.dimmed = true; }
function undim() { const d = $('#dimmer'); if (d) { d.classList.remove('on'); d.hidden = true; } KA.dimmed = false; }
(function setupKeepAwake() {
  const d = document.createElement('div'); d.id = 'dimmer'; d.hidden = true; d.setAttribute('aria-label', 'Bildschirm abgedunkelt – tippen zum Aufwecken');
  d.innerHTML = '<span>Tippen zum Aufwecken</span>'; document.body.appendChild(d);
  d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); kaResetDim(); }, true);
  ['pointerdown', 'keydown', 'scroll', 'touchstart', 'wheel'].forEach(ev => window.addEventListener(ev, () => { if (!KA.dimmed) kaResetDim(); }, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kaUpdate(); });
  window.addEventListener('hashchange', () => setTimeout(kaUpdate, 0));
  window.addEventListener('pointerdown', () => { if (kaWanted() && !KA.lock) kaAcquire(); }, { capture: true });   // manche Browser verlangen eine Berührung
})();

route();
kaUpdate();

/* ================= Paket 3: Wochenbericht (Schüler) & Trainer-Modus ================= */
function addDays(d, k) { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + k); return x.toISOString().slice(0, 10); }
function trimZ(a) { a = a.slice(); while (a.length && (a[a.length - 1] === '' || a[a.length - 1] == null || a[a.length - 1] === 0)) a.pop(); return a; }
function buildReport(days, opt) {
  if (!S.profile.rid) { S.profile.rid = uid(); save(); }
  const to = today(), from = addDays(to, -days + 1);
  const es = S.log.filter(l => l.date >= from && l.date <= to).sort(byTimeDesc).reverse();
  const tcode = t => TYPES[t] ? t : (customType(t) ? '~' + customType(t).name : 'sonst');
  const d = es.map(l => trimZ([l.date, tcode(l.type), l.dur || 0, l.rpe || 0,
    opt.well ? l.sl || 0 : 0, opt.well ? l.ei || 0 : 0, opt.well ? l.eo || 0 : 0, opt.well ? l.ed || 0 : 0,
    opt.well ? (l.mk === true ? 1 : l.mk === false ? 2 : 0) : 0, opt.well ? (l.pain === true ? 6 : l.pain || 0) : 0, l.km || 0, l.spielmin || 0, l.matches || 0]));
  const cp = opt.well ? S.complaints.filter(c => c.start <= to && (!c.healed || c.healed >= from)).map(c => [c.name, c.start, c.healed || '', complaintHistory(c.id).filter(h => h.date >= from).map(h => [h.date, h.v])]) : [];
  const t = opt.tests ? S.tests.filter(x => x.date >= from && x.date <= to).map(x => [x.t, x.date, x.v]) : [];
  const ev = S.events.filter(e => e.date >= from && e.date <= addDays(to, 42)).map(e => trimArr([e.date, e.name, e.prio, e.result ? e.result.place : '', e.result ? e.result.score : '']));
  const n = opt.notes ? es.filter(l => l.note).map(l => [l.date, l.note]) : [];
  return { k: 'report', v: 1, rid: S.profile.rid, who: S.profile.kuerzel || '?', sp: S.profile.sport || '', from, to, wl: weekLoads(5).map(w => w.load), d, cp, t, ev, n };
}
function sanitizeReport(o) {
  const str = (v, max) => String(v == null ? '' : v).slice(0, max), int = (v, lo, hi) => Math.min(hi, Math.max(lo, parseInt(v) || 0));
  const fl = (v, lo, hi) => { const n = parseFloat(v); return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : 0; };
  const dt = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : '';
  const arr = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
  return { rid: str(o.rid, 24).replace(/[^a-z0-9]/gi, '') || 'x', who: str(o.who, 6).toUpperCase() || '?', sp: SPORTS[o.sp] ? o.sp : '',
    from: dt(o.from), to: dt(o.to), wl: arr(o.wl, 5).map(x => int(x, 0, 100000)),
    d: arr(o.d, 120).map(a => ({ date: dt(a[0]), type: str(a[1], 31), dur: int(a[2], 0, 900), rpe: int(a[3], 0, 10), sl: int(a[4], 0, 4), ei: int(a[5], 0, 4), eo: int(a[6], 0, 4), ed: int(a[7], 0, 4),
      mk: int(a[8], 0, 2), pain: int(a[9], 0, 10), km: fl(a[10], 0, 500), spielmin: int(a[11], 0, 300), matches: int(a[12], 0, 20) })).filter(x => x.date),
    cp: arr(o.cp, 20).map(a => ({ name: str(a[0], 40), start: dt(a[1]), healed: dt(a[2]), h: arr(a[3], 60).map(x => ({ date: dt(x[0]), v: int(x[1], 0, 10) })).filter(x => x.date) })),
    t: arr(o.t, 60).map(a => ({ t: str(a[0], 20), date: dt(a[1]), v: fl(a[2], -1000, 100000) })).filter(x => x.date && TESTS.some(y => y.id === x.t)),
    ev: arr(o.ev, 30).map(a => ({ date: dt(a[0]), name: str(a[1], 50), prio: int(a[2], 1, 3), place: str(a[3], 6), score: str(a[4], 30) })).filter(x => x.date),
    n: arr(o.n, 60).map(a => ({ date: dt(a[0]), text: str(a[1], 300) })).filter(x => x.date) };
}
function rTypeName(t) { return t.startsWith('~') ? '• ' + t.slice(1) : (TYPES[t] || 'Training'); }
function rTypeColor(t) { if (TYPE_COLORS[t]) return TYPE_COLORS[t]; let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return CUSTOM_COLORS[h % CUSTOM_COLORS.length]; }
function avg(a) { return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; }
/* Ampel für einen Bericht */
function evalReport(r) {
  const red = [], yel = [];
  const tr = r.d.filter(x => x.type !== 'befinden');
  const pains = r.d.map(x => x.pain).concat(r.cp.flatMap(c => c.h.map(h => h.v)));
  const maxP = pains.length ? Math.max(...pains) : 0;
  if (maxP > 5) red.push('Schmerz bis ' + maxP + '/10'); else if (maxP >= 4) yel.push('Schmerz bis ' + maxP + '/10');
  const act = r.cp.filter(c => !c.healed); if (act.length) yel.push('Beschwerde aktiv: ' + act.map(c => c.name).join(', '));
  const en = r.d.filter(x => x.ei || x.ed).map(x => x.ei || x.ed);
  if (en.length >= 3 && en.slice(-3).every(v => v <= 2)) red.push('3 × in Folge wenig Energie');
  else if (en.length && avg(en) <= 2) yel.push('Energie im Schnitt ' + avg(en).toFixed(1).replace('.', ',') + '/4');
  const sl = r.d.filter(x => x.sl).map(x => x.sl); if (sl.length >= 2 && avg(sl) <= 2) yel.push('Schlaf im Schnitt ' + avg(sl).toFixed(1).replace('.', ',') + '/4');
  const w = r.wl; if (w.length === 5 && w.slice(0, 4).filter(x => x > 0).length >= 2) { const prev = w.slice(0, 4).filter(x => x > 0); const a = avg(prev), cur = w[4];
    if (a > 0 && cur > 1.5 * a && cur > 600) red.push('Belastung diese Woche ' + Math.round(cur / a * 100) + ' % vom Schnitt');
    else if (a > 0 && cur > 1.3 * a && cur > 600) yel.push('Belastung steigt (' + Math.round(cur / a * 100) + ' %)'); }
  if (!tr.length) yel.push('keine Trainingseinheiten eingetragen');
  return { lvl: red.length ? 'rot' : yel.length ? 'gelb' : 'gruen', reasons: red.concat(yel) };
}
const AMPEL = { rot: { c: 'var(--accent)', t: 'Rot' }, gelb: { c: '#d97706', t: 'Gelb' }, gruen: { c: 'var(--ok)', t: 'Grün' } };
function purgeKader() { const lim = addDays(today(), -183); let n = 0; S.kader.forEach(a => { const b = a.reports.length; a.reports = a.reports.filter(r => r.to >= lim); n += b - a.reports.length; }); S.kader = S.kader.filter(a => a.reports.length); if (n) save(); }
/* ---------- Schüler: Bericht erstellen ---------- */
async function viewReport() {
  setTitle('Bericht an Trainer', true);
  const st = viewReport.st || (viewReport.st = { days: 7, well: true, tests: true, notes: false });
  const r = buildReport(st.days, st);
  const tr = r.d.filter(x => x.type !== 'befinden');
  const v = V(`<p class="small muted" style="margin-top:6px">Du entscheidest, ob und wann dein Trainer deinen Bericht bekommt. Übertragen wird nur, was unten aufgeführt ist – ohne deinen Namen, nur mit deinem Kürzel.</p>
    <label class="f" for="rk">Dein Kürzel</label><div class="row"><input id="rk" maxlength="6" value="${esc(S.profile.kuerzel || '')}" placeholder="z. B. MB"><button class="btn btn-sm" id="rkOk">Übernehmen</button></div>
    <label class="f">Zeitraum</label><div class="chips">${[7, 14, 28].map(n => `<button class="chip ${st.days === n ? 'on' : ''}" data-days="${n}">letzte ${n} Tage</button>`).join('')}</div>
    <div class="card small"><b>Was wird übertragen?</b>
      <label class="row" style="margin-top:8px"><input type="checkbox" style="width:auto" checked disabled> <span>Einheiten mit Art, Dauer, Anstrengung (${tr.length}) und Wochenbelastung</span></label>
      <label class="row"><input type="checkbox" id="oWell" style="width:auto" ${st.well ? 'checked' : ''}> <span>Befinden &amp; Beschwerden (Schlaf, Energie, Muskelkater, Schmerzwerte)</span></label>
      <label class="row"><input type="checkbox" id="oTests" style="width:auto" ${st.tests ? 'checked' : ''}> <span>Leistungs-Tests im Zeitraum (${r.t.length || S.tests.filter(x => x.date >= r.from).length})</span></label>
      <label class="row"><input type="checkbox" id="oNotes" style="width:auto" ${st.notes ? 'checked' : ''}> <span>Meine Notizen (${S.log.filter(l => l.note && l.date >= r.from).length})</span></label>
      <p class="tiny" style="margin-top:6px">Immer dabei: geplante Wettkämpfe und Ergebnisse im Zeitraum (${r.ev.length}). Nicht dabei: Name, Pläne, Übungsdetails.</p></div>
    ${S.profile.kuerzel ? `<div class="qr-box" id="qr"></div><p style="text-align:center" class="small" id="pi"></p>
      <div class="btns" id="qnav" hidden><button class="btn" id="prev">◀</button><button class="btn" id="auto">⏸ Pause</button><button class="btn" id="next">▶</button></div>
      <p class="small muted" style="text-align:center">Dein Trainer scannt den Code mit seiner App (Trainer-Modus).</p>
      <button class="btn btn-block" id="rShare">📨 Als Text-Code verschicken (Messenger, E-Mail)</button>` : '<div class="card warn small">Bitte zuerst ein Kürzel eingeben und übernehmen.</div>'}`);
  $('#rkOk', v).onclick = () => { const k = $('#rk', v).value.trim().toUpperCase(); if (!k) return toast('Bitte ein Kürzel eingeben.'); S.profile.kuerzel = k; save(); route(); };
  $$('[data-days]', v).forEach(b => b.onclick = () => { st.days = +b.dataset.days; route(); });
  [['oWell', 'well'], ['oTests', 'tests'], ['oNotes', 'notes']].forEach(([id, k]) => { $('#' + id, v).onchange = e => { st[k] = e.target.checked; route(); }; });
  if (!S.profile.kuerzel) return;
  const token = location.hash; const enc = await encodeObj(r); if (location.hash !== token) return;
  const parts = chunksFor(enc); let cur = 0;
  const show = () => { $('#qr', v).innerHTML = qrSvg(parts[cur]); $('#pi', v).textContent = parts.length > 1 ? `Code ${cur + 1} von ${parts.length}` : `Bericht ${S.profile.kuerzel} · ${fmtDate(r.from)} – ${fmtDate(r.to)}`; };
  show();
  if (parts.length > 1) {
    $('#qnav', v).hidden = false; const auto = () => { stopShareCycle(); shareCycle = setInterval(() => { cur = (cur + 1) % parts.length; show(); }, 2000); }; auto();
    $('#prev', v).onclick = () => { stopShareCycle(); $('#auto', v).textContent = '▶ Auto'; cur = (cur - 1 + parts.length) % parts.length; show(); };
    $('#next', v).onclick = () => { stopShareCycle(); $('#auto', v).textContent = '▶ Auto'; cur = (cur + 1) % parts.length; show(); };
    $('#auto', v).onclick = () => { if (shareCycle) { stopShareCycle(); $('#auto', v).textContent = '▶ Auto'; } else { auto(); $('#auto', v).textContent = '⏸ Pause'; } };
  }
  $('#rShare', v).onclick = async () => {
    const code = `${enc.ver}:1/1:BERICHT:${enc.data}`;
    if (navigator.share) { try { await navigator.share({ title: 'Wochenbericht ' + S.profile.kuerzel, text: code }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    copyText(code, 'Code kopiert – im Messenger einfügen und an den Trainer schicken');
  };
}
/* ---------- Trainer: Bericht empfangen ---------- */
function receiveReport(r) {
  const ev = evalReport(r);
  openModal(`<h3>Wochenbericht empfangen 📥</h3>
    <div class="card"><div class="row"><span class="dot" style="background:${AMPEL[ev.lvl].c};width:14px;height:14px"></span><b class="grow">${esc(r.who)}</b>${sportBadge(r.sp)}</div>
      <p class="small muted">${fmtDate(r.from)} – ${fmtDate(r.to)} · ${r.d.filter(x => x.type !== 'befinden').length} Einheiten</p>
      ${ev.reasons.length ? `<ul class="cue small">${ev.reasons.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="small">Keine Auffälligkeiten.</p>'}</div>
    ${S.profile.trainer ? '' : '<div class="card warn small">Der Trainer-Modus ist auf diesem Gerät noch aus. Beim Speichern wird er eingeschaltet.</div>'}
    <p class="tiny">Die Daten werden nur auf diesem Gerät gespeichert und nach 6 Monaten automatisch gelöscht.</p>
    <div class="btns"><button class="btn" id="rrX">Verwerfen</button><button class="btn btn-primary" id="rrS">Im Kader speichern</button></div>`, sh => {
    $('#rrX', sh).onclick = () => { closeModal(); route(); };
    $('#rrS', sh).onclick = () => {
      S.profile.trainer = true;
      let a = S.kader.find(x => x.rid === r.rid); if (!a) { a = { rid: r.rid, who: r.who, sp: r.sp, reports: [] }; S.kader.push(a); }
      a.who = r.who; a.sp = r.sp; r.recv = today();
      a.reports = a.reports.filter(x => !(x.from === r.from && x.to === r.to)); a.reports.push(r); a.reports.sort((x, y) => y.to.localeCompare(x.to) || y.from.localeCompare(x.from)); a.reports = a.reports.slice(0, 12);
      save(); closeModal(); toast('Bericht von ' + r.who + ' gespeichert'); go('#athlet-' + a.rid);
    };
  });
}
function viewKader() {
  setTitle('Kader', true); purgeKader();
  const rows = S.kader.map(a => ({ a, r: a.reports[0], ev: evalReport(a.reports[0]) })).sort((x, y) => ['rot', 'gelb', 'gruen'].indexOf(x.ev.lvl) - ['rot', 'gelb', 'gruen'].indexOf(y.ev.lvl) || x.a.who.localeCompare(y.a.who));
  const cnt = k => rows.filter(x => x.ev.lvl === k).length;
  const v = V(`<div class="stats" style="margin-top:6px">${['rot', 'gelb', 'gruen'].map(k => `<div class="stat"><b style="color:${AMPEL[k].c}">${cnt(k)}</b><span>${AMPEL[k].t}</span></div>`).join('')}</div>
    <a class="btn btn-dark btn-block" href="#scan">▣ Wochenbericht scannen</a>
    <h2>Athleten</h2>
    ${rows.map(({ a, r, ev }) => { const old = daysUntil(r.to) < -10;
      return `<a class="item" href="#athlet-${a.rid}"><span class="dot" style="background:${AMPEL[ev.lvl].c};width:14px;height:14px"></span><div class="grow"><div class="t">${esc(a.who)} ${SPORTS[a.sp] ? SPORTS[a.sp].icon : ''}${old ? ' <span class="badge">veraltet</span>' : ''}</div>
        <div class="s">${fmtDate(r.from)} – ${fmtDate(r.to)} · ${r.d.filter(x => x.type !== 'befinden').length} Einheiten</div>${ev.reasons.length ? `<div class="s">${esc(ev.reasons.slice(0, 2).join(' · '))}</div>` : ''}</div>${CHEV}</a>`; }).join('') || '<div class="empty"><div class="big">👥</div><p>Noch keine Berichte. Schüler öffnen in ihrer App Tagebuch → „Bericht an Trainer“, du scannst den Code.</p></div>'}
    <div class="card small" style="margin-top:14px"><b>Ampel:</b> Rot bei Schmerz über 5, dreimal in Folge wenig Energie oder Belastungssprung über 150 %. Gelb bei Schmerz 4–5, aktiver Beschwerde, wenig Schlaf oder Energie, Belastung über 130 % oder ohne Einheiten. Die Ampel ist ein Gesprächsanlass, keine Diagnose.</div>
    <p class="tiny">Kaderdaten liegen nur auf diesem Gerät und werden nach 6 Monaten automatisch gelöscht.</p>
    ${S.kader.length ? '<button class="btn btn-block" id="kCsv">📊 Kader als Tabelle</button><button class="btn btn-danger btn-block" id="kDel" style="margin-top:8px">Alle Kaderdaten löschen</button>' : ''}`);
  if ($('#kCsv', v)) $('#kCsv', v).onclick = exportKader;
  if ($('#kDel', v)) $('#kDel', v).onclick = async () => { if (!await confirmBox('Alle Berichte aller Athleten löschen?', 'Löschen', true)) return; S.kader = []; save(); route(); };
}
function viewAthlete(rid) {
  const a = S.kader.find(x => x.rid === rid); if (!a) return go('#kader');
  setTitle('Athlet ' + a.who, true);
  const r = a.reports[0], ev = evalReport(r); const tr = r.d.filter(x => x.type !== 'befinden');
  const g = {}; tr.forEach(x => { g[x.type] = g[x.type] || { n: 0, min: 0 }; g[x.type].n++; g[x.type].min += x.dur; });
  const rowsT = Object.entries(g).sort((x, y) => y[1].n - x[1].n);
  const max = Math.max(1, ...r.wl); const wkLbl = i => { const k = weekKey(r.to); return new Date(addDays(k, -7 * (4 - i)) + 'T12:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }); };
  const sl = r.d.filter(x => x.sl).map(x => x.sl), en = r.d.filter(x => x.ei || x.ed).map(x => x.ei || x.ed);
  const extras = tr.reduce((o, x) => { o.km += x.km; o.sm += x.spielmin; o.m += x.matches; return o; }, { km: 0, sm: 0, m: 0 });
  const v = V(`<div class="card"><div class="row"><span class="dot" style="background:${AMPEL[ev.lvl].c};width:16px;height:16px"></span><h3 class="grow">${esc(a.who)} · Ampel ${AMPEL[ev.lvl].t}</h3>${sportBadge(a.sp)}</div>
      <p class="small muted">Bericht ${fmtDate(r.from)} – ${fmtDate(r.to)}, empfangen ${fmtDate(r.recv || r.to)}</p>
      ${ev.reasons.length ? `<ul class="cue small">${ev.reasons.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="small">Keine Auffälligkeiten.</p>'}</div>
    <div class="stats"><div class="stat"><b>${tr.length}</b><span>Einheiten</span></div><div class="stat"><b>${tr.reduce((s, x) => s + x.dur, 0)}</b><span>Minuten</span></div><div class="stat"><b>${tr.reduce((s, x) => s + x.dur * x.rpe, 0)}</b><span>Belastung</span></div></div>
    <div class="card"><div class="row"><h3 class="grow">Belastung pro Woche</h3><span class="tiny">RPE × Minuten</span></div>
      <div class="bars">${r.wl.map((x, i) => `<div class="bar ${i === 4 ? 'cur' : ''}"><span>${x || ''}</span><i style="height:${x / max * 80}%"></i><span>${wkLbl(i)}</span></div>`).join('')}</div></div>
    ${rowsT.length ? `<div class="card"><h3>Verteilung der Einheiten</h3><div class="stack">${rowsT.map(([k, x]) => `<i style="background:${rTypeColor(k)};width:${x.n / tr.length * 100}%"></i>`).join('')}</div>
      ${rowsT.map(([k, x]) => `<div class="row small dist-r"><span class="dot" style="background:${rTypeColor(k)}"></span><span class="grow">${esc(rTypeName(k).replace(/^\S+\s/, ''))}</span><b>${x.n} ×</b><span class="muted">${x.min} min</span></div>`).join('')}
      ${extras.km || extras.sm || extras.m ? `<p class="tiny">${[extras.km ? (Math.round(extras.km * 10) / 10 + ' km').replace('.', ',') : '', extras.sm ? extras.sm + ' Spielminuten' : '', extras.m ? extras.m + ' Matches' : ''].filter(Boolean).join(' · ')}</p>` : ''}</div>` : ''}
    ${sl.length || en.length || r.d.some(x => x.mk) ? `<div class="card small"><h3>Befinden</h3>${sl.length ? `<p>Schlaf Ø <b>${avg(sl).toFixed(1).replace('.', ',')}</b>/4 (${sl.length} Angaben)</p>` : ''}${en.length ? `<p>Energie Ø <b>${avg(en).toFixed(1).replace('.', ',')}</b>/4 · Verlauf: ${en.join(' → ')}</p>` : ''}${r.d.some(x => x.mk === 1) ? `<p>Muskelkater an ${r.d.filter(x => x.mk === 1).length} Tagen</p>` : ''}</div>` : ''}
    ${r.cp.length ? `<div class="card"><h3>Beschwerden</h3>${r.cp.map(c => `<p class="small"><b>${esc(c.name)}</b> · seit ${fmtDate(c.start)}${c.healed ? ' · verheilt ' + fmtDate(c.healed) : ' · <span style="color:var(--warn)">aktiv</span>'}</p>${sparkline(c.h.map(h => h.v))}${c.h.length ? `<p class="tiny">${c.h.map(h => `${fmtDate(h.date)}: ${h.v}`).join(' · ')}</p>` : ''}`).join('')}</div>` : ''}
    ${r.t.length ? `<div class="card small"><h3>Leistungs-Tests</h3>${r.t.map(x => { const T = TESTS.find(y => y.id === x.t); return `<p>${esc(T.n)}: <b>${esc(tFmt(T, x.v))}</b> (${fmtDate(x.date)})</p>`; }).join('')}</div>` : ''}
    ${r.ev.length ? `<div class="card small"><h3>Wettkämpfe</h3>${r.ev.map(e => `<p>🏆 ${fmtDate(e.date)} · <b>${esc(e.name)}</b> · ${PRIO[e.prio]}${e.place ? ' · Platz ' + esc(e.place) : ''}${e.score ? ' · ' + esc(e.score) : ''}</p>`).join('')}</div>` : ''}
    ${r.n.length ? `<div class="card small"><h3>Notizen</h3>${r.n.map(x => `<p><b>${fmtDate(x.date)}:</b> ${esc(x.text)}</p>`).join('')}</div>` : ''}
    <div class="card small"><h3>Einträge im Zeitraum</h3>${r.d.map(x => `<div class="row dist-r"><span class="dot" style="background:${rTypeColor(x.type)}"></span><span class="grow">${fmtDate(x.date)} · ${esc(rTypeName(x.type).replace(/^\S+\s/, ''))}</span><span class="muted">${x.type === 'befinden' ? '' : x.dur + ' min · RPE ' + x.rpe}${x.pain ? ' · Schmerz ' + x.pain : ''}</span></div>`).join('') || '<p class="muted">Keine Einträge.</p>'}</div>
    ${a.reports.length > 1 ? `<div class="card small"><h3>Frühere Berichte</h3>${a.reports.slice(1).map(x => { const e = evalReport(x); return `<p><span class="dot" style="display:inline-block;background:${AMPEL[e.lvl].c}"></span> ${fmtDate(x.from)} – ${fmtDate(x.to)} · ${x.d.filter(y => y.type !== 'befinden').length} Einheiten · Belastung ${x.d.reduce((s, y) => s + y.dur * y.rpe, 0)}</p>`; }).join('')}</div>` : ''}
    <div class="btns"><a class="btn btn-dark" href="#plans">📋 Plan anpassen &amp; teilen</a><button class="btn btn-danger" id="aDel">Athlet löschen</button></div>`);
  $('#aDel', v).onclick = async () => { if (!await confirmBox(`Alle Berichte von ${a.who} löschen?`, 'Löschen', true)) return; S.kader = S.kader.filter(x => x.rid !== rid); save(); go('#kader'); };
}

/* ================= Paket 4: Ziele, Timer, Export ================= */
/* ---------- Ziele ---------- */
const HORIZONS = [[1, 'in 1 Monat'], [3, 'in 3 Monaten'], [6, 'in 6 Monaten'], [12, 'in 12 Monaten']];
function addMonths(d, m) { const x = new Date(d + 'T12:00:00'); x.setMonth(x.getMonth() + m); return x.toISOString().slice(0, 10); }
function testBest(tid) { const T = TESTS.find(x => x.id === tid); const r = testResults(tid); if (!r.length || !T) return null; return T.better === 'lo' ? Math.min(...r.map(x => x.v)) : Math.max(...r.map(x => x.v)); }
function goalProgress(g) {
  if (!g.test) return null; const T = TESTS.find(x => x.id === g.test); if (!T) return null;
  const best = testBest(g.test); const first = testResults(g.test).filter(x => x.date <= g.created).map(x => x.v);
  const start = g.startVal != null ? g.startVal : first.length ? first[first.length - 1] : null;
  if (best == null) return { T, best: null, pct: 0, reached: false };
  const reached = T.better === 'lo' ? best <= g.target : best >= g.target;
  let pct = reached ? 100 : start != null && start !== g.target ? Math.max(0, Math.min(100, (best - start) / (g.target - start) * 100)) : 0;
  return { T, best, pct: Math.round(pct), reached };
}
function activeGoals() { return S.goals.filter(g => !g.done).sort((a, b) => a.due.localeCompare(b.due)); }
function goalCard(g, compact) {
  const d = daysUntil(g.due), pr = goalProgress(g);
  return `<div class="card ${compact ? 'small' : ''}" ${compact ? 'data-go="#ziele" style="cursor:pointer"' : ''}><div class="row"><span class="grow"><b>🎯 ${esc(g.text)}</b></span>${g.done ? `<span class="badge ok">erreicht ${fmtDate(g.done)}</span>` : `<span class="badge ${d < 0 ? 'accent' : d <= 7 ? 'accent' : ''}">${d < 0 ? 'überfällig' : d === 0 ? 'heute' : 'noch ' + d + ' Tage'}</span>`}</div>
    <p class="tiny">bis ${fmtDate(g.due)}${pr ? ` · ${esc(pr.T.n)}: Ziel ${esc(tFmt(pr.T, g.target))}, bisher ${pr.best == null ? '–' : esc(tFmt(pr.T, pr.best))}` : ''}</p>
    ${pr ? `<div class="progress" style="margin-top:4px"><i style="width:${pr.pct}%"></i></div>` : ''}
    ${!compact && !g.done ? `<div class="btns">${pr && pr.reached ? '<span class="small" style="color:var(--ok);align-self:center">✓ Testwert erreicht!</span>' : ''}<button class="btn btn-sm btn-dark" data-gdone="${g.id}">✓ Erreicht</button><button class="btn btn-sm btn-danger" data-gdel="${g.id}">Löschen</button></div>` : ''}
    ${!compact && g.done ? `<div class="btns"><button class="btn btn-sm btn-danger" data-gdel="${g.id}">Löschen</button></div>` : ''}</div>`;
}
function editGoal() {
  openModal(`<h3>Neues Ziel</h3>
    <label class="f" for="gT">Was willst du erreichen?</label><input id="gT" maxlength="80" placeholder="z. B. 400 m Kraul unter 7 Minuten">
    <label class="f">Bis wann?</label><div class="chips" id="gH">${HORIZONS.map(([m, l], i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-m="${m}">${l}</button>`).join('')}</div>
    <label class="f" for="gTest">Mit einem Test aus dem Leistungs-Check verknüpfen? <span class="tiny">(optional, dann misst die App den Fortschritt)</span></label>
    <select id="gTest"><option value="">nein</option>${TESTS.filter(t => t.better !== 'none').map(t => `<option value="${t.id}">${esc(t.n)} (${t.time ? 'Min:Sek' : esc(t.u)})</option>`).join('')}</select>
    <div id="gTgt" hidden><label class="f" for="gV">Zielwert <span id="gU" class="tiny"></span></label><input id="gV" inputmode="decimal"><p class="tiny" id="gBest"></p></div>
    <div class="btns"><button class="btn" id="gX">Abbrechen</button><button class="btn btn-primary" id="gS">Speichern</button></div>`, sh => {
    let m = 1; $$('#gH .chip', sh).forEach(b => b.onclick = () => { m = +b.dataset.m; $$('#gH .chip', sh).forEach(x => x.classList.toggle('on', x === b)); });
    $('#gTest', sh).onchange = e => { const T = TESTS.find(x => x.id === e.target.value); $('#gTgt', sh).hidden = !T; if (T) { $('#gU', sh).textContent = '(' + (T.time ? 'Min:Sek' : T.u) + (T.better === 'lo' ? ', weniger ist besser)' : ')'); const b = testBest(T.id); $('#gBest', sh).textContent = b == null ? 'Noch kein Testergebnis – trage es im Leistungs-Check ein.' : 'Bisher bester Wert: ' + tFmt(T, b); } };
    $('#gX', sh).onclick = closeModal;
    $('#gS', sh).onclick = () => {
      const t = $('#gT', sh).value.trim(); if (!t) return toast('Bitte das Ziel beschreiben.');
      const g = { id: 'g' + uid(), text: t, created: today(), due: addMonths(today(), m), done: null };
      const tid = $('#gTest', sh).value; if (tid) { const v = tParse(TESTS.find(x => x.id === tid), $('#gV', sh).value); if (v == null) return toast('Bitte einen Zielwert eingeben.'); g.test = tid; g.target = v; const b = testBest(tid); if (b != null) g.startVal = b; }
      S.goals.push(g); save(); closeModal(); toast('Ziel gespeichert 🎯'); route();
    };
  });
}
function viewGoals() {
  setTitle('Ziele', true);
  const act = activeGoals(), done = S.goals.filter(g => g.done).sort((a, b) => b.done.localeCompare(a.done));
  const v = V(`<div class="card hero" style="margin-top:6px"><div class="muted small">Mein großes Ziel</div>
      <textarea id="dream" maxlength="160" style="margin-top:6px;background:transparent;color:inherit;border-color:rgba(127,127,127,.4)" placeholder="z. B. Erster Sprint-Triathlon im Sommer">${esc(S.dream || '')}</textarea></div>
    <p class="small muted">Kleine Ziele auf dem Weg dahin machen Fortschritt sichtbar. Am besten 1–3 Ziele gleichzeitig.</p>
    <button class="btn btn-dark btn-block" id="gNew">＋ Neues Ziel</button>
    <h2>Aktiv</h2>${act.map(g => goalCard(g)).join('') || '<p class="muted small">Noch keine Ziele.</p>'}
    ${done.length ? `<h2>Erreicht 🏅</h2>${done.map(g => goalCard(g)).join('')}` : ''}`);
  $('#dream', v).onchange = e => { S.dream = e.target.value.trim(); save(); toast('Gespeichert'); };
  $('#gNew', v).onclick = editGoal;
  $$('[data-gdone]', v).forEach(b => b.onclick = () => { S.goals.find(g => g.id === b.dataset.gdone).done = today(); save(); toast('Stark – Ziel erreicht! 🏅'); route(); });
  $$('[data-gdel]', v).forEach(b => b.onclick = async () => { if (!await confirmBox('Ziel löschen?', 'Löschen', true)) return; S.goals = S.goals.filter(g => g.id !== b.dataset.gdel); save(); route(); });
}
/* ---------- Durchlaufender Timer ---------- */
function stopTimerRun() { clearInterval(runInt); runInt = null; try { speechSynthesis.cancel(); } catch (e) { /* */ } setTimeout(() => { if (typeof kaUpdate === 'function') kaUpdate(); }, 0); }
function say(t) { if (!run || !run.voice) return; try { const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* kein Sprachausgabe */ } }
function shortBeep(f = 660) { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = f; o.connect(g); g.connect(audioCtx.destination); const t = audioCtx.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15); o.start(t); o.stop(t + 0.17); } catch (e) { /* */ } }
function timerSetup(planId, dayIdx) {
  const p = S.plans.find(x => x.id === planId), d = p.days[dayIdx];
  openModal(`<h3>⏱ Timer: ${esc(d.n)}</h3><p class="small muted">Der Timer führt dich mit Ansage und Signaltönen durch die Einheit. Der Bildschirm bleibt an.</p>
    <div class="chips" id="tmM"><button class="chip on" data-m="plan">Nach Plan</button><button class="chip" data-m="zirkel">Zirkel (Intervalle)</button></div>
    <p class="tiny" id="tmInfo">Übungen auf Zeit laufen automatisch. Bei Wiederholungs-Übungen tippst du nach dem Satz auf „Satz fertig“, dann startet die Pause.</p>
    <div id="tmZ" hidden><div class="grid2"><div><label class="f" for="tmW">Belastung (s)</label><input id="tmW" type="number" min="5" max="300" value="40" inputmode="numeric"></div>
      <div><label class="f" for="tmP">Pause / Wechsel (s)</label><input id="tmP" type="number" min="0" max="300" value="20" inputmode="numeric"></div></div>
      <div class="grid2"><div><label class="f" for="tmR">Runden</label><input id="tmR" type="number" min="1" max="10" value="2" inputmode="numeric"></div>
      <div><label class="f" for="tmRP">Pause zwischen Runden (s)</label><input id="tmRP" type="number" min="0" max="600" value="60" inputmode="numeric"></div></div>
      <p class="tiny">Alle ${d.i.length} Übungen als Stationen nacheinander, dann die nächste Runde.</p></div>
    <label class="row" style="margin-top:10px"><input type="checkbox" id="tmV" style="width:auto" checked> <span>Übungen ansagen (Sprachausgabe)</span></label>
    <div class="btns"><button class="btn" id="tmX">Abbrechen</button><button class="btn btn-primary" id="tmGo">▶ Starten</button></div>`, sh => {
    let mode = 'plan';
    $$('#tmM .chip', sh).forEach(b => b.onclick = () => { mode = b.dataset.m; $$('#tmM .chip', sh).forEach(x => x.classList.toggle('on', x === b)); $('#tmZ', sh).hidden = mode !== 'zirkel'; $('#tmInfo', sh).hidden = mode !== 'plan'; });
    $('#tmX', sh).onclick = closeModal;
    $('#tmGo', sh).onclick = async () => {
      const cfg = { mode, work: Math.max(5, parseInt($('#tmW', sh).value) || 40), rest: Math.max(0, parseInt($('#tmP', sh).value) || 0), rounds: Math.min(10, Math.max(1, parseInt($('#tmR', sh).value) || 1)), roundRest: Math.max(0, parseInt($('#tmRP', sh).value) || 0), voice: $('#tmV', sh).checked };
      try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) { /* */ }
      closeModal(); await startTimerRun(planId, dayIdx, cfg);
    };
  });
}
async function startTimerRun(planId, dayIdx, cfg) {
  if (S.wip && (S.wip.planId !== planId || S.wip.dayIdx !== dayIdx)) { if (!await confirmBox('Es läuft noch ein anderes Training. Verwerfen?', 'Verwerfen', true)) return; S.wip = null; }
  if (!S.wip) {
    const p = S.plans.find(x => x.id === planId), d = p.days[dayIdx];
    S.wip = { planId, dayIdx, title: d.n, start: Date.now(), items: d.i.map(it => ({ ex: it.ex, target: it, sets: Array.from({ length: cfg.mode === 'zirkel' ? cfg.rounds : Math.max(1, parseInt(it.sets) || 1) }, () => ({ r: '', kg: '', pn: '', done: false })) })) };
  } else if (cfg.mode === 'zirkel') S.wip.items.forEach(it => { while (it.sets.length < cfg.rounds) it.sets.push({ r: '', kg: '', pn: '', done: false }); });
  save();
  const steps = [{ type: 'prep', sec: 10, idx: 0, set: 0 }];
  const items = S.wip.items;
  if (cfg.mode === 'plan') {
    items.forEach((it, i) => it.sets.forEach((st, k) => {
      if (st.done) return;
      const last = steps[steps.length - 1]; if (steps.length > 1 && last.idx !== i && last.type !== 'rest') steps.push({ type: 'prep', sec: 10, idx: i, set: k });
      const tm = isTimed(it.target.reps);
      steps.push({ type: tm ? 'work' : 'manual', sec: tm ? timedSeconds(it.target.reps) : 0, idx: i, set: k });
      const rest = parseInt(it.target.rest) || 0; if (rest) steps.push({ type: 'rest', sec: rest, idx: i, set: k });
    }));
  } else {
    for (let r = 0; r < cfg.rounds; r++) items.forEach((it, i) => { steps.push({ type: 'work', sec: cfg.work, idx: i, set: r }); if (cfg.rest) steps.push({ type: 'rest', sec: cfg.rest, idx: i, set: r }); if (i === items.length - 1 && r < cfg.rounds - 1 && cfg.roundRest) steps.push({ type: 'rest', sec: cfg.roundRest, idx: 0, set: r + 1, round: true }); });
  }
  while (steps.length && steps[steps.length - 1].type === 'rest') steps.pop();
  run = { cfg, steps, i: 0, end: 0, paused: false, left: 0, voice: cfg.voice };
  kaAcquire();
  go('#timer'); beginStep();
}
function curStep() { return run && run.steps[run.i]; }
function beginStep() {
  const st = curStep(); if (!st) return finishRun();
  run.end = st.sec ? Date.now() + st.sec * 1000 : 0; run.last = null;
  const e = ex(S.wip.items[st.idx].ex);
  if (st.type === 'work' || st.type === 'manual') { shortBeep(990); say(e.n); }
  if (st.type === 'prep') say('Gleich: ' + e.n);
  if (st.type === 'rest' && st.round) say('Rundenpause');
  drawTimer();
}
function nextStep() {
  const st = curStep(); if (!st) return;
  if (st.type === 'work' || st.type === 'manual') { const s0 = S.wip.items[st.idx].sets[st.set]; if (s0) { s0.done = true; if (!s0.r && !isDistance(S.wip.items[st.idx].target.reps)) s0.r = String(st.type === 'work' ? st.sec : (String(S.wip.items[st.idx].target.reps).match(/\d+/) || [''])[0]); } save(); }
  run.i++; beginStep();
}
function tickRun() {
  if (!run || run.paused) return; const st = curStep(); if (!st || !st.sec) return;
  const left = Math.ceil((run.end - Date.now()) / 1000);
  if (left !== run.last) { run.last = left; if (left <= 3 && left > 0) shortBeep(660); const el = $('#tmTime'); if (el) el.textContent = fmtSec(Math.max(0, left)); }
  if (left <= 0) { if (st.type === 'work') beep(2); nextStep(); }
}
function viewTimer() {
  if (!run || !S.wip) { stopTimerRun(); return go(S.wip ? '#workout' : '#plans'); }
  setTitle('Timer · ' + S.wip.title, true); document.body.classList.add('workout');
  V('<div id="tmBox"></div>'); drawTimer();
  clearInterval(runInt); runInt = setInterval(tickRun, 200);
}
function drawTimer() {
  const box = $('#tmBox'); if (!box || !run) return; const st = curStep(); if (!st) return;
  const it = S.wip.items[st.idx], e = ex(it.ex), t = it.target;
  const nextW = run.steps.slice(run.i + 1).find(x => x.type === 'work' || x.type === 'manual');
  const ph = { prep: ['Gleich geht’s los', 'var(--ink3)'], work: ['Belastung', 'var(--accent)'], manual: ['Dein Satz', 'var(--accent)'], rest: [st.round ? 'Rundenpause' : 'Pause', 'var(--ok)'] }[st.type];
  const nWork = run.steps.filter(x => x.type === 'work' || x.type === 'manual').length, doneW = run.steps.slice(0, run.i).filter(x => x.type === 'work' || x.type === 'manual').length;
  const m = exMeasure(e, t);
  box.innerHTML = `<div class="progress" style="margin-top:6px"><i style="width:${doneW / nWork * 100}%"></i></div><p class="tiny" style="text-align:center">${doneW} von ${nWork} ${run.cfg.mode === 'zirkel' ? 'Stationen' : 'Sätzen'}</p>
    <div class="tm-card" style="border-color:${ph[1]}"><div class="tm-phase" style="color:${ph[1]}">${ph[0]}</div>
      <h2 class="tm-ex">${esc(e.n)}</h2>
      <p class="small muted">${run.cfg.mode === 'zirkel' ? `Runde ${st.set + 1} von ${run.cfg.rounds}` : `Satz ${st.set + 1} von ${it.sets.length} · Ziel ${esc(t.reps)}${t.load ? ' · ' + esc(t.load) : ''}`}</p>
      ${st.type === 'manual' ? `<div class="tm-time" style="font-size:2.6rem">${esc(t.reps)}</div><p class="small">${esc(m.a.h)}</p>` : `<div class="tm-time" id="tmTime">${fmtSec(Math.max(0, Math.ceil((run.end - Date.now()) / 1000)) || st.sec)}</div>`}
      ${t.note && st.type !== 'rest' ? `<p class="small">${esc(t.note)}</p>` : ''}</div>
    ${nextW ? `<p class="small muted" style="text-align:center">Danach: <b>${esc(ex(S.wip.items[nextW.idx].ex).n)}</b></p>` : '<p class="small muted" style="text-align:center">Danach: geschafft!</p>'}
    ${st.type === 'manual' ? '<button class="btn btn-primary btn-lg btn-block" id="tmDone">✓ Satz fertig</button>' : ''}
    <div class="btns"><button class="btn" id="tmPause">${run.paused ? '▶ Weiter' : '⏸ Pause'}</button><button class="btn" id="tmSkip">⏭ Überspringen</button><button class="btn btn-danger" id="tmStop">Beenden</button></div>
    <div class="row" style="justify-content:center"><label class="row small"><input type="checkbox" id="tmVoice" style="width:auto" ${run.voice ? 'checked' : ''}> Ansage</label></div>`;
  if ($('#tmDone')) $('#tmDone').onclick = nextStep;
  $('#tmPause').onclick = () => { if (run.paused) { run.end = Date.now() + run.left; run.paused = false; } else { run.left = run.end - Date.now(); run.paused = true; } drawTimer(); };
  $('#tmSkip').onclick = () => { run.i++; beginStep(); };
  $('#tmStop').onclick = async () => { if (!await confirmBox('Timer beenden? Bisher erledigte Sätze bleiben gespeichert.', 'Beenden')) return; stopTimerRun(); run = null; go('#workout'); };
  $('#tmVoice').onchange = e2 => { run.voice = e2.target.checked; };
}
function finishRun() {
  stopTimerRun(); beep(3); say('Geschafft!'); run = null;
  V(`<div class="empty" style="padding-top:40px"><div class="big">🎉</div><h2>Geschafft!</h2><p>Stark durchgezogen. Trag jetzt noch ein, wie anstrengend es war.</p>
    <button class="btn btn-primary btn-lg" id="tmFin">Training speichern</button><p><a href="#workout" class="small">Sätze vorher ansehen</a></p></div>`);
  $('#tmFin').onclick = () => { go('#workout'); setTimeout(finishWorkout, 50); };
}
/* ---------- Export als Tabelle (CSV, für Excel) ---------- */
async function shareOrDownload(name, text, mime) {
  try { const file = new File([text], name, { type: mime });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const blob = new Blob([text], { type: mime }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Tabelle gespeichert: ' + name);
}
function csv(rows) {
  const cell = v => { if (v == null) return ''; if (typeof v === 'number') return String(v).replace('.', ','); const s2 = String(v); return /[;"\n\r]/.test(s2) ? '"' + s2.replace(/"/g, '""') + '"' : s2; };
  return '﻿' + rows.map(r => r.map(cell).join(';')).join('\r\n');
}
function exportLog() {
  const head = ['Datum', 'Art', 'Einheit / Plan', 'Dauer (min)', 'Anstrengung (1-10)', 'Belastung (RPE x min)', 'Schlaf (1-4)', 'Energie im Training (1-4)', 'Energie danach (1-4)', 'Energie Tag (1-4)', 'Muskelkater', 'Schmerz max (0-10)', 'Beschwerden', 'km', 'Spielminuten', 'Matches', 'Notiz'];
  const rows = S.log.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.ts || 0) - (b.ts || 0)).map(l => [l.date, typeName(l.type).replace(/^\S+\s/, ''), l.type === 'app' ? l.title + (l.plan ? ' (' + l.plan + ')' : '') : '', l.type === 'befinden' ? '' : l.dur, l.type === 'befinden' ? '' : l.rpe, l.type === 'befinden' ? '' : l.dur * l.rpe,
    l.sl || '', l.ei || '', l.eo || '', l.ed || '', l.mk === true ? 'ja' : l.mk === false ? 'nein' : '', l.pain === true ? 'ja' : l.pain || '',
    Object.entries(l.cp || {}).map(([id, v]) => (complaintById(id) || { name: '?' }).name + ' ' + v).join(', '), l.km || '', l.spielmin || '', l.matches || '', l.note || '']);
  shareOrDownload(`trainingstagebuch-${today()}.csv`, csv([head, ...rows]), 'text/csv');
}
function exportTests() {
  const rows = S.tests.slice().sort((a, b) => a.date.localeCompare(b.date)).map(t => { const T = TESTS.find(x => x.id === t.t) || { n: t.t, u: '' }; return [t.date, T.n, T.time ? tFmt(T, t.v).replace(' min', '') : t.v, T.time ? 'min:s' : T.u]; });
  shareOrDownload(`athletik-tests-${today()}.csv`, csv([['Datum', 'Test', 'Ergebnis', 'Einheit'], ...rows]), 'text/csv');
}
function exportKader() {
  const head = ['Kürzel', 'Sportart', 'Zeitraum von', 'bis', 'Ampel', 'Gründe', 'Einheiten', 'Minuten', 'Belastung', 'Schlaf Ø', 'Energie Ø', 'Schmerz max', 'Beschwerden aktiv'];
  const rows = S.kader.map(a => { const r = a.reports[0], e = evalReport(r), tr = r.d.filter(x => x.type !== 'befinden'); const sl = r.d.filter(x => x.sl).map(x => x.sl), en = r.d.filter(x => x.ei || x.ed).map(x => x.ei || x.ed);
    const pains = r.d.map(x => x.pain).concat(r.cp.flatMap(c => c.h.map(h => h.v)));
    return [a.who, SPORTS[a.sp] ? SPORTS[a.sp].name : '', r.from, r.to, AMPEL[e.lvl].t, e.reasons.join(', '), tr.length, tr.reduce((x, y) => x + y.dur, 0), tr.reduce((x, y) => x + y.dur * y.rpe, 0), sl.length ? Math.round(avg(sl) * 10) / 10 : '', en.length ? Math.round(avg(en) * 10) / 10 : '', pains.length ? Math.max(...pains) : '', r.cp.filter(c => !c.healed).map(c => c.name).join(', ')]; });
  shareOrDownload(`kader-${today()}.csv`, csv([head, ...rows]), 'text/csv');
}

/* ================= Plan-Dateien (JSON) & Vorlagen von der Webseite ================= */
/* Lesbares Austauschformat, z. B. aus einem Claude-Projekt:
   { "format": "avg-plan", "version": 1, "plans": [ { "name", "sport": "s|f|h|t|", "weeks", "deload", "notes",
     "days": [ { "name", "exercises": [ { "id" | "name", "sets", "reps", "rest", "load", "note", "category", "equipment", "description", "cues": [] } ] } ] } ] } */
function planToFile(plans) {
  return { format: 'avg-plan', version: 1, app: 'TriTeam ' + APP_VERSION, created: today(),
    plans: plans.map(p => ({ name: p.name, sport: p.sport || '', weeks: p.weeks || 0, deload: p.dl || 0, notes: p.notes || '',
      days: p.days.map(d => ({ name: d.n, exercises: d.i.map(i => { const e = ex(i.ex); const o = {};
        if (EXMAP[i.ex]) o.id = i.ex; else { o.name = e.n; o.category = e.cat; if (e.eq) o.equipment = e.eq; if (e.d) o.description = e.d; if (e.c && e.c.length) o.cues = e.c; }
        o.sets = i.sets; o.reps = i.reps; o.rest = i.rest; if (i.load) o.load = i.load; if (i.note) o.note = i.note; return o; }) })) })) };
}
function fileToPlans(obj) {
  if (typeof obj === 'string') { const t = obj.trim(); obj = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); }
  const list = Array.isArray(obj) ? obj : Array.isArray(obj.plans) ? obj.plans : obj.days ? [obj] : null;
  if (!list) throw new Error('Kein Plan im Plan-Format (avg-plan) gefunden');
  const byName = {}; EXERCISES.forEach(e => { byName[e.n.toLowerCase()] = e.id; });
  const x = [], xKey = {};
  const exRef = e => {
    if (e.id && EXMAP[e.id]) return e.id;
    const n = String(e.name || e.id || 'Übung').trim();
    if (byName[n.toLowerCase()] && !e.description) return byName[n.toLowerCase()];
    const k = n.toLowerCase() + '|' + (e.description || ''); if (xKey[k]) return xKey[k];
    const oid = 'f' + x.length; xKey[k] = oid;
    x.push([oid, n, CATS[e.category] ? e.category : 'kraft', e.equipment || '', e.description || '', (Array.isArray(e.cues) ? e.cues : []).join('\n')]);
    return oid;
  };
  const p = list.map(pl => [pl.name, pl.sport || '', pl.weeks || 0, pl.deload || pl.dl || 0, pl.notes || '',
    (pl.days || []).map(d => [d.name || d.n, (d.exercises || d.i || []).map(e => [exRef(e), e.sets || 1, String(e.reps == null ? '' : e.reps), e.rest || 0, e.load || '', e.note || ''])])]);
  return sanitizePlans({ k: 'plans', x, p }, true);
}
function importPlanFile() {
  openModal(`<h3>📄 Plan-Datei importieren</h3>
    <p class="small muted">Für Plan-Dateien (.json), z. B. aus dem Claude-Projekt, aus dem Planarchiv oder aus TriTeam selbst exportiert (Plan → „Als Datei“).</p>
    <label class="btn btn-dark btn-block" for="pfFile">Datei auswählen</label><input type="file" id="pfFile" accept=".json,.txt,application/json,text/plain" hidden>
    <details class="card small"><summary><b>Oder Text einfügen</b></summary><textarea id="pfText" placeholder='{ "format": "avg-plan", ... }' style="margin-top:8px;min-height:140px"></textarea>
      <button class="btn btn-sm btn-dark" id="pfGo" style="margin-top:6px">Importieren</button></details>
    <button class="btn btn-block" id="pfX">Abbrechen</button>`, sh => {
    const go2 = txt => { let res; try { res = fileToPlans(txt); } catch (e) { return toast('Datei nicht lesbar – ist es eine Plan-Datei (.json)? (' + e.message + ')'); } showPlanImport(res, 'aus Datei importiert'); };
    $('#pfFile', sh).onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => go2(r.result); r.readAsText(f); };
    $('#pfGo', sh).onclick = () => { const t = $('#pfText', sh).value.trim(); if (t) go2(t); };
    $('#pfX', sh).onclick = closeModal;
  });
}
function fileSlug(name) {
  const map = { 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' };
  const s1 = String(name).toLowerCase().split('').map(c => map[c] || c).join('');
  const s2 = s1.split(/[^a-z0-9]+/).filter(Boolean).join('-');
  return s2 || 'plan';
}
function exportPlanFile(p) { shareOrDownload(fileSlug(p.name) + '.json', JSON.stringify(planToFile([p]), null, 2), 'application/json'); }
let webTpl = null;   // Vorlagen des Trainers aus vorlagen.json (Webseite)
async function loadWebTemplates() {
  if (!IS_WEB || window.AVG_PREVIEW) return null;
  try {
    const r = await fetch(pageUrl().replace(/[^/]*$/, '') + 'vorlagen.json?t=' + Date.now(), { cache: 'no-cache' });
    if (!r.ok) { webTpl = { plans: [], xs: [] }; return webTpl; }
    webTpl = fileToPlans(await r.text());
  } catch (e) { webTpl = webTpl || { plans: [], xs: [], err: true }; }
  return webTpl;
}
function showWebTemplates() {
  const token = location.hash;
  loadWebTemplates().then(w => {
    const box = $('#webTpl'); if (!box || location.hash !== token) return;
    if (!w || !w.plans.length) { box.innerHTML = w && w.err ? '<p class="tiny">Vorlagen des Trainers gerade nicht erreichbar (offline?).</p>' : ''; return; }
    box.innerHTML = '<h2>Vorlagen des Trainers</h2>' + w.plans.map((t, k) => `<div class="card"><div class="row"><div class="grow"><h3>${esc(t.name)}</h3></div>${sportBadge(t.sport)}</div>
      ${t.notes ? `<p class="small muted">${esc(t.notes)}</p>` : ''}<p class="tiny">${t.days.map(d => esc(d.n) + ' (' + d.i.length + ' Übungen)').join(' · ')}</p>
      <button class="btn btn-sm btn-dark" data-wt="${k}">＋ Hinzufügen</button></div>`).join('');
    $$('[data-wt]', box).forEach(b => b.onclick = () => showPlanImport({ plans: [clone(w.plans[+b.dataset.wt])], xs: w.xs }, 'Vorlage des Trainers'));
  });
}

/* ================= Planarchiv der Lehrkraft (v2.0) =================
   Ordner "plaene-<code>" neben index.html, darin beliebig viele Plan-Dateien (.json), auch in Unterordnern.
   Die Liste der Dateien kommt aus plaene-<code>/index.json (erzeugt der GitHub-Workflow beim Veröffentlichen);
   fehlt sie, fragt die App die GitHub-API. Wer den Code kennt, kann den Ordner in der App öffnen. */
function archCode(s) {
  const map = { 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' };
  return String(s || '').toLowerCase().split('').map(c => map[c] || c).join('').replace(/[^a-z0-9]/g, '').slice(0, 40);
}
function archBase() { return pageUrl().replace(/[^/]*$/, ''); }
function ghRepo() {
  const m = /^([^.]+)\.github\.io$/i.exec(location.hostname); if (!m) return null;
  const r = location.pathname.split('/').filter(Boolean)[0];
  return { o: m[1], r: r && !/\.html?$/i.test(r) ? r : m[1] + '.github.io' };
}
/* Die GitHub-API ist unauthentifiziert auf 60 Anfragen/Stunde je IP begrenzt - bei
   mehreren Schülerinnen und Schülern im selben WLAN kann das schnell ausgeschöpft sein.
   Normalerweise liefert index.json (vom Workflow erzeugt) die Liste direkt; die API ist
   nur ein Rettungsanker, z. B. bei einem kurzzeitigen Hoster-Problem. Ein Treffer wird
   deshalb lokal zwischengespeichert, damit ein wiederholter Ausfall nicht jedes Mal
   erneut die API bemüht. */
const ARCH_CACHE_TTL = 6 * 3600e3;
function archCacheGet(code) {
  try {
    const c = JSON.parse(localStorage.getItem('tri-archcache-' + code));
    return (c && Date.now() - c.ts < ARCH_CACHE_TTL) ? { dir: c.dir, files: c.files } : null;
  } catch (e) { return null; }
}
function archCacheSet(code, L) {
  try { localStorage.setItem('tri-archcache-' + code, JSON.stringify({ ts: Date.now(), dir: L.dir, files: L.files })); } catch (e) { /* egal, z. B. Speicher voll */ }
}
async function archList(code) {   // -> { dir, files:[relativer Pfad] } oder null
  const dir = 'plaene-' + code;
  try {
    const r = await fetch(archBase() + dir + '/index.json?t=' + Date.now(), { cache: 'no-cache' });
    if (r.ok) { const j = await r.json(); if (Array.isArray(j.files)) {
      const L = { dir, files: j.files.filter(f => typeof f === 'string' && /\.json$/i.test(f)) };
      archCacheSet(code, L); return L;
    } }
  } catch (e) { }
  const cached = archCacheGet(code); if (cached) return cached;
  const g = ghRepo(); if (!g || !navigator.onLine) return null;
  try {
    const r = await fetch(`https://api.github.com/repos/${g.o}/${g.r}/git/trees/HEAD?recursive=1`); if (!r.ok) return null;
    const j = await r.json(); let real = null;
    const files = (j.tree || []).filter(t => t.type === 'blob' && t.path.toLowerCase().startsWith(dir + '/') && /\.json$/i.test(t.path) && !/^[^/]+\/index\.json$/i.test(t.path))
      .map(t => { real = t.path.split('/')[0]; return t.path.slice(dir.length + 1); });
    if (!files.length) return null;
    const L = { dir: real, files }; archCacheSet(code, L); return L;
  } catch (e) { return null; }
}
async function archLoad(code, force) {
  if (ARCH[code] && !force) return ARCH[code];
  const L = await archList(code);
  if (!L) return (ARCH[code] = { items: [], bad: [], err: true });
  const enc = p => p.split('/').map(encodeURIComponent).join('/');
  const res = await Promise.all(L.files.map(async f => {
    try {
      const r = await fetch(archBase() + enc(L.dir) + '/' + enc(f) + '?t=' + Date.now(), { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status);
      const w = fileToPlans(await r.text()); const parts = f.split('/');
      const fileName = parts[parts.length - 1];
      // Sammeldatei (mehrere Pläne) ohne Unterordner: Dateiname dient als Themen-Überschrift
      const group = parts.slice(0, -1).join(' / ') || (w.plans.length > 1 ? fileName.replace(/\.json$/i, '') : '');
      return { group, file: fileName, plans: w.plans, xs: w.xs };
    } catch (e) { return { file: f, bad: true }; }
  }));
  const items = res.filter(x => !x.bad && x.plans.length).sort((a, b) => (a.group || '').localeCompare(b.group || '', 'de') || a.file.localeCompare(b.file, 'de', { numeric: true }));
  return (ARCH[code] = { items, bad: res.filter(x => x.bad).map(x => x.file), ts: Date.now() });
}
function archPlanCard(code, ii, pi, p) {
  const have = S.plans.some(x => x.name === p.name);
  const q = [p.name, p.notes, ...p.days.map(d => d.n)].join(' ').toLowerCase();
  return `<div class="card arch-p" data-q="${esc(q)}" data-sp="${esc(p.sport || '')}"><div class="row"><div class="grow"><h3>${esc(p.name)}</h3></div>${sportBadge(p.sport)}</div>
    <p class="tiny">${p.days.map(d => { const vt = volTxt(dayVols(d), dayMins(d)); return esc(d.n) + ' (' + d.i.length + ' Üb.' + (vt ? ', ' + vt : '') + ')'; }).join(' · ')}</p>
    ${p.notes ? `<details class="small"><summary class="muted">Hinweise</summary><p class="small muted" style="white-space:pre-line">${esc(p.notes)}</p></details>` : ''}
    <div class="row">${have ? '<span class="badge ok">✓ schon in deinen Plänen</span>' : ''}<span class="grow"></span>
      <button class="btn btn-sm ${have ? '' : 'btn-dark'}" data-ap="${code}|${ii}|${pi}">${have ? 'Nochmal hinzufügen' : '＋ Hinzufügen'}</button></div></div>`;
}
function viewArchiv(arg) {
  setTitle('Planarchiv', true);
  if (!Array.isArray(S.archive)) S.archive = [];
  if (arg) { const c = archCode(arg); history.replaceState(null, '', '#archiv'); if (c && !S.archive.includes(c)) return archUnlock(c); }
  const codes = S.archive;
  const form = `<div class="card"><h3>${codes.length ? 'Weiteren Code eingeben' : '🔐 Code eingeben'}</h3>
    <p class="small muted">${codes.length ? 'Weitere Archive deines Trainers freischalten.' : 'Dein Trainer stellt hier Trainingspläne für Schwimmen, Rad, Lauf und Triathlon bereit. Gib den Code ein, den du bekommen hast.'}</p>
    <div class="row"><input id="acIn" class="grow" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="Code" maxlength="40"><button class="btn btn-dark" id="acGo">Freischalten</button></div></div>`;
  const v = V(`${!IS_WEB || window.AVG_PREVIEW ? '<div class="card warn small">Das Planarchiv gibt es nur in der App von der Webseite (mit Internet).</div>' : ''}
    ${codes.length ? `<input id="acQ" type="search" placeholder="🔍 Pläne durchsuchen …" style="margin-top:6px">
    <div class="chips" id="acS" style="margin-top:8px"><button class="chip on" data-s="">Alle</button>${Object.entries(SPORTS).map(([k, sp]) => `<button class="chip" data-s="${k}">${sp.icon} ${sp.name}</button>`).join('')}</div>` : ''}
    <div id="acBox">${codes.map(c => `<div data-code="${c}"><div class="row" style="margin-top:14px"><h2 class="grow" style="margin:0">🔓 ${esc(c)}</h2>
      <button class="btn btn-sm" data-ar="${c}" title="Neu laden">⟳</button><button class="btn btn-sm" data-ax="${c}">Entfernen</button></div>
      <div class="arch-list"><p class="tiny">Pläne werden geladen …</p></div></div>`).join('')}</div>
    ${form}`);
  const unlock = () => { const c = archCode($('#acIn', v).value); if (!c) return toast('Bitte einen Code eingeben.'); if (S.archive.includes(c)) return toast('Dieser Code ist schon freigeschaltet.'); archUnlock(c); };
  $('#acGo', v).onclick = unlock; $('#acIn', v).onkeydown = e => { if (e.key === 'Enter') unlock(); };
  $$('[data-ax]', v).forEach(b => b.onclick = async () => { if (!await confirmBox('Archiv „' + b.dataset.ax + '“ aus der App entfernen? Bereits hinzugefügte Pläne bleiben erhalten.', 'Entfernen', true)) return; S.archive = S.archive.filter(c => c !== b.dataset.ax); save(); route(); });
  $$('[data-ar]', v).forEach(b => b.onclick = () => { delete ARCH[b.dataset.ar]; route(); });
  let acS = '';
  const applyF = () => { const q = $('#acQ', v); const t = q ? q.value.trim().toLowerCase() : '';
    $$('.arch-p', v).forEach(el => { el.style.display = (!t || el.dataset.q.includes(t)) && (!acS || el.dataset.sp === acS) ? '' : 'none'; });
    $$('[data-grp]', v).forEach(h => { let n = h.nextElementSibling, any = false; while (n && n.classList.contains('arch-p')) { if (n.style.display !== 'none') any = true; n = n.nextElementSibling; } h.style.display = any ? '' : 'none'; }); };
  const q = $('#acQ', v); if (q) q.oninput = applyF;
  $$('#acS .chip', v).forEach(b => b.onclick = () => { acS = b.dataset.s; $$('#acS .chip', v).forEach(x => x.classList.toggle('on', x === b)); applyF(); });
  const token = location.hash;
  codes.forEach(c => archLoad(c).then(A => {
    if (location.hash !== token) return; const box = $(`[data-code="${c}"] .arch-list`, v); if (!box) return;
    if (A.err) { delete ARCH[c]; box.innerHTML = '<p class="small muted">Archiv gerade nicht erreichbar (offline?). Später mit ⟳ neu laden.</p>'; return; }
    if (!A.items.length) { box.innerHTML = '<p class="small muted">Noch keine Pläne in diesem Archiv.</p>'; return; }
    let g0 = null;
    box.innerHTML = `<p class="tiny">${A.items.reduce((a, it) => a + it.plans.length, 0)} Pläne</p>` + A.items.map((it, ii) => {
      const head = it.group !== g0 ? (g0 = it.group, it.group ? `<h3 data-grp style="margin:14px 0 6px">📁 ${esc(it.group)}</h3>` : '') : '';
      return head + it.plans.map((p, pi) => archPlanCard(c, ii, pi, p)).join('');
    }).join('') + (A.bad.length ? `<p class="tiny">Nicht lesbar: ${A.bad.map(esc).join(', ')}</p>` : '');
    $$('[data-ap]', box).forEach(b => b.onclick = () => { const [cc, ii, pi] = b.dataset.ap.split('|'); const it = ARCH[cc].items[+ii];
      showPlanImport({ plans: [clone(it.plans[+pi])], xs: it.xs }, 'Planarchiv'); });
    applyF();
  }));
}
async function archUnlock(c) {
  if (!IS_WEB || window.AVG_PREVIEW) { toast('Nur in der App von der Webseite möglich.'); return route(); }
  if (!navigator.onLine) { toast('Zum Freischalten wird Internet gebraucht.'); return route(); }
  toast('Code wird geprüft …');
  delete ARCH[c]; const A = await archLoad(c, true);
  if (A.err) { delete ARCH[c]; toast('Code nicht gefunden. Bitte genau so eingeben, wie ihn dein Trainer angibt.'); return route(); }
  S.archive = (S.archive || []).filter(x => x !== c).concat(c); save(); toast('Archiv freigeschaltet 🔓'); go('#archiv');
}

/* ================= Update ================= */
function verNum(v) { return String(v).split('.').map(n => parseInt(n) || 0).reduce((a, n, i) => a + n / Math.pow(1000, i), 0); }
function pageUrl() { return location.href.split('#')[0].split('?')[0]; }
async function checkUpdate(silent) {
  if (!IS_WEB || window.AVG_PREVIEW) { if (!silent) toast('Updates gibt es nur in der installierten App bzw. auf der Webseite.'); return null; }
  if (!navigator.onLine) { if (!silent) toast('Keine Internetverbindung – Update-Prüfung nicht möglich.'); return null; }
  try {
    const r = await fetch(pageUrl().replace(/[^/]*$/, '') + 'version.json?t=' + Date.now(), { cache: 'no-store' });
    const j = await r.json();
    if (!r.ok || !j || !j.version) throw new Error('keine Versionsangabe');
    try { localStorage.setItem('tri-lastcheck', today()); } catch (e) { /* egal */ }
    updateInfo = verNum(j.version) > verNum(APP_VERSION) ? { version: j.version } : null;
    if (!silent) { if (updateInfo) showUpdate(); else toast('✓ Du hast die neueste Version (' + APP_VERSION + ').'); }
    return updateInfo;
  } catch (e) { if (!silent) toast('Update-Prüfung fehlgeschlagen. Bitte später erneut versuchen.'); return null; }
}
function showUpdate() {
  openModal(`<h3>🔄 Neue Version ${esc(updateInfo.version)} verfügbar</h3>
    <p class="small">Installiert ist Version ${APP_VERSION}. Das Update dauert nur einen Moment.</p>
    <div class="card tip small">Deine Daten (Pläne, Tagebuch, Tests, Beschwerden) bleiben erhalten – sie liegen getrennt von der App auf deinem Handy.</div>
    ${S.wip ? '<div class="card warn small">Ein Training läuft gerade. Es bleibt gespeichert und kann nach dem Update fortgesetzt werden.</div>' : ''}
    <div class="btns"><button class="btn" id="upLater">Später</button><button class="btn btn-primary" id="upNow">Jetzt aktualisieren</button></div>`, sh => {
    $('#upLater', sh).onclick = closeModal;
    $('#upNow', sh).onclick = applyUpdate;
  });
}
async function applyUpdate() {
  save();
  const btn = $('#upNow'); if (btn) { btn.disabled = true; btn.textContent = 'Wird aktualisiert …'; }
  try {
    const fresh = await fetch(pageUrl(), { cache: 'reload' });            // Browser-Zwischenspeicher erneuern
    if (fresh.ok && 'caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(async k => { const c = await caches.open(k); await c.put(pageUrl(), fresh.clone()); await c.put(new URL('./', pageUrl()).href, fresh.clone()); await c.put(new URL('index.html', pageUrl()).href, fresh.clone()); }));
    }
    if ('serviceWorker' in navigator) { const reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update().catch(() => {}); }
  } catch (e) { /* trotzdem neu laden */ }
  location.reload();
}
/* einmal am Tag still prüfen (nur online, nur Webseite/App) */
function autoCheck() {
  let last = null; try { last = localStorage.getItem('tri-lastcheck'); } catch (e) { /* egal */ }
  if (last === today()) return;
  setTimeout(() => checkUpdate(true).then(u => { if (u && /^#?(home)?$/.test(location.hash.replace('#', ''))) route(); }), 3000);
}
autoCheck();
checkTrainingReminder();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkTrainingReminder(); });

if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

