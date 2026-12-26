// Leiste „Kostenloses Erstgespräch“ am unteren Rand (nur kleine Bildschirme, siehe styles.css).
// Sie erscheint, sobald der Einstieg aus dem Bild ist, und verschwindet im Kontaktbereich, bei den
// Preiskarten und beim Abschluss, wo ohnehin ein Buchungsbutton steht (sonst lägen zwei rote Buttons
// übereinander). Es wird nichts gespeichert oder gemessen.
//
// Zweiter Teil: Sprungleiste „Auf dieser Seite“ für lange Seiten am Handy (siehe css/mobil/20-navigation.css).
// Sie wird nur gebaut, wenn mindestens 5 Überschriften (h2 mit id) da sind und die Seite höher als drei
// Bildschirme ist. Opt-out: data-keine-sprungleiste am <main>. Kurzname: data-sprung an der h2.
// Ohne JS gibt es sie nicht, alle Links bleiben normal nutzbar.
(() => {
  const bar = document.querySelector('[data-cta-leiste]');
  const watched = document.querySelectorAll('.hero-block, .page-head, #kontakt, #los, .plans, .article-cta');
  if (!bar || !watched.length || !('IntersectionObserver' in window)) return;

  const inView = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) inView.add(entry.target);
      else inView.delete(entry.target);
    }
    bar.hidden = inView.size > 0;
  });
  watched.forEach((el) => observer.observe(el));
})();

(() => {
  try {
    const klein = matchMedia('(max-width: 719px)');
    const main = document.querySelector('main');
    if (!main || main.hasAttribute('data-keine-sprungleiste')) return;
    // Landingpage: keine Sprungleiste (Plan A2), auch falls das Attribut dort fehlt
    if (/\/personal-training\/?(index\.html)?$/.test(location.pathname)) return;
    let gebaut = false;

    const bauen = () => {
      if (gebaut || !klein.matches) return;
      const ziele = [...main.querySelectorAll('h2[id]')].filter((h) => h.textContent.trim() && h.getClientRects().length);
      if (ziele.length < 5 || document.documentElement.scrollHeight < innerHeight * 3) return;
      gebaut = true;

      const nav = document.createElement('nav');
      nav.className = 'sprung ist-oben';
      nav.setAttribute('aria-label', 'Auf dieser Seite');
      const liste = document.createElement('ul');
      const links = ziele.map((h) => {
        const name = (h.dataset.sprung || h.textContent).trim().replace(/\s+/g, ' ');
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = `#${h.id}`;
        a.textContent = name;
        a.title = name;
        li.append(a);
        liste.append(li);
        return a;
      });
      const hoch = document.createElement('button');
      hoch.type = 'button';
      hoch.setAttribute('aria-label', 'Nach oben');
      hoch.textContent = '↑';
      hoch.addEventListener('click', () => scrollTo({ top: 0 }));
      nav.append(liste, hoch);
      (document.querySelector('.topnav') || main).after(nav);

      let aktiv = null;
      let geplant = false;
      const pruefen = () => {
        geplant = false;
        // Ganz oben braucht es die Leiste nicht (dort steht der Kopf), sie kommt erst nach etwas Lesen
        nav.classList.toggle('ist-oben', scrollY < 240);
        let treffer = null;
        ziele.forEach((h, i) => {
          if (h.getBoundingClientRect().top <= 140) treffer = links[i];
        });
        if (treffer === aktiv) return;
        if (aktiv) aktiv.removeAttribute('aria-current');
        if (treffer) {
          treffer.setAttribute('aria-current', 'true');
          // nur die Reihe verschieben, nicht die ganze Seite
          const l = treffer.parentElement;
          liste.scrollTo({ left: l.offsetLeft - (liste.clientWidth - l.offsetWidth) / 2, behavior: 'auto' });
        }
        aktiv = treffer;
      };
      addEventListener('scroll', () => {
        if (!geplant) {
          geplant = true;
          requestAnimationFrame(pruefen);
        }
      }, { passive: true });
      pruefen();
    };

    // Seite ist beim Laden evtl. noch nicht fertig gesetzt (Bilder, Schrift)
    if (document.readyState === 'complete') bauen();
    else addEventListener('load', bauen);
    klein.addEventListener('change', bauen);
  } catch (e) {
    /* Die Buchungsleiste oben darf nie darunter leiden */
  }
})();
