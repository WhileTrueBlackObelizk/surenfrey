// Kurz-Abfrage (Stepper): kleiner Dialog mit Schritt-Fragen vor dem Termin.
// Auslöser: <a data-stepper="erstgespraech|firmen|vereine" data-vorauswahl="<schlüssel>" href="…">.
// Ohne JavaScript bleibt der Link ein normaler Link (Kalender bzw. mailto:).
// Nichts wird gespeichert oder übertragen: Antworten liegen nur in einer Variablen, bis die Seite neu lädt.
import {
  ABLAEUFE, TEXTE, MAIL, WHATSAPP_NUMMER, ZUSTELLUNG,
  KALENDER_URL_ERSTGESPRAECH,
} from './stepper-daten.js?v=315e2b606e';

const FLASH_MS = 220; // wie im Startklar-Check
const OUT_MS = 120; // Ausblenden + Einblenden zusammen 260 ms
const IN_MS = 140;
const MAIL_MAX = 1800; // URL-kodierte Zeichen im mailto-Body

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let dialog = null;
let el = {}; // Verweise auf die Dialog-Teile
let trigger = null; // Link, der den Dialog geöffnet hat
let flow = 'erstgespraech';
let stepIndex = 0; // 0..schritte.length-1 = Fragen, schritte.length = Kontakt, +1 = Abschluss
let history = []; // [{ flow, stepIndex }] für „Zurück“
let answers = {}; // answers[flow] = { <stepKey>: wert, kontakt: { … } }
let busy = false;

function h(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return node;
}

