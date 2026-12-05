// Kleine Hilfen fürs Handy. Es wird nichts gespeichert oder gemessen.
// 1. Wischreihen (Preise, Ablauf, Kontakt, Karten in Reitern): Punkte darunter zeigen, wie viele Karten es gibt
//    und welche gerade zu sehen ist. Die Punkte sind nur Schmuck (aria-hidden): Die Karten selbst bleiben normal
//    per Tastatur und Screenreader erreichbar. Passt die Reihe in die Breite (Computer), bleiben sie verborgen.
// 2. Kopfleiste: Beim Runterscrollen gleitet sie aus dem Bild, beim Hochscrollen kommt sie zurück.
//    Nur auf kleinen Bildschirmen; mit Tastaturfokus in der Leiste bleibt sie immer sichtbar
//    (:focus-visible, damit ein angetippter Link am Handy sie nicht dauerhaft festhält).
(() => {
  const klein = matchMedia('(max-width: 719px)');

  // --- 1. Wischreihen ---
  const reihen = document.querySelectorAll(
    '.plans, .reiter-panel .features, .steps, #kontakt .features, #bibliothek .features, .reiter-panel .ausruestung'
  );

  reihen.forEach((reihe) => {
    const karten = [...reihe.children];
    if (karten.length < 2) return;

    const punkte = document.createElement('div');
    punkte.className = 'wisch-punkte';
    punkte.setAttribute('aria-hidden', 'true');
    karten.forEach(() => punkte.append(document.createElement('span')));
    reihe.after(punkte);

    let aktiv = -1;
    const markieren = () => {
      const start = reihe.getBoundingClientRect().left;
      let beste = 0;
      let abstand = Infinity;
      karten.forEach((karte, i) => {
        const d = Math.abs(karte.getBoundingClientRect().left - start);
        if (d < abstand) {
          abstand = d;
          beste = i;
        }
      });
      // Ganz am Ende steht die letzte Karte nicht links, gemeint ist aber sie
      if (reihe.scrollLeft + reihe.clientWidth >= reihe.scrollWidth - 2) beste = karten.length - 1;
      if (beste === aktiv) return;
      aktiv = beste;
      [...punkte.children].forEach((p, i) => p.classList.toggle('ist-aktiv', i === beste));
    };

    const pruefen = () => {
      punkte.hidden = reihe.scrollWidth <= reihe.clientWidth + 2;
      if (!punkte.hidden) markieren();
    };

    let rahmen = 0;
    reihe.addEventListener('scroll', () => {
      cancelAnimationFrame(rahmen);
      rahmen = requestAnimationFrame(markieren);
    }, { passive: true });
    // Reiter-Wechsel und Drehen des Handys ändern die Breite
    new ResizeObserver(pruefen).observe(reihe);
    pruefen();
  });

  // --- 2. Kopfleiste ---
  const kopf = document.querySelector('.topnav');
  if (!kopf) return;

  let zuletzt = scrollY;
  let geplant = false;
  const zeigen = () => kopf.classList.remove('ist-weg');

  const aktualisieren = () => {
    geplant = false;
    const jetzt = scrollY;
    const delta = jetzt - zuletzt;
    if (!klein.matches || jetzt < 80 || kopf.querySelector(':focus-visible')) {
      zeigen();
    } else if (delta > 6) {
      kopf.classList.add('ist-weg');
    } else if (delta < -6) {
      zeigen();
    }
    if (Math.abs(delta) > 6) zuletzt = jetzt;
  };

  addEventListener('scroll', () => {
    if (geplant) return;
    geplant = true;
    requestAnimationFrame(aktualisieren);
  }, { passive: true });
  kopf.addEventListener('focusin', zeigen);
  klein.addEventListener('change', zeigen);
})();
