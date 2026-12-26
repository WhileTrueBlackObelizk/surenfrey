// Kurzes Kontaktformular auf /personal-training/.
// Ohne Worker-URL (data-endpoint leer) öffnet Absenden eine vorbereitete E-Mail.
// Mit Worker-URL gehen die Angaben per fetch an den Cloudflare Worker.
// Es wird nichts im Browser gespeichert.

(() => {
  const form = document.querySelector('[data-kontakt]');
  const block = document.querySelector('[data-kontakt-block]');
  if (!form || !block) return;

  block.hidden = false;
  const fallback = document.querySelector('[data-kontakt-fallback]');
  if (fallback) fallback.textContent = 'Oder direkt:';

  const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_OK = /^[+0-9()[\]\s./-]{6,40}$/;
  const status = form.querySelector('[data-kontakt-status]');
  const erfolg = form.querySelector('[data-kontakt-erfolg]');
  const submit = form.querySelector('[type="submit"]');
  const endpoint = (form.dataset.endpoint || '').trim();

  function feld(name) {
    return form.elements[name];
  }

  function setError(input, text) {
    const wrap = input.closest('[data-feld]');
    wrap?.querySelector('.form-error')?.remove();
    const desc = (input.getAttribute('aria-describedby') || '')
      .split(' ')
      .filter((id) => id && !id.endsWith('-fehler'));
    if (!text) {
      input.removeAttribute('aria-invalid');
      if (desc.length) input.setAttribute('aria-describedby', desc.join(' '));
      else input.removeAttribute('aria-describedby');
      return;
    }
    const errId = `${input.id}-fehler`;
    const p = document.createElement('p');
    p.className = 'form-error';
    p.id = errId;
    p.setAttribute('role', 'alert');
    p.textContent = text;
    wrap?.append(p);
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', [...desc, errId].join(' '));
  }

  function werte() {
    return {
      name: feld('name').value.trim(),
      email: feld('email').value.trim(),
      telefon: feld('telefon').value.trim(),
      nachricht: feld('nachricht').value.trim(),
      datenschutz: feld('datenschutz').checked,
      website: feld('website').value.trim(),
    };
  }

  function pruefen(data) {
    let first = null;
    const mark = (input, text) => {
      setError(input, text);
      if (text && !first) first = input;
    };
    mark(feld('name'), data.name.length < 2 ? 'Bitte trag deinen Namen ein.' : '');
    mark(feld('email'), EMAIL_OK.test(data.email) ? '' : 'Bitte trag eine gültige E-Mail-Adresse ein.');
    mark(feld('telefon'), data.telefon && !PHONE_OK.test(data.telefon) ? 'Die Telefonnummer sieht unvollständig aus.' : '');
    mark(feld('nachricht'), data.nachricht.length < 8 ? 'Bitte schreib kurz, worum es geht.' : '');
    mark(feld('datenschutz'), data.datenschutz ? '' : 'Bitte bestätige den Datenschutzhinweis.');
    if (first) first.focus({ preventScroll: false });
    return !first;
  }

  function mailtoUrl(data) {
    const zeilen = [
      `Name: ${data.name}`,
      `E-Mail: ${data.email}`,
      data.telefon ? `Telefon: ${data.telefon}` : '',
      '',
      data.nachricht,
    ].filter((line, i, arr) => line !== '' || arr[i - 1] !== '');
    const body = zeilen.join('\n').slice(0, 1800);
    return `mailto:info@surenfrey.de?subject=${encodeURIComponent('Anfrage Personal Training')}&body=${encodeURIComponent(body)}`;
  }

  function zeigen(el, text, sichtbar) {
    if (!el) return;
    el.textContent = text;
    el.hidden = !sichtbar;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    zeigen(status, '', false);
    const data = werte();
    if (data.website) return;
    if (!pruefen(data)) return;

    if (!endpoint) {
      window.location.href = mailtoUrl(data);
      zeigen(status, 'Dein E-Mail-Programm öffnet sich mit der vorbereiteten Nachricht. Bitte schick sie dort ab.', true);
      return;
    }

    submit.disabled = true;
    zeigen(status, 'Wird gesendet…', true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.ok) {
        throw new Error(body.error || 'send_failed');
      }
      form.hidden = true;
      const lead = block.querySelector('.section-lead');
      if (lead) lead.hidden = true;
      if (erfolg) {
        erfolg.hidden = false;
        erfolg.focus();
      }
    } catch {
      zeigen(
        status,
        'Senden hat gerade nicht geklappt. Du kannst es noch einmal versuchen oder mir direkt per E-Mail schreiben.',
        true,
      );
    } finally {
      submit.disabled = false;
    }
  });
})();
