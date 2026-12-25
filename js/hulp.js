/* Cartoonmeisje helpt klanten: zwaait, knippert, geeft antwoord en blijft als rond knopje in beeld */
(() => {
  const blok = document.querySelector('.hulp'); if (!blok) return;
  const rust = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const c = blok.querySelector('canvas'), x = c.getContext('2d'), zin = blok.querySelector('.hulpzin');
  const N = 17, b = [], laad = i => new Promise(k => { const im = new Image(); im.onload = () => { b[i] = im; k(); }; im.onerror = k; im.src = `img/v4/hulp/${String(i).padStart(2, '0')}.webp`; });
  let zicht = false, laatst = null, knipper = 0, zwaaiTot = 0, begin = 0, stand = 8;
  const teken = im => { if (!im || im === laatst) return; laatst = im; x.clearRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); };
  const lus = t => {
    if (!zicht) return; requestAnimationFrame(lus);
    // zwaait even, houdt dan de hand stil en zwaait later nog een keer
    if (t > zwaaiTot + 4200) { begin = t; zwaaiTot = t + 2600; }
    const doel = t < zwaaiTot ? 8 + 8 * Math.sin((t - begin) / 1000 * Math.PI * 2 / .87) : 8;
    stand += (doel - stand) * .3; if (t > knipper + 130) knipper = t + 1800 + Math.random() * 3000;
    const i = Math.round(stand); teken((t > knipper && b[N + i]) || b[i] || b[8]);
  };
  const zwaai = () => { begin = performance.now(); zwaaiTot = begin + 2600; };
  laad(8).then(async () => { teken(b[8]); if (rust) return; for (let i = 0; i < N * 2; i++) if (i !== 8) await laad(i); });
  if (!rust) new IntersectionObserver(([e]) => { if (e.isIntersecting && !zicht) { zicht = true; zwaai(); requestAnimationFrame(lus); } else if (!e.isIntersecting) zicht = false; }).observe(c);

  const knoppen = [...blok.querySelectorAll('button[data-zeg]')];
  knoppen.forEach(k => { k.setAttribute('aria-pressed', 'false'); k.addEventListener('click', () => {
    knoppen.forEach(a => a.setAttribute('aria-pressed', a === k));
    zin.textContent = k.dataset.zeg;
    if (k.dataset.naar) { const a = document.createElement('a'); a.href = k.dataset.naar; a.textContent = k.dataset.link; zin.append(' ', a); }
    zwaai();
  }); });

  const rond = document.createElement('button');
  rond.type = 'button'; rond.className = 'hulpknop'; rond.setAttribute('aria-label', 'Terug naar de hulp'); document.body.append(rond);
  rond.addEventListener('click', () => { blok.scrollIntoView({ behavior: rust ? 'auto' : 'smooth', block: 'center' }); const d = blok.querySelector('.keuzes > *'); d.focus({ preventScroll: true }); });
  const voet = document.querySelector('footer'); let voorbij = false, onder = false;
  const kijk = () => rond.classList.toggle('er', voorbij && !onder);
  new IntersectionObserver(([e]) => { voorbij = !e.isIntersecting && e.boundingClientRect.top < 0; kijk(); }).observe(blok);
  if (voet) new IntersectionObserver(([e]) => { onder = e.isIntersecting; kijk(); }).observe(voet);
})();
