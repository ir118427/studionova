// Intakeformulier in drie stappen. Antwoorden blijven staan bij teruggaan.
(function () {
  const form = document.getElementById('intakeForm');
  if (!form) return;
  const $ = id => document.getElementById(id);
  const MAIL = 'info@studionova-creative.nl';
  const MAX = 3 * 1024 * 1024; // alle uploads samen; past binnen de limiet van de server
  const WENSEN = { 'Website': 'w-website', 'Webshop': 'w-webshop', 'Logo': 'w-logo', 'Complete huisstijl': 'w-huisstijl', 'Complete Instagram-branding': 'w-instagram' };
  const PRIJSNAAM = { 'Website': 'Website', 'Webshop': 'Webshop', 'Logo': 'Logo', 'Complete Instagram-branding': 'Instagramstijl' };
  const bestanden = {}; // logoBestand en vbBestand
  let stap = 1, bezig = false, laatste = '', kenmerk = '';

  const gekozen = () => [...form.querySelectorAll('[name=dienst]:checked')].map(i => i.value);
  const radio = naam => (form.querySelector('[name=' + naam + ']:checked') || {}).value || '';
  const waarde = id => $(id).value.trim();
  const zichtbaar = el => !el.closest('[hidden]');

  function bijwerken() {
    const d = gekozen();
    $('andersVeld').hidden = !d.includes('Iets anders');
    form.querySelectorAll('[data-dienst]').forEach(b => b.hidden = !d.includes(b.dataset.dienst));
    $('andersCitaat').textContent = waarde('anders');
    $('logoUpload').hidden = !radio('logo').startsWith('Ja');
    $('adres').hidden = radio('vorm') !== 'Op locatie';
  }

  function toon(n, verplaats) {
    stap = n; bijwerken();
    form.querySelectorAll('.stap').forEach(s => s.hidden = +s.dataset.stap !== n);
    $('stapteller').textContent = 'Stap ' + n + ' van 3';
    form.querySelector('.voortgang i').style.width = (n / 3 * 100) + '%';
    $('vorige').hidden = n === 1; $('volgende').hidden = n === 3; $('verstuur').hidden = n !== 3;
    $('melding').hidden = true;
    if (verplaats) naarBoven(form.querySelector('.stap[data-stap="' + n + '"] h3'));
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }
  function naarBoven(focus) {
    window.scrollTo(0, form.getBoundingClientRect().top + window.scrollY - 90);
    focus.focus({ preventScroll: true });
  }

  function klopt(id) {
    const v = waarde(id);
    if (id === 'email') return /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(v);
    if (id === 'tel') return v.replace(/\D/g, '').length >= 8;
    return v.length > 0;
  }
  function controleer(n) {
    const s = form.querySelector('.stap[data-stap="' + n + '"]');
    let eerste = null;
    s.querySelectorAll('[data-verplicht]').forEach(inp => {
      const goed = !zichtbaar(inp) || klopt(inp.id);
      inp.closest('.veld').classList.toggle('ongeldig', !goed); inp.setAttribute('aria-invalid', !goed);
      if (!goed && !eerste) eerste = inp;
    });
    s.querySelectorAll('[data-groep]').forEach(g => {
      const goed = !zichtbaar(g) || !!g.querySelector('input:checked');
      g.classList.toggle('ongeldig', !goed);
      const i = g.querySelector('input');
      if (!goed && (!eerste || i.compareDocumentPosition(eerste) & Node.DOCUMENT_POSITION_FOLLOWING)) eerste = i;
    });
    if (eerste) { eerste.focus({ preventScroll: true }); (eerste.closest('.veld,fieldset') || eerste).scrollIntoView({ block: 'center' }); }
    return !eerste;
  }

  // uploads: grote foto's eerst verkleinen
  const lees = blob => new Promise((ok, nee) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1] || ''); r.onerror = nee; r.readAsDataURL(blob); });
  async function verklein(f) {
    if (f.size <= 900 * 1024 || !/^image\/(jpeg|png|webp|heic)$/.test(f.type)) return { naam: f.name, blob: f };
    try {
      const beeld = await createImageBitmap(f), k = Math.min(1, 1800 / Math.max(beeld.width, beeld.height));
      const c = document.createElement('canvas'); c.width = Math.round(beeld.width * k); c.height = Math.round(beeld.height * k);
      c.getContext('2d').drawImage(beeld, 0, 0, c.width, c.height);
      const soort = f.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const klein = await new Promise(ok => c.toBlob(ok, soort, .85));
      if (klein && klein.size < f.size) return { naam: f.name.replace(/\.\w+$/, '') + (soort === 'image/png' ? '.png' : '.jpg'), blob: klein };
    } catch (e) {}
    return { naam: f.name, blob: f };
  }
  let lezen = Promise.resolve();
  form.querySelectorAll('input[type=file]').forEach(inp => {
    const vak = inp.closest('.upload'), naam = vak.querySelector('.bestandsnaam'), weg = vak.querySelector('.weg'), fout = vak.querySelector('.fout');
    const leeg = () => { delete bestanden[inp.id]; inp.value = ''; naam.textContent = ''; weg.hidden = true; };
    const meld = t => { leeg(); fout.textContent = t; vak.classList.add('ongeldig'); };
    weg.addEventListener('click', () => { leeg(); vak.classList.remove('ongeldig'); });
    inp.addEventListener('change', () => {
      const f = inp.files[0]; if (!f) return;
      vak.classList.remove('ongeldig');
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      if (!inp.accept.split(',').includes('.' + ext)) return meld('Dit bestandstype kan ik niet ontvangen. Kies bijvoorbeeld een JPG, PNG of PDF.');
      naam.textContent = 'Even laden…';
      lezen = lezen.then(async () => {
        const k = await verklein(f);
        const anders = Object.entries(bestanden).reduce((s, [id, b]) => s + (id === inp.id ? 0 : b.grootte), 0);
        if (anders + k.blob.size > MAX) return meld('Dit bestand is te groot. Samen mag het 3 MB zijn. Je kunt het later ook naar ' + MAIL + ' mailen.');
        bestanden[inp.id] = { naam: k.naam, grootte: k.blob.size, inhoud: await lees(k.blob) };
        naam.textContent = k.naam; weg.hidden = false;
      }).catch(() => meld('Het bestand kon niet worden gelezen. Probeer het nog eens.'));
    });
  });

  // alleen wat bij de uiteindelijke keuzes hoort wordt meegestuurd
  function gegevens() {
    const d = gekozen(), vorm = radio('vorm'), logo = radio('logo');
    const g = { website_url: form.website_url.value, diensten: d, wensen: {} };
    d.forEach(n => { if (WENSEN[n]) g.wensen[n] = waarde(WENSEN[n]); });
    if (d.includes('Iets anders')) g.anders = waarde('anders');
    ['bedrijf', 'doet', 'vbLink', 'vbUitleg', 'voornaam', 'achternaam', 'email', 'tel'].forEach(k => g[k] = waarde(k));
    g.logo = logo; g.ai = radio('ai'); g.vorm = vorm;
    if (vorm === 'Op locatie') ['straat', 'huisnummer', 'toevoeging', 'postcode', 'plaats'].forEach(k => g[k] = waarde(k));
    g.bestanden = [];
    if (logo.startsWith('Ja') && bestanden.logoBestand) g.bestanden.push({ soort: 'logo', naam: bestanden.logoBestand.naam, inhoud: bestanden.logoBestand.inhoud });
    if (bestanden.vbBestand) g.bestanden.push({ soort: 'voorbeeld', naam: bestanden.vbBestand.naam, inhoud: bestanden.vbBestand.inhoud });
    return g;
  }

  function mislukt() {
    const m = $('melding');
    m.innerHTML = 'Het versturen is niet gelukt. Je antwoorden staan er nog. Probeer het zo nog eens, of mail me op <a href="mailto:' + MAIL + '">' + MAIL + '</a>.';
    m.hidden = false; m.scrollIntoView({ block: 'center' });
  }
  async function verstuur() {
    if (bezig) return;
    for (const n of [1, 2, 3]) { if (n !== stap) form.querySelector('.stap[data-stap="' + n + '"]').hidden = false; const ok = controleerStil(n); if (!ok && n !== stap) { toon(n, true); controleer(n); return; } if (n !== stap) form.querySelector('.stap[data-stap="' + n + '"]').hidden = true; }
    if (!controleer(stap)) return;
    bezig = true;
    const knop = $('verstuur'); knop.disabled = true; $('vorige').disabled = true; knop.textContent = 'Versturen…'; $('melding').hidden = true;
    const stop = new AbortController(), klok = setTimeout(() => stop.abort(), 30000);
    try {
      await lezen;
      const g = gegevens(), tekst = JSON.stringify(g);
      if (tekst !== laatste) { laatste = tekst; kenmerk = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
      g.kenmerk = kenmerk;
      const r = await fetch('/api/aanvraag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(g), signal: stop.signal });
      const j = r.ok ? await r.json() : null;
      if (!j || !j.ok) throw new Error('niet ontvangen');
      $('formVelden').hidden = true; $('bedankt').classList.add('toon');
      const bericht = ['Hoi, ik heb net het intakeformulier ingevuld.', 'Naam: ' + g.voornaam + ' ' + g.achternaam, 'Bedrijf: ' + g.bedrijf, 'Ik wil: ' + g.diensten.join(', '), 'Kennismaken: ' + g.vorm];
      $('waStuur').href = 'https://wa.me/31685733289?text=' + encodeURIComponent(bericht.join('\n'));
      try { sessionStorage.removeItem('sn-pakket'); sessionStorage.removeItem('sn-stijl'); } catch (e) {}
      naarBoven($('bedankt').querySelector('.dank'));
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    } catch (e) {
      bezig = false; knop.disabled = false; $('vorige').disabled = false; knop.textContent = 'Vraag mijn intake aan';
      mislukt();
    } finally { clearTimeout(klok); }
  }
  // controle van een andere stap zonder de cursor te verplaatsen
  function controleerStil(n) {
    const s = form.querySelector('.stap[data-stap="' + n + '"]');
    return [...s.querySelectorAll('[data-verplicht]')].every(i => !zichtbaar(i) || klopt(i.id)) &&
      [...s.querySelectorAll('[data-groep]')].every(g => !zichtbaar(g) || g.querySelector('input:checked'));
  }

  const vooruit = () => { if (controleer(stap)) toon(stap + 1, true); };
  $('volgende').addEventListener('click', vooruit);
  $('vorige').addEventListener('click', () => toon(stap - 1, true));
  form.addEventListener('submit', e => { e.preventDefault(); if (stap < 3) vooruit(); else verstuur(); });
  form.addEventListener('change', e => { bijwerken(); const g = e.target.closest('[data-groep]'); if (g) g.classList.remove('ongeldig'); });
  form.addEventListener('input', e => { const v = e.target.closest('.veld.ongeldig'); if (v && !v.classList.contains('upload')) { v.classList.remove('ongeldig'); e.target.removeAttribute('aria-invalid'); } });

  // keuze van een andere pagina alvast aanvinken
  try {
    const pakket = sessionStorage.getItem('sn-pakket'), stijl = sessionStorage.getItem('sn-stijl');
    const naam = { 'Logo': 'Logo', 'Website': 'Website', 'Webshop': 'Webshop', 'Instagramstijl': 'Complete Instagram-branding', 'Branding': 'Complete huisstijl', 'Canva-sjablonen': 'Iets anders' }[pakket];
    if (naam) form.querySelector('[name=dienst][value="' + naam + '"]').checked = true;
    if (pakket === 'Canva-sjablonen' && !$('anders').value) $('anders').value = 'Canva-sjablonen';
    if (stijl && !$('vbUitleg').value) $('vbUitleg').value = 'Voorkeur stijl: ' + stijl + '.';
  } catch (e) {}
  toon(1, false);

  // zwevende knoppen uit de weg zolang het formulier in beeld is
  if ('IntersectionObserver' in window) new IntersectionObserver(l => document.body.classList.toggle('in-formulier', l[l.length - 1].isIntersecting), { rootMargin: '0px 0px -40px 0px' }).observe(form);
})();
