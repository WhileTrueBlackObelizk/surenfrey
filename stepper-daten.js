// Kurz-Abfrage (Stepper): nur Daten. Alle Texte, URLs und Platzhalter an einer Stelle.
// Die Logik steht in stepper.js. Texte laut docs/umbau-2026-12/MASTERPROMPT.md, Abschnitt 7.
// Gedankenstriche, die nur Satzzeichen waren, sind durch Komma, Doppelpunkt oder Punkt ersetzt.

// ---------------------------------------------------------------------------
// URLs und Platzhalter (hier ändern, nirgends sonst)
// ---------------------------------------------------------------------------

// Terminseite für das kostenlose Erstgespräch (Google Kalender). Suren bestätigt in F5, dass sie gültig bleibt.
export const KALENDER_URL_ERSTGESPRAECH = 'https://calendar.app.google/o5Fur34rWRrZEidT8';

// Terminseiten für das Meeting per Google Meet. F5 (3.12.2026): Firmen und Vereine nutzen dieselbe
// Terminseite wie das Erstgespräch. Steht hier null, fällt der Termin-Button auf die Erstgespräch-URL
// bzw. ein mailto: an MAIL zurück (siehe zielUrl() in stepper.js). Eigene Seite: hier die URL eintragen.
export const KALENDER_URL_FIRMEN = KALENDER_URL_ERSTGESPRAECH; // F5: dieselbe Terminseite wie das Erstgespräch
export const KALENDER_URL_VEREINE = KALENDER_URL_ERSTGESPRAECH; // F5: dieselbe Terminseite wie das Erstgespräch

// Werte laut Surens Entscheidung F5 (Zusatzfeld legt Suren bei Google an).
export const DAUER_FIRMEN_MEET = '30 Minuten';
export const DAUER_VEREINE_MEET = '30 Minuten';

export const MAIL = 'info@surenfrey.de';
export const TELEFON_ANZEIGE = '0176 41734117';
export const TELEFON_HREF = 'tel:+4917641734117';
export const WHATSAPP_NUMMER = '4917641734117'; // internationales Format ohne +

// Wie die Antworten zu Suren kommen. 'mailto' überträgt nichts von der Website (Surens Wahl 3.12.2026: ohne Kopieren).
// 'apps-script' ist vorbereitet, aber nicht gebaut und bleibt aus (nur nach Freigabe, F6 V3).
export const ZUSTELLUNG = ['mailto'];
export const APPS_SCRIPT_URL = null; // [APPS-SCRIPT-URL]

// ---------------------------------------------------------------------------
// Texte, die in allen Abläufen gleich sind (Abschnitt 7.4)
// ---------------------------------------------------------------------------

export const TEXTE = {
  zurueck: 'Zurück',
  schliessen: 'Abfrage schließen',
  schritt: (x, y) => `Schritt ${x} von ${y}`,
  fertig: 'Fertig',
  direktZumKalender: 'Ohne Fragen direkt zum Kalender',
  direktSub: 'Termin sofort selbst aussuchen',
  neuerTab: ' (öffnet in neuem Tab)',
  mailSchicken: 'Per E-Mail schicken',
  whatsapp: 'Per WhatsApp schreiben',
  whatsappSr: ' (öffnet WhatsApp)',
  nachTerminKlick: 'Der Kalender hat sich in einem neuen Tab geöffnet. Hat das nicht geklappt?',
  nachTerminLink: 'Hier geht’s direkt zum Kalender',
  fensterSchliessen: 'Fenster schließen',
  datenhinweis: 'Deine Angaben bleiben in deinem Browser, bis du sie mir selbst per E-Mail schickst.',
};

const DATENSCHUTZ_HREF = '/datenschutz/#kurz-abfragen';

// ---------------------------------------------------------------------------
// Die drei Abläufe
// ---------------------------------------------------------------------------
// schritte: Frage-Schritte mit Antwortkarten. Das letzte Element der Schrittzahl ist der Kontaktschritt.
// option.weiter: wechselt in einen anderen Ablauf (Verzweigung). Zurück führt wieder hierher.