const svg = (inner) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('fill', 'none');
  s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '2');
  s.setAttribute('stroke-linecap', 'round');
  s.setAttribute('stroke-linejoin', 'round');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = inner; // fester Text aus dieser Datei, keine Nutzereingabe
  return s;
};
const iconHaken = () => { const s = svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'); s.classList.add('stepper-haken'); return s; };
const iconZu = () => svg('<path d="M6 6l12 12M18 6L6 18"/>');
const iconKalender = () => svg('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>');

// ---------------------------------------------------------------------------
// Aufbau (einmal)
// ---------------------------------------------------------------------------

function build() {
  el.titel = h('p', { class: 'stepper-titel', id: 'stepper-titel' });
  el.unter = h('p', { class: 'stepper-unter', id: 'stepper-hinweis' });
  el.close = h('button', { type: 'button', class: 'stepper-close', 'aria-label': TEXTE.schliessen }, iconZu());
  el.step = h('p', { class: 'wheel-step stepper-step' });
  el.live = h('p', { class: 'sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' });
  el.bar = h('div', { class: 'wheel-progress stepper-progress', 'aria-hidden': 'true' }, h('span'));
  el.frage = h('h2', { class: 'stepper-frage', id: 'stepper-frage', tabindex: '-1' });
  el.hinweis = h('p', { class: 'stepper-hint' });
  el.body = h('div', { class: 'stepper-body' });
  el.back = h('button', { type: 'button', class: 'button stepper-back' }, h('span', { 'aria-hidden': 'true', text: '←' }), ` ${TEXTE.zurueck}`);
  el.nav = h('div', { class: 'stepper-nav' }, el.back);

  const kopf = h('header', { class: 'stepper-kopf' },
    h('div', { class: 'stepper-titelzeile' }, h('div', {}, el.titel, el.unter), el.close),
    el.step, el.bar, el.live);
  dialog = h('dialog', { class: 'stepper', 'aria-labelledby': 'stepper-titel', 'aria-describedby': 'stepper-hinweis' },
    h('div', { class: 'stepper-box' }, kopf, el.frage, el.hinweis, el.body, el.nav));
  document.body.append(dialog);

  el.close.addEventListener('click', () => dialog.close());
  el.back.addEventListener('click', goBack);
  dialog.addEventListener('close', onClosed);
}

// ---------------------------------------------------------------------------
// Hilfen
// ---------------------------------------------------------------------------

const def = () => ABLAEUFE[flow];
const store = () => (answers[flow] ??= { kontakt: {} });
const anzahlSchritte = () => def().schritte.length + 1; // Fragen + Kontakt
const isContact = () => stepIndex === def().schritte.length;
const isDone = () => stepIndex === def().schritte.length + 1;

function zielUrl() {
  // Fallback-Kette: eigene Terminseite, sonst Erstgespräch-Seite, sonst mailto.
  const own = def().url();
  if (own) return { href: own, extern: true };
  if (KALENDER_URL_ERSTGESPRAECH) return { href: KALENDER_URL_ERSTGESPRAECH, extern: true };
  return { href: `mailto:${MAIL}?subject=${encodeURIComponent(def().mail.betreff)}`, extern: false };
}

function optionTitel(step, wert) {
  return step.optionen.find((o) => o.wert === wert)?.titel ?? '';
}

// Zeilen für Zusammenfassung, Kopieren und E-Mail: [[Bezeichnung, Wert], …]
function zeilen(modus) {
  const d = def();
  const a = store();
  const out = d.schritte
    .filter((s) => a[s.key])
    .map((s) => [modus === 'mail' ? s.mailLabel : s.label, optionTitel(s, a[s.key])]);
  for (const f of d.kontakt.felder) {
    const v = (a.kontakt[f.name] || '').trim();
    if (v) out.push([f.label, v]);
    else if (modus === 'mail' && f.name === 'telefon') out.push([f.label, 'keine Angabe']);
  }
  return out;
}

const alsText = (liste) => liste.map(([k, v]) => `${k}: ${v}`).join('\n');

function mailHref() {
  const d = def();
  const a = store();
  const gruss = (a.kontakt[d.mail.grussFeld] || '').trim();
  const kopf = `Hallo Suren,\n\n${d.mail.anfang}\n\n`;
  const fuss = `\n\nViele Grüße\n${gruss}`;
  let mitte = alsText(zeilen('mail'));
  // Body klein halten, damit das Mailprogramm den Link annimmt
  while (encodeURIComponent(kopf + mitte + fuss).length > MAIL_MAX && mitte.length > 0) mitte = mitte.slice(0, -40);
  const body = (kopf + mitte + fuss).replace(/\n/g, '\r\n');
  return `mailto:${MAIL}?subject=${encodeURIComponent(d.mail.betreff)}&body=${encodeURIComponent(body)}`;
}

function setFortschritt(text, p) {
  el.step.textContent = text;
  el.live.textContent = text;
  el.bar.firstElementChild.style.setProperty('--p', String(p));
  el.bar.style.setProperty('--p', String(p));
}

// ---------------------------------------------------------------------------
// Ansichten
// ---------------------------------------------------------------------------

function renderStep() {
  const d = def();
  el.titel.textContent = d.titel;
  el.unter.textContent = d.unterzeile;
  el.back.classList.toggle('is-invisible', history.length === 0);
  el.back.disabled = history.length === 0;
  el.nav.classList.toggle('is-leer', history.length === 0);
  dialog.classList.toggle('is-done', isDone());
  el.body.replaceChildren();

  if (isDone()) return renderDone();
  if (isContact()) return renderContact();

  const step = d.schritte[stepIndex];
  const total = anzahlSchritte();
  setFortschritt(TEXTE.schritt(stepIndex + 1, total), stepIndex / total);
  el.frage.textContent = step.frage;
  el.hinweis.textContent = step.hinweis || '';
  el.hinweis.hidden = !step.hinweis;

  const gewaehlt = store()[step.key];
  const gruppe = h('div', { class: 'stepper-karten', role: 'group', 'aria-labelledby': 'stepper-frage' });
  for (const o of step.optionen) {
    const btn = h('button', { type: 'button', class: 'stepper-karte', 'aria-pressed': String(gewaehlt === o.wert), 'data-wert': o.wert },
      h('span', { class: 'stepper-karte-text' },
        h('span', { class: 'seg-title stepper-karte-titel', text: o.titel }),
        o.sub ? h('span', { class: 'seg-sub stepper-karte-sub', text: o.sub }) : null),
      iconHaken());
    btn.addEventListener('click', () => choose(step, o, btn));
    gruppe.append(btn);
  }
  if (d.direktLink && stepIndex === 0) {
    // Abkürzung als letzte Kachel im Raster: gleiche Optik wie die Antworten, öffnet den Kalender
    gruppe.append(h('a', { class: 'stepper-karte stepper-karte-direkt', href: KALENDER_URL_ERSTGESPRAECH, target: '_blank', rel: 'noopener' },
      h('span', { class: 'stepper-karte-text' },
        h('span', { class: 'seg-title stepper-karte-titel', text: TEXTE.direktZumKalender }),
        h('span', { class: 'seg-sub stepper-karte-sub', text: TEXTE.direktSub }),
        h('span', { class: 'sr-only', text: TEXTE.neuerTab })),
      iconKalender()));
  }
  gruppe.addEventListener('keydown', onArrows);
  el.body.append(gruppe);
}

function field(f, wert) {
  const id = `stepper-f-${f.name}`;
  const hilfeId = f.hilfe ? `${id}-hilfe` : null;
  const input = h('input', {
    id, name: f.name, type: f.typ, autocomplete: f.autocomplete, inputmode: f.inputmode, maxlength: f.typ === 'email' ? '120' : '80',
    required: false, // novalidate: Prüfung macht die Komponente selbst
    'aria-describedby': hilfeId,
    'aria-required': f.pflicht ? 'true' : null,
  });
  input.value = wert || '';
  return h('div', { class: 'field stepper-feld', 'data-feld': f.name },
    h('label', { for: id, text: `${f.label} (${f.pflicht ? 'Pflicht' : 'freiwillig'})` }),
    input,
    f.hilfe ? h('small', { id: hilfeId, text: f.hilfe }) : null);
}

function renderContact() {
  const d = def();
  const k = d.kontakt;
  const total = anzahlSchritte();
  setFortschritt(TEXTE.schritt(total, total), (total - 1) / total);
  el.frage.textContent = k.frage;
  el.hinweis.textContent = k.hinweis;
  el.hinweis.hidden = false;

  const gespeichert = store().kontakt;
  const cbId = 'stepper-f-datenschutz';
  const cb = h('input', { type: 'checkbox', id: cbId, name: 'datenschutz', 'aria-required': 'true' });
  cb.checked = Boolean(gespeichert.datenschutz);
  const form = h('form', { class: 'stepper-form', novalidate: true, 'aria-labelledby': 'stepper-frage' },
    k.felder.map((f) => field(f, gespeichert[f.name])),
    h('div', { class: 'stepper-check', 'data-feld': 'datenschutz' },
      cb,
      h('label', { for: cbId },
        k.checkbox.vor,
        h('a', { href: k.checkbox.href, target: '_blank', rel: 'noopener', text: k.checkbox.linkText },
          h('span', { class: 'sr-only', text: TEXTE.neuerTab })),
        k.checkbox.nach, ' ', h('span', { text: '(Pflicht)' }))),
    h('button', { type: 'submit', class: 'button primary stepper-weiter', text: k.button }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    submitContact(form);
  });
  el.body.append(form);
}

const EMAIL_OK = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

function setError(wrap, input, text) {
  wrap.querySelector('.form-error')?.remove();
  if (!input) return;
  const descIds = (input.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && !x.endsWith('-fehler'));
  if (!text) {
    input.removeAttribute('aria-invalid');
    if (descIds.length) input.setAttribute('aria-describedby', descIds.join(' '));
    else input.removeAttribute('aria-describedby');
    return;
  }
  const errId = `${input.id}-fehler`;
  wrap.append(h('p', { class: 'form-error stepper-fehler', id: errId, role: 'alert', text }));
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', [...descIds, errId].join(' '));
}

function submitContact(form) {
  const k = def().kontakt;
  const werte = {};
  let ersterFehler = null;
  for (const f of k.felder) {
    const input = form.elements[f.name];
    const wrap = input.closest('.stepper-feld');
    const v = input.value.trim();
    werte[f.name] = v;
    let fehler = '';
    if (f.pflicht && !v) fehler = f.fehler;
    else if (f.typ === 'email' && v && !EMAIL_OK.test(v)) fehler = f.fehlerFormat;
    setError(wrap, input, fehler);
    if (fehler && !ersterFehler) ersterFehler = input;
  }
  const cb = form.elements.datenschutz;
  const cbWrap = cb.closest('.stepper-check');
  setError(cbWrap, cb, cb.checked ? '' : k.checkbox.fehler);
  if (!cb.checked && !ersterFehler) ersterFehler = cb;
  if (ersterFehler) {
    ersterFehler.focus({ preventScroll: false });
    return;
  }
  werte.datenschutz = true;
  store().kontakt = werte;
  go(stepIndex + 1, true);
}

function renderDone() {
  const d = def();
  const a = d.abschluss;
  const kontakt = store().kontakt;
  const name = (kontakt[d.kontakt.anredeFeld] || '').trim();
  setFortschritt(TEXTE.fertig, 1);
  el.frage.textContent = a.titel.replace('{name}', name);
  el.hinweis.textContent = a.text();
  el.hinweis.hidden = false;

  const liste = h('dl', { class: 'stepper-summary' },
    zeilen('summary').map(([k, v]) => h('div', {}, h('dt', { text: k }), h('dd', { text: v }))));
  const ziel = zielUrl();
  const termin = h('a', { class: 'button primary stepper-termin', href: ziel.href, ...(ziel.extern ? { target: '_blank', rel: 'noopener' } : {}) },
    a.terminButton, h('span', { class: 'sr-only', text: ziel.extern ? a.terminSr : '' }));
  const nach = h('p', { class: 'stepper-nach', role: 'status', hidden: true });
  termin.addEventListener('click', () => {
    // Link öffnet normal im neuen Tab; danach erscheint der Hinweis im offenen Dialog
    if (!ziel.extern) return;
    nach.hidden = false;
    nach.replaceChildren(`${TEXTE.nachTerminKlick} `,
      h('a', { href: ziel.href, target: '_blank', rel: 'noopener', text: TEXTE.nachTerminLink }), '.');
    closeBtn.hidden = false;
  });
  const closeBtn = h('button', { type: 'button', class: 'button stepper-fenster', text: TEXTE.fensterSchliessen, hidden: true });
  closeBtn.addEventListener('click', () => dialog.close());

  const aktionen = h('div', { class: 'stepper-aktionen' }, termin);
  if (ZUSTELLUNG.includes('mailto')) {
    aktionen.append(h('a', { class: 'button', href: mailHref(), text: TEXTE.mailSchicken }));
  }
  const wa = h('a', { class: 'button stepper-whatsapp', href: `https://wa.me/${WHATSAPP_NUMMER}?text=${encodeURIComponent(d.mail.whatsapp)}`, target: '_blank', rel: 'noopener' },
    TEXTE.whatsapp, h('span', { class: 'sr-only', text: TEXTE.whatsappSr }));
  aktionen.append(wa);
  const links = h('p', { class: 'stepper-links' });
  if (a.mailFallback) {
    links.append(h('a', { href: `mailto:${MAIL}?subject=${encodeURIComponent(a.mailFallback.betreff)}`, text: a.mailFallback.text }));
  }
  el.body.append(
    liste,
    aktionen, nach, closeBtn);
  if (links.childNodes.length) el.body.append(links);
}

// ---------------------------------------------------------------------------
// Ablauf
// ---------------------------------------------------------------------------

async function swap(fn) {
  busy = true;
  if (!reduceMotion()) {
    dialog.classList.add('is-leaving');
    await wait(OUT_MS);
  }
  fn();
  if (!reduceMotion()) {
    dialog.classList.add('no-anim', 'is-entering');
    dialog.classList.remove('is-leaving');
    void dialog.offsetWidth;
    dialog.classList.remove('no-anim', 'is-entering');
    await wait(IN_MS);
  }
  busy = false;
  el.frage.focus({ preventScroll: true });
  el.body.parentElement.scrollTop = 0;
  dialog.querySelector('.stepper-box').scrollTop = 0;
}

function go(next, push, newFlow) {
  return swap(() => {
    if (push) history.push({ flow, stepIndex });
    if (newFlow) flow = newFlow;
    stepIndex = next;
    renderStep();
  });
}

function goBack() {
  if (busy || !history.length) return;
  const prev = history.pop();
  swap(() => {
    flow = prev.flow;
    stepIndex = prev.stepIndex;
    renderStep();
  });
}

async function choose(step, option, btn) {
  if (busy) return;
  busy = true;
  store()[step.key] = option.wert;
  el.body.querySelectorAll('.stepper-karte').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  btn.classList.add('is-chosen');
  await wait(reduceMotion() ? 0 : FLASH_MS);
  busy = false;
  if (option.weiter) go(0, true, option.weiter);
  else go(stepIndex + 1, true);
}

// Pfeiltasten wandern zwischen den Karten (wie im Rad)
function onArrows(event) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  if (!step) return;
  const list = [...event.currentTarget.querySelectorAll('.stepper-karte')];
  const k = list.indexOf(document.activeElement);
  if (k < 0) return;
  event.preventDefault();
  list[(k + step + list.length) % list.length].focus();
}

