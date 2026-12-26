// Kleine Handy-Helfer für Angebots- und Fragenseiten (nur wirksam, wo es die Attribute gibt). Nichts wird gespeichert.
// 1. [data-mehr]: Ein Satzrest am Handy hinter „Mehr lesen“. Ohne JavaScript und am Computer steht der ganze Text da.
// 2. details[data-mobil-zu]: Am Handy zu, am Computer und ohne JavaScript offen.
// 3. Ein Anker in der Adresse (#frage) öffnet die Frage oder das Feld, in dem das Ziel steckt (kein Browser tut das von selbst).
(() => {
  const klein = matchMedia('(max-width: 719px)');

  // Ein Knopf je Absatz steuert alle Satzreste darin
  const mehr = [...new Set([...document.querySelectorAll('[data-mehr]')].map((r) => r.closest('p')))].map((absatz, i) => {
    const reste = [...absatz.querySelectorAll('[data-mehr]')];
    reste.forEach((rest, k) => (rest.id ||= `mehr-${i}-${k}`));
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.className = 'm-mehr-btn';
    knopf.setAttribute('aria-controls', reste.map((rest) => rest.id).join(' '));
    knopf.setAttribute('aria-expanded', 'false');
    const text = reste[0].dataset.mehr || 'Mehr lesen';
    knopf.textContent = text;
    knopf.addEventListener('click', () => {
      const auf = knopf.getAttribute('aria-expanded') !== 'true';
      knopf.setAttribute('aria-expanded', String(auf));
      knopf.textContent = auf ? 'Weniger anzeigen' : text;
      reste.forEach((rest) => (rest.hidden = !auf));
    });
    absatz.append(' ', knopf);
    return { reste, knopf };
  });

  const anpassen = () => {
    mehr.forEach(({ reste, knopf }) => {
      const zu = klein.matches && knopf.getAttribute('aria-expanded') !== 'true';
      reste.forEach((rest) => (rest.hidden = zu));
      knopf.hidden = !klein.matches;
    });
    document.querySelectorAll('details[data-mobil-zu]').forEach((d) => {
      d.open = !klein.matches;
    });
  };
  anpassen();
  klein.addEventListener('change', anpassen);

  const oeffnen = () => {
    const ziel = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!ziel) return;
    let geaendert = false;
    for (let d = ziel.closest('details'); d; d = d.parentElement?.closest('details')) {
      if (!d.open) {
        d.open = true;
        geaendert = true;
      }
    }
    const rest = ziel.closest('[data-mehr]');
    const eintrag = rest && mehr.find((m) => m.reste.includes(rest));
    if (eintrag && rest.hidden) {
      eintrag.knopf.click();
      geaendert = true;
    }
    if (geaendert) ziel.scrollIntoView();
  };
  oeffnen();
  addEventListener('hashchange', oeffnen);
})();

// Umschalter zwischen Bereichen (z. B. Firmen und Vereine) nach dem ARIA-Muster „Tabs“.
// Ohne JavaScript stehen alle Bereiche untereinander. Pfeiltasten, Pos1 und Ende wechseln den Reiter.
// Ein Anker in der Adresse (#vereine) öffnet den passenden Bereich. Es wird nichts gespeichert.
(() => {
  document.querySelectorAll('[data-tabs]').forEach((root, n) => {
    const panels = [...root.querySelectorAll(':scope > [data-tab-label]')];
    if (panels.length < 2) return;

    const list = document.createElement('div');
    list.className = 'tab-leiste';
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', root.closest('section')?.querySelector('h2')?.textContent ?? 'Bereiche');

    const tabs = panels.map((panel, i) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.id = `tab-${n}-${i}`;
      tab.textContent = panel.dataset.tabLabel;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;
      list.append(tab);
      return tab;
    });
    root.prepend(list);
    root.classList.add('tabs-aktiv');

    const select = (index, focus) => {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[i].hidden = !active;
      });
      root.dataset.aktiv = panels[index].id; // für den Farbton je Reiter
      if (focus) tabs[index].focus({ preventScroll: true });
      zeigen(tabs[index]);
    };

    // Ist die Leiste eine Wischleiste, rollt der aktive Reiter ins Bild. Nur die Leiste bewegt sich, nicht die Seite.
    // Ohne Animation: Eine unterbrochene sanfte Bewegung ließ den Reiter sonst halb am Rand stehen.
    const zeigen = (tab) => {
      if (list.scrollWidth <= list.clientWidth) return;
      const versatz = tab.getBoundingClientRect().left - list.getBoundingClientRect().left;
      list.scrollLeft += versatz - (list.clientWidth - tab.offsetWidth) / 2;
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i, false));
      tab.addEventListener('keydown', (event) => {
        const last = tabs.length - 1;
        const next = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        select(next, true);
      });
    });

    const fromHash = () => {
      const index = panels.findIndex((panel) => `#${panel.id}` === location.hash);
      if (index >= 0) {
        select(index, false);
        root.scrollIntoView();
      }
      return index;
    };
    if (fromHash() < 0) select(0, false);
    addEventListener('hashchange', fromHash);
  });
})();
