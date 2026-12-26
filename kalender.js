// Terminkalender auf /personal-training/: offizielles Cal.com-Inline-Embed.
// Lädt erst, wenn ein Buchungsbutton genutzt wird oder im Buchungsbereich
// „Kalender öffnen“ geklickt wird. Vorher keine Verbindung zu Cal.com.
// Ohne dieses Skript bleibt der Link auf https://cal.com/surenfrey/erstgespraech.
// Es wird nichts gespeichert oder gemessen.

const CAL_LINK = 'surenfrey/erstgespraech';
const CAL_ORIGIN = 'https://app.cal.com';
const EMBED_SRC = 'https://app.cal.com/embed/embed.js';
const NS = 'erstgespraech';

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function installCal(win, src) {
  (function (C, A, L) {
    const p = function (a, ar) { a.q.push(ar); };
    const d = C.document;
    C.Cal = C.Cal || function () {
      const cal = C.Cal;
      const ar = arguments;
      if (!cal.loaded) {
        cal.ns = {};
        cal.q = cal.q || [];
        const s = d.createElement('script');
        s.src = A;
        s.async = true;
        d.head.appendChild(s);
        cal.loaded = true;
      }
      if (ar[0] === L) {
        const api = function () { p(api, arguments); };
        const namespace = ar[1];
        api.q = api.q || [];
        if (typeof namespace === 'string') {
          cal.ns[namespace] = cal.ns[namespace] || api;
          p(cal.ns[namespace], ar);
          p(cal, ['initNamespace', namespace]);
        } else p(cal, ar);
        return;
      }
      p(cal, ar);
    };
  })(win, src, 'init');
}

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function farbe() {
  // Der gefüllte Button der Coaching-Seite ist --pal-akzent (Rot). --accent ist dort die Textfarbe.
  const rot = cssVar('--pal-akzent');
  if (/^#[0-9a-fA-F]{3,8}$/.test(rot)) return rot;
  const c = cssVar('--accent');
  return /^#[0-9a-fA-F]{3,8}$/.test(c) ? c : '#e10600';
}

function hintergrund() {
  const bg = cssVar('--bg');
  return /^#[0-9a-fA-F]{3,8}$/.test(bg) ? bg : 'transparent';
}

function modus() {
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function oberflaeche() {
  return {
    hideEventTypeDetails: false,
    layout: 'month_view',
    theme: modus(),
    styles: {
      branding: { brandColor: farbe() },
      body: { background: hintergrund() },
    },
  };
}

let gestartet = false;
let gescheitert = false;

function status(root, text, sichtbar) {
  const el = root.querySelector('[data-cal-status]');
  if (!el) return;
  el.textContent = text;
  el.hidden = !sichtbar;
}

function fallbackLink(root) {
  const link = root.querySelector('[data-cal-laden]');
  if (!link) return;
  link.classList.remove('button', 'primary');
  link.removeAttribute('data-cal-laden');
  const sr = link.querySelector('.sr-only');
  link.textContent = 'Termin auf cal.com buchen';
  if (sr) {
    sr.textContent = ' (externe Seite)';
    link.append(sr);
  }
  const p = link.parentElement;
  if (p && !p.dataset.calRuhig) {
    p.dataset.calRuhig = 'true';
    p.classList.add('is-ruhig');
    p.insertBefore(document.createTextNode('Klappt der Kalender hier nicht? '), link);
  }
}

function zeigeFehler(root) {
  if (gescheitert) return;
  gescheitert = true;
  const slot = root.querySelector('[data-cal-inline]');
  if (slot) slot.hidden = true;
  status(root, 'Der Kalender konnte hier nicht geladen werden. Du kannst den Termin direkt auf cal.com buchen.', true);
  const link = root.querySelector('.cal-fallback a');
  if (link) link.classList.add('button', 'primary');
}

function rahmenBeobachten(root) {
  const slot = root.querySelector('[data-cal-inline]');
  if (!slot) return;
  const fertig = () => {
    const frame = slot.querySelector('iframe');
    if (!frame) return false;
    frame.setAttribute('title', 'Terminkalender für das kostenlose Erstgespräch');
    status(root, '', false);
    fallbackLink(root);
    return true;
  };
  if (fertig()) return;
  const beobachter = new MutationObserver(() => {
    if (fertig()) beobachter.disconnect();
  });
  beobachter.observe(slot, { childList: true, subtree: true });
  window.setTimeout(() => {
    beobachter.disconnect();
    if (!slot.querySelector('iframe')) zeigeFehler(root);
  }, 12000);
}

function oeffnen() {
  const root = document.querySelector('[data-cal]');
  if (!root || gestartet || gescheitert) return;
  gestartet = true;
  const slot = root.querySelector('[data-cal-inline]');
  if (!slot) return;
  slot.hidden = false;
  status(root, 'Kalender wird geladen.', true);
  // Der externe Link bleibt die ganze Zeit erreichbar, nur ruhiger, sobald der Kalender hier lädt.
  fallbackLink(root);

  try {
    installCal(window, EMBED_SRC);
    const script = document.querySelector(`script[src="${EMBED_SRC}"]`);
    script?.addEventListener('error', () => zeigeFehler(root));

    const config = { layout: 'month_view', theme: modus(), useSlotsViewOnSmallScreen: 'true' };
    window.Cal('init', NS, { origin: CAL_ORIGIN });
    window.Cal.ns[NS]('inline', {
      elementOrSelector: slot,
      calLink: CAL_LINK,
      config,
    });
    window.Cal.ns[NS]('ui', oberflaeche());
  } catch {
    zeigeFehler(root);
    return;
  }
  rahmenBeobachten(root);

  const schema = matchMedia('(prefers-color-scheme: dark)');
  schema.addEventListener('change', () => {
    if (!window.Cal?.ns?.[NS]) return;
    window.Cal.ns[NS]('ui', oberflaeche());
  });
}

function sprung() {
  const ziel = document.getElementById('termin');
  if (!ziel) return;
  if (location.hash !== '#termin') history.pushState(null, '', '#termin');
  ziel.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
  ziel.focus({ preventScroll: true });
  oeffnen();
}

document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const el = event.target instanceof Element ? event.target : null;
  if (!el) return;
  const laden = el.closest('[data-cal-laden]');
  if (laden) {
    event.preventDefault();
    oeffnen();
    return;
  }
  const link = el.closest('a[href="#termin"]');
  if (!link) return;
  event.preventDefault();
  sprung();
});

// Handy: Die drei Einwände („Das fragen mich die meisten“) starten geschlossen, damit die Seite kurz bleibt.
// Am Computer sind sie wie im HTML geöffnet (auch beim Drehen des Geräts). Ohne dieses Skript bleiben sie offen.
// Es wird nichts gespeichert oder gemessen.
(() => {
  if (document.body.dataset.seite !== 'landing') return;
  const faq = document.querySelectorAll('.faq details');
  if (!faq.length) return;
  const klein = matchMedia('(max-width: 719px)');
  const anpassen = () => faq.forEach((d) => { d.open = !klein.matches; });
  if (klein.matches) anpassen();
  klein.addEventListener('change', anpassen);
})();
