/* Intro der Landingpage /personal-training/ (ca. 2,5 s). Ohne Cookies, ohne Speicher.
   Die Animation selbst läuft in CSS; dieses Skript baut nur das Band und regelt Überspringen. */
(function () {
  var intro = document.getElementById("intro");
  var band = document.getElementById("intro-band");
  var skip = document.getElementById("intro-skip");
  if (!intro) return;

  function ende() {
    intro.hidden = true;
    if (band) band.hidden = true;
    if (skip) skip.hidden = true;
    document.documentElement.classList.remove("intro-laeuft");
  }

  var innen = false;
  try {
    var r = document.referrer && new URL(document.referrer);
    /* Aus der Startseite (Hantel-Feld) soll das Intro laufen, aus allen anderen eigenen Seiten nicht. */
    innen = !!r && r.origin === location.origin && !/^\/(index\.html)?$/.test(r.pathname);
  } catch (e) {}
  var reduziert = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (innen || location.hash || reduziert) { ende(); return; }

  /* Seidenband: Linien zwischen zwei Schwüngen, an den Knoten laufen sie zusammen */
  function linien(id, anzahl, breite, deckkraft) {
    var g = document.getElementById(id);
    if (!g) return;
    var html = "";
    for (var i = 0; i < anzahl; i++) {
      var f = (i / (anzahl - 1)) * 2 - 1;
      var d = "";
      for (var x = -300; x <= 1500; x += 20) {
        var mitte = 360 + 85 * Math.sin(x * 0.0046 + 0.9) + 30 * Math.sin(x * 0.011 + 2);
        var w = breite * Math.sin(x * 0.0072 + 0.4);
        d += (x === -300 ? "M" : "L") + x + " " + (mitte + w * f).toFixed(1) + " ";
      }
      html += '<path d="' + d + '" stroke-opacity="' + deckkraft + '"/>';
    }
    g.innerHTML = html;
  }
  linien("intro-silk", 34, 120, 0.55);
  linien("intro-silk-glow", 10, 120, 0.8);

  document.documentElement.classList.add("intro-laeuft");
  var timer = window.setTimeout(ende, 2850);
  if (skip) {
    skip.addEventListener("click", function (e) {
      e.preventDefault();
      window.clearTimeout(timer);
      ende();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { window.clearTimeout(timer); ende(); }
  });
})();