export const ABLAEUFE = {
  erstgespraech: {
    titel: 'Kurz vorab, dann suchst du dir einen Termin aus',
    unterzeile: '3 kurze Fragen · dauert unter einer Minute · kostenlos und unverbindlich',
    direktLink: true, // Link „Ohne Fragen direkt zum Kalender“ unter Schritt 1
    url: () => KALENDER_URL_ERSTGESPRAECH,
    schritte: [
      {
        key: 'wobei',
        label: 'Wobei',
        mailLabel: 'Wobei',
        frage: 'Wobei kann ich dir helfen?',
        hinweis: 'Wähl, was am besten passt. Du kannst es im Gespräch noch ändern.',
        optionen: [
          { wert: 'online', titel: 'Online-Coaching', sub: 'Training und Ernährung, ab 69 € im Monat' },
          { wert: 'vor-ort', titel: 'Training vor Ort', sub: 'Im Landkreis Ludwigsburg' },
          { wert: 'firma', titel: 'Für meine Firma', sub: 'Workshop, Bewegte Pause, Coaching fürs Team', weiter: 'firmen' },
          { wert: 'verein', titel: 'Für unseren Verein', sub: 'Athletiktraining für die Mannschaft', weiter: 'vereine' },
          { wert: 'offen', titel: 'Weiß ich noch nicht', sub: 'Das finden wir im Gespräch heraus' },
        ],
      },
      {
        key: 'lage',
        label: 'Deine Lage',
        mailLabel: 'Meine Lage',
        frage: 'Was beschreibt deine Lage gerade am besten?',
        hinweis: 'Eine Antwort reicht. Gesundheitliche Details besprechen wir lieber persönlich.',
        optionen: [
          { wert: 'zeit', titel: 'Kaum Zeit', sub: 'Mein Kalender ist voll' },
          { wert: 'reisen', titel: 'Viel unterwegs', sub: 'Oft auf Geschäftsreise' },
          { wert: 'neustart', titel: 'Neustart', sub: 'Ich bin gerade gar nicht fit' },
          { wert: 'durchhalten', titel: 'Dranbleiben', sub: 'Schon oft angefangen und wieder aufgehört' },
          { wert: 'ernaehrung', titel: 'Ernährung', sub: 'Essen passt nicht zu meinem Arbeitsalltag' },
          { wert: 'anderes', titel: 'Etwas anderes', sub: 'Erzähle ich im Gespräch' },
        ],
      },
    ],
    kontakt: {
      frage: 'Wie erreiche ich dich?',
      hinweis: `Damit ich dein Gespräch vorbereiten kann. ${TEXTE.datenhinweis}`,
      anredeFeld: 'vorname', // „Danke, [Vorname]!“
      felder: [
        { name: 'vorname', label: 'Vorname', pflicht: true, typ: 'text', autocomplete: 'given-name', fehler: 'Bitte trag deinen Vornamen ein.' },
        { name: 'email', label: 'E-Mail', pflicht: true, typ: 'email', autocomplete: 'email', inputmode: 'email', fehler: 'Bitte trag deine E-Mail-Adresse ein.', fehlerFormat: 'Diese E-Mail-Adresse sieht unvollständig aus. Bitte prüf sie noch einmal.' },
        { name: 'telefon', label: 'Telefon', pflicht: false, typ: 'tel', autocomplete: 'tel', inputmode: 'tel', hilfe: 'Nur wenn ich dich auch anrufen darf.' },
      ],
      checkbox: {
        vor: 'Ich habe die ',
        linkText: 'Datenschutzhinweise',
        href: DATENSCHUTZ_HREF,
        nach: ' gelesen. Mir ist klar, dass die Terminbuchung bei Google Kalender stattfindet.',
        fehler: 'Bitte bestätige die Datenschutzhinweise, damit es weitergeht.',
      },
      button: 'Weiter zum Termin',
    },
    abschluss: {
      titel: 'Danke, {name}! Jetzt fehlt nur noch dein Termin.',
      text: () => 'Im nächsten Schritt öffnet sich mein Google Kalender. Such dir dort einen freien Termin aus: 30 Minuten per Video, Montag bis Freitag, 9 bis 18 Uhr.',
      terminButton: 'Termin auswählen',
      terminSr: ' (öffnet Google Kalender in neuem Tab)',
      mailFallback: null, // kein „Lieber per E-Mail ohne Termin“ im Erstgespräch
    },
    mail: {
      betreff: 'Erstgespräch: Kurz-Abfrage',
      anfang: 'ich interessiere mich für ein kostenloses Erstgespräch.',
      whatsapp: 'Hallo Suren, ich interessiere mich für ein kostenloses Erstgespräch.',
      grussFeld: 'vorname',
    },
  },

  firmen: {
    titel: 'Kurz vorab, dann buchen wir ein Meeting',
    unterzeile: '4 kurze Schritte · danach suchst du einen Termin per Google Meet aus',
    direktLink: false,
    url: () => KALENDER_URL_FIRMEN,
    schritte: [
      {
        key: 'angebot',
        label: 'Was',
        mailLabel: 'Was',
        frage: 'Was sucht ihr?',
        hinweis: 'Mehr Details klären wir im Meeting.',
        optionen: [
          { wert: 'workshop', titel: 'Workshop „Fit am Schreibtisch“', sub: '90 Minuten, bis 20 Personen, 450 €' },
          { wert: 'bewegte-pause', titel: 'Bewegte Pause im Team', sub: '30 Minuten, 79 € je Termin oder 10er-Block 690 €' },
          { wert: 'team-coaching', titel: 'Coaching für Mitarbeitende', sub: 'Online-Pakete mit Rechnung an die Firma' },
          { wert: 'zuschuss', titel: 'Arbeitgeber-Zuschuss klären', sub: 'Wie eure Firma bis 50 € im Monat beisteuern kann' },
          { wert: 'offen', titel: 'Noch offen', sub: 'Wir überlegen noch' },
        ],
      },
      {
        key: 'groesse',
        label: 'Personen',
        mailLabel: 'Personen',
        frage: 'Wie viele Personen machen ungefähr mit?',
        hinweis: '',
        optionen: [
          { wert: '1-4', titel: '1 bis 4', sub: 'kleines Team' },
          { wert: '5-20', titel: '5 bis 20', sub: 'ab 5 Personen 10 % Rabatt beim Coaching' },
          { wert: 'ueber-20', titel: 'Mehr als 20', sub: 'z. B. mehrere Gruppen' },
          { wert: 'unklar', titel: 'Wissen wir noch nicht', sub: '' },
        ],
      },
      {
        key: 'ort',
        label: 'Ort',
        mailLabel: 'Ort',
        frage: 'Wo soll es stattfinden?',
        hinweis: '',
        optionen: [
          { wert: 'buero', titel: 'Bei uns im Büro', sub: 'im Raum Ludwigsburg' },
          { wert: 'video', titel: 'Per Video', sub: 'ortsunabhängig' },
          { wert: 'beides', titel: 'Beides denkbar', sub: '' },
          { wert: 'unklar', titel: 'Noch offen', sub: '' },
        ],
      },
    ],
    kontakt: {
      frage: 'Wer ist eure Ansprechperson?',
      hinweis: `Bitte keine Gesundheitsdaten von Mitarbeitenden angeben. ${TEXTE.datenhinweis}`,
      anredeFeld: 'name',
      felder: [
        { name: 'name', label: 'Name', pflicht: true, typ: 'text', autocomplete: 'name', fehler: 'Bitte trag deinen Namen ein.' },
        { name: 'organisation', label: 'Firma', pflicht: true, typ: 'text', autocomplete: 'organization', fehler: 'Bitte trag den Namen eurer Firma ein.' },
        { name: 'email', label: 'E-Mail', pflicht: true, typ: 'email', autocomplete: 'email', inputmode: 'email', fehler: 'Bitte trag deine E-Mail-Adresse ein.', fehlerFormat: 'Diese E-Mail-Adresse sieht unvollständig aus. Bitte prüf sie noch einmal.' },
        { name: 'telefon', label: 'Telefon', pflicht: false, typ: 'tel', autocomplete: 'tel', inputmode: 'tel', hilfe: 'Nur wenn ich dich auch anrufen darf.' },
      ],
      checkbox: {
        vor: 'Ich habe die ',
        linkText: 'Datenschutzhinweise',
        href: DATENSCHUTZ_HREF,
        nach: ' gelesen. Mir ist klar, dass die Terminbuchung bei Google Kalender und das Meeting per Google Meet stattfinden.',
        fehler: 'Bitte bestätige die Datenschutzhinweise, damit es weitergeht.',
      },
      button: 'Weiter zum Meeting-Termin',
    },
    abschluss: {
      titel: 'Danke, {name}! Such dir jetzt einen Termin für unser Meeting aus.',
      text: () => `Das Meeting findet per Google Meet statt und dauert ${DAUER_FIRMEN_MEET}. Danach schicke ich euch ein Angebot.`,
      terminButton: 'Meeting-Termin auswählen',
      terminSr: ' (öffnet Google Kalender in neuem Tab)',
      mailFallback: { text: 'Lieber per E-Mail ohne Termin', betreff: 'Anfrage Firmenangebot' },
    },
    mail: {
      betreff: 'Anfrage Firmenangebot: Kurz-Abfrage',
      anfang: 'wir möchten ein Meeting zu einem Angebot für unsere Firma vereinbaren.',
      whatsapp: 'Hallo Suren, wir interessieren uns für ein Angebot für unsere Firma.',
      grussFeld: 'name',
    },
  },

  vereine: {
    titel: 'Kurz vorab, dann buchen wir ein Meeting',
    unterzeile: '4 kurze Schritte · danach suchst du einen Termin per Google Meet aus',
    direktLink: false,
    url: () => KALENDER_URL_VEREINE,
    schritte: [
      {
        key: 'angebot',
        label: 'Was',
        mailLabel: 'Was',
        frage: 'Was braucht eure Mannschaft?',
        hinweis: '',
        optionen: [
          { wert: 'vorbereitung', titel: 'Vorbereitungsblock', sub: '6 oder 8 Einheiten à 75 Minuten' },
          { wert: 'saison', titel: 'Saisonbegleitung', sub: 'eine Athletikeinheit pro Woche' },
          { wert: 'drill-workshop', titel: 'Drill-Workshop fürs Trainerteam', sub: 'zwei Stunden auf dem Platz' },
          { wert: 'offen', titel: 'Noch offen', sub: 'Wir überlegen noch' },
        ],
      },
      {
        key: 'zielgruppe',
        label: 'Wer trainiert',
        mailLabel: 'Wer trainiert',
        frage: 'Für wen ist das Training?',
        hinweis: '',
        optionen: [
          { wert: 'aktive', titel: 'Aktive Mannschaft', sub: 'Erwachsene' },
          { wert: 'jugend', titel: 'Jugendmannschaft', sub: 'z. B. bei der Saisonbegleitung' },
          { wert: 'trainerteam', titel: 'Unser Trainerteam', sub: 'für den Drill-Workshop' },
          { wert: 'mehrere', titel: 'Mehrere Mannschaften', sub: 'Preise gelten pro Mannschaft' },
        ],
      },
      {
        key: 'zeitraum',
        label: 'Zeitraum',
        mailLabel: 'Zeitraum',
        frage: 'Wann soll es losgehen?',
        hinweis: '',
        optionen: [
          { wert: 'sommer', titel: 'Sommervorbereitung', sub: '' },
          { wert: 'winter', titel: 'Wintervorbereitung', sub: '' },
          { wert: 'saison', titel: 'Während der Saison', sub: '' },
          { wert: 'offen', titel: 'Noch offen', sub: '' },
        ],
      },
    ],
    kontakt: {
      frage: 'Wer ist eure Ansprechperson?',
      hinweis: `Bitte keine Daten von Spielerinnen und Spielern angeben. ${TEXTE.datenhinweis}`,
      anredeFeld: 'name',
      felder: [
        { name: 'name', label: 'Name', pflicht: true, typ: 'text', autocomplete: 'name', fehler: 'Bitte trag deinen Namen ein.' },
        { name: 'organisation', label: 'Verein', pflicht: true, typ: 'text', autocomplete: 'organization', fehler: 'Bitte trag den Namen eures Vereins ein.' },
        { name: 'email', label: 'E-Mail', pflicht: true, typ: 'email', autocomplete: 'email', inputmode: 'email', fehler: 'Bitte trag deine E-Mail-Adresse ein.', fehlerFormat: 'Diese E-Mail-Adresse sieht unvollständig aus. Bitte prüf sie noch einmal.' },
        { name: 'telefon', label: 'Telefon', pflicht: false, typ: 'tel', autocomplete: 'tel', inputmode: 'tel', hilfe: 'Nur wenn ich dich auch anrufen darf.' },
      ],
      checkbox: {
        vor: 'Ich habe die ',
        linkText: 'Datenschutzhinweise',
        href: DATENSCHUTZ_HREF,
        nach: ' gelesen. Mir ist klar, dass die Terminbuchung bei Google Kalender und das Meeting per Google Meet stattfinden.',
        fehler: 'Bitte bestätige die Datenschutzhinweise, damit es weitergeht.',
      },
      button: 'Weiter zum Meeting-Termin',
    },
    abschluss: {
      titel: 'Danke, {name}! Such dir jetzt einen Termin für unser Meeting aus.',
      text: () => `Das Meeting findet per Google Meet statt und dauert ${DAUER_VEREINE_MEET}. Danach schicke ich euch ein Angebot.`,
      terminButton: 'Meeting-Termin auswählen',
      terminSr: ' (öffnet Google Kalender in neuem Tab)',
      mailFallback: { text: 'Lieber per E-Mail ohne Termin', betreff: 'Anfrage Vereinsangebot' },
    },
    mail: {
      betreff: 'Anfrage Vereinsangebot: Kurz-Abfrage',
      anfang: 'wir möchten ein Meeting zu einem Angebot für unseren Verein vereinbaren.',
      whatsapp: 'Hallo Suren, wir interessieren uns für ein Angebot für unseren Verein.',
      grussFeld: 'name',
    },
  },
};
