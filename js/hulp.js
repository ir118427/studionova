/* Keuzehulp: geeft antwoord en blijft als rond knopje in beeld */
(() => {
  const blok = document.querySelector('.hulp'); if (!blok) return;
  const rust = matchMedia('(prefers-reduced-motion: reduce)').matches, zin = blok.querySelector('.hulpzin');

  const knoppen = [...blok.querySelectorAll('button[data-zeg]')];
  knoppen.forEach(k => { k.setAttribute('aria-pressed', 'false'); k.addEventListener('click', () => {
    knoppen.forEach(a => a.setAttribute('aria-pressed', a === k));
    zin.textContent = k.dataset.zeg;
    if (k.dataset.naar) { const a = document.createElement('a'); a.href = k.dataset.naar; a.textContent = k.dataset.link; zin.append(' ', a); }
  }); });

  const rond = document.createElement('button');
  rond.type = 'button'; rond.className = 'hulpknop'; rond.setAttribute('aria-label', 'Terug naar de hulp'); document.body.append(rond);
  rond.addEventListener('click', () => { blok.scrollIntoView({ behavior: rust ? 'auto' : 'smooth', block: 'center' }); const d = blok.querySelector('.keuzes > *'); d.focus({ preventScroll: true }); });
  const voet = document.querySelector('footer'); let voorbij = false, onder = false;
  const kijk = () => rond.classList.toggle('er', voorbij && !onder);
  new IntersectionObserver(([e]) => { voorbij = !e.isIntersecting && e.boundingClientRect.top < 0; kijk(); }).observe(blok);
  if (voet) new IntersectionObserver(([e]) => { onder = e.isIntersecting; kijk(); }).observe(voet);
})();