function onClosed() {
  busy = false;
  dialog.classList.remove('is-leaving', 'is-entering', 'no-anim');
  const t = trigger;
  trigger = null;
  if (t && document.contains(t)) t.focus();
}

function open(link) {
  if (!dialog) build();
  const name = link.dataset.stepper;
  if (!ABLAEUFE[name]) return false;
  trigger = link;
  flow = name;
  stepIndex = 0;
  history = [];
  answers = {};
  const vor = link.dataset.vorauswahl;
  if (vor && ABLAEUFE[name].schritte[0].optionen.some((o) => o.wert === vor)) store()[ABLAEUFE[name].schritte[0].key] = vor;
  renderStep();
  dialog.showModal();
  el.frage.focus({ preventScroll: true });
  return true;
}

// Mit JS öffnen die Auslöser einen Dialog auf der Seite: das ansagen statt „(externe Seite)“.
// Ohne JS bleibt der Link mit seinem Text unverändert.
for (const a of document.querySelectorAll('a[data-stepper]')) {
  a.setAttribute('aria-haspopup', 'dialog');
  for (const sr of a.querySelectorAll('.sr-only')) sr.textContent = sr.textContent.replace(/\s*\(externe Seite\)/, '');
}

// Ein Listener für alle Auslöser. Mittelklick, Strg-/Cmd-/Shift-/Alt-Klick bleiben beim Browser (neuer Tab).
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target instanceof Element ? event.target.closest('a[data-stepper]') : null;
  if (!link) return;
  if (open(link)) event.preventDefault();
});
