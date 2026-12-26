// Landingpage /personal-training/: Aufklapp-Streifen (Angebote) und Kartenstapel (Bewertungen).
// Ohne JS bleibt alles als Link-Liste bzw. normale Zitat-Liste nutzbar. Keine Cookies, kein Speicher.
(() => {
  // --- Angebote: Hover/Fokus klappt den Streifen auf; auf Touchgeräten öffnet der erste Tipp, der zweite folgt dem Link
  const streifen = document.querySelector('.streifen');
  if (streifen) {
    const links = [...streifen.querySelectorAll('a')];
    const oeffnen = (a) => { links.forEach((x) => x.classList.toggle('on', x === a)); };
    const touch = matchMedia('(hover: none)');
    links.forEach((a) => {
      a.addEventListener('mouseenter', () => { if (!touch.matches) oeffnen(a); });
      a.addEventListener('focus', () => { if (!touch.matches) oeffnen(a); });
      a.addEventListener('click', (e) => {
        if (touch.matches && !a.classList.contains('on')) { e.preventDefault(); oeffnen(a); }
      });
    });
  }

  // --- Bewertungen: zwei Karten als Stapel; hintere Karte per Hover, Antippen oder Tastatur nach vorn holen
  document.querySelectorAll('[data-stapel]').forEach((box) => {
    const karten = [...box.querySelectorAll('.quote')];
    if (karten.length < 2) return;
    box.classList.add('ist-stapel');
    let sperre = 0;
    const setzen = () => {};
    karten.forEach((k, i) => { k.dataset.p = i === 0 ? '0' : '1'; });
    const weiter = document.createElement('button');
    weiter.type = 'button';
    weiter.className = 'stapel-weiter';
    weiter.textContent = 'Andere Bewertung zeigen';
    box.after(weiter);
    const tauschen = () => {
      const jetzt = Date.now();
      if (jetzt < sperre) return;
      sperre = jetzt + 500;
      karten.forEach((k) => { k.dataset.p = k.dataset.p === '0' ? '1' : '0'; });
    };
    weiter.addEventListener('click', tauschen);
    const hover = matchMedia('(hover: hover)');
    karten.forEach((k) => {
      k.addEventListener('mouseenter', () => { if (hover.matches && k.dataset.p === '1') tauschen(); });
      k.addEventListener('click', () => { if (k.dataset.p === '1') tauschen(); });
    });
  });
})();
