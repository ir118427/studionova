// Lanceringsactie: 1 maand vanaf livegang. Daarna verdwijnen balk, pop-up en korting vanzelf.
(function () {
  const EINDE = new Date('2027-01-25T23:59:59+01:00');
  window.ACTIE_LOOPT = Date.now() <= EINDE.getTime();
  if (!window.ACTIE_LOOPT) { document.querySelectorAll('.actie').forEach(a => { a.hidden = true; }); return; }
  if (document.body.dataset.pagina !== 'home' && !/^\/(index(\.html)?)?$/.test(location.pathname)) return;
  let gezien = false;
  try { gezien = !!sessionStorage.getItem('sn-actie'); } catch (e) {}
  if (gezien || !window.HTMLDialogElement) return;
  const d = document.createElement('dialog');
  d.className = 'actiepop';
  d.setAttribute('aria-labelledby', 'actiepop-titel');
  d.innerHTML = '<div class="actieglas"><button type="button" class="actiesluit" aria-label="Sluiten">&times;</button>' +
    '<p class="actiegroot">15%</p><h2 id="actiepop-titel">We vieren onze nieuwe website</h2>' +
    '<p>Vier de lancering mee: 15% korting op een nieuw logo, website of iets anders.</p>' +
    '<p class="actiedatum">Geldig t/m 25 januari 2027. De korting geldt voor elke volledige opdracht, zodra de offerte is getekend en de aanbetaling is gedaan. De volledige 15% gaat in één keer van de aanbetaling af.</p>' +
    '<a class="btn" href="contact.html#intake">Vraag je offerte aan</a></div>';
  document.body.appendChild(d);
  const sluit = () => d.close();
  d.querySelector('.actiesluit').addEventListener('click', sluit);
  d.addEventListener('click', e => { if (e.target === d) sluit(); });
  setTimeout(() => { d.showModal(); try { sessionStorage.setItem('sn-actie', '1'); } catch (e) {} }, 4200);
})();
