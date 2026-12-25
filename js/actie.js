// Lanceringsactie: 1 maand vanaf de openingsdag. Daarna verdwijnen balk, pop-up en korting vanzelf.
(function () {
  const OPENING = null; // vul bij de opening de dag in, bijvoorbeeld '2027-01-24'
  let einde = null, tot = '';
  if (OPENING) {
    const [j, m, d] = OPENING.split('-').map(Number);
    einde = new Date(j, m, d, 23, 59, 59);
    tot = einde.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  window.ACTIE_LOOPT = !einde || Date.now() <= einde.getTime();
  if (!window.ACTIE_LOOPT) { document.querySelectorAll('.actie').forEach(a => { a.hidden = true; }); return; }
  if (tot) document.querySelectorAll('.actietot').forEach(e => { e.textContent = 't/m ' + tot; });
  if (document.body.dataset.pagina !== 'home' && !/^\/(index(\.html)?)?$/.test(location.pathname)) return;
  let gezien = false;
  try { gezien = !!sessionStorage.getItem('sn-actie'); } catch (e) {}
  if (gezien || !window.HTMLDialogElement) return;
  const d = document.createElement('dialog');
  d.className = 'actiepop';
  d.setAttribute('aria-labelledby', 'actiepop-titel');
  d.innerHTML = '<div class="actieglas"><button type="button" class="actiesluit" aria-label="Sluiten">&times;</button>' +
    '<p class="actiegroot">15% <span>korting</span></p><h2 id="actiepop-titel">Onze nieuwe website is live!</h2>' +
    '<p>Dat vieren we graag met jou. Laat je een logo, website of ander ontwerp door Studio Nova maken? Dan krijg je 15% korting op jouw project.</p>' +
    '<p class="actiedatum">Geldig tot en met ' + (tot || 'een maand na de opening') + '.</p>' +
    '<a class="btn" href="contact.html#intake">Vraag mijn korting aan</a></div>';
  document.body.appendChild(d);
  const sluit = () => d.close();
  d.querySelector('.actiesluit').addEventListener('click', sluit);
  d.addEventListener('click', e => { if (e.target === d) sluit(); });
  setTimeout(() => { d.showModal(); try { sessionStorage.setItem('sn-actie', '1'); } catch (e) {} }, 4200);
})();
