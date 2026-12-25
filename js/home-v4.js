/* Homepage versie 4: scènes die meelopen met het scrollen */
(() => {
  const rust = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kan = !rust && typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  document.documentElement.classList.toggle('rustig', !kan);
  // compacte versie (telefoon staand of liggend, kleine tablet): diensten en stappen staan als lijst in beeld
  const compact = matchMedia('(max-width:900px), (max-height:499px)');
  const $ = (s, o = document) => o.querySelector(s), $$ = (s, o = document) => [...o.querySelectorAll(s)];
  const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const deel = (p, a, b) => klem((p - a) / (b - a));
  const zacht = t => t * t * (3 - 2 * t);
  const meng = (a, b, t) => a + (b - a) * t;

  if (!kan) return;
  gsap.registerPlugin(ScrollTrigger);
  const scene = (el, fn) => { const st = ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: s => fn(s.progress), onRefresh: s => fn(s.progress) }); fn(st.progress); return st; };

  /* ---- woorden lichten op ---- */
  const zin = $('.woorden');
  zin.innerHTML = zin.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
  gsap.to('.woorden span', { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.ik', start: 'top 62%', end: 'top 0%', scrub: true } });

  /* ---- etalage ---- */
  const kaarten = $$('.ring article'), bs = $('.bijschrift'), bh = $('h3', bs), bp = $('p', bs), ba = $('a', bs);
  const lang = kaarten.map(k => { const s = $('.scherm', k), sp = s.cloneNode(true); sp.classList.add('spiegel'); sp.setAttribute('aria-hidden', 'true'); $$('img', sp).forEach(i => i.alt = ''); k.append(sp); return s.classList.contains('lang') ? $$('img', k) : null; });
  let nu = 0;
  const toonTekst = i => { nu = i; const d = kaarten[i].dataset; gsap.killTweensOf(bs.children); gsap.to(bs.children, { opacity: 0, y: -14, duration: .16, onComplete: () => { bh.textContent = d.naam; bp.textContent = d.uitleg; ba.href = d.link; const ext = d.link.startsWith('http'); ba.textContent = ext ? 'Bekijk de site' : 'Bekijk het portfolio'; ext ? (ba.target = '_blank') : ba.removeAttribute('target'); gsap.fromTo(bs.children, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .5, stagger: .05, ease: 'power3.out' }); } }); };
  const es = scene('.etalage', p => {
    const n = kaarten.length - 1, ruw = deel(p, .03, .97) * n, v = Math.floor(ruw), f = ruw - v, pos = Math.min(n, v + zacht(deel(f, .3, .92)));
    const mobiel = innerWidth < 900 && innerHeight >= 500;
    kaarten.forEach((k, i) => {
      const d = i - pos, a = Math.abs(d), t = klem(d, -1, 1);
      k.style.transform = `translate3d(${(t * (mobiel ? 84 : 78) + (d - t) * 40)}%,0,${-Math.min(a, 3) * 260}px) rotateY(${-t * 38}deg)`;
      k.style.zIndex = 50 - Math.round(a * 10); k.style.opacity = a > 2.4 ? 0 : 1; k.style.filter = a > .02 ? `brightness(${1 - Math.min(a, 1) * .16})` : 'none';
      if (lang[i]) { const s = klem((ruw - i + .5) * .9) * -46; lang[i].forEach(im => { im.style.transform = `translate3d(0,${s}%,0)`; }); }
    });
    const i = Math.round(pos); if (i !== nu) toonTekst(i);
  });

  /* ---- diensten en stappen wisselen ---- */
  const wissel = (delen, i, oud) => { delen.forEach((d, j) => { d.style.pointerEvents = j === i ? 'auto' : 'none'; }); delen.forEach((d, j) => { gsap.killTweensOf(d); if (j === i) gsap.fromTo(d, { opacity: 0, y: i > oud ? 44 : -44 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', delay: .1 }); else if (j === oud) gsap.to(d, { opacity: 0, y: i > oud ? -30 : 30, duration: .25, ease: 'power2.in' }); else gsap.set(d, { opacity: 0 }); }); };
  const da = $$('.diensten article'), beelden = $$('.aanbodbeeld img'); let dn = 0;
  const as = scene('.aanbod', p => {
    if (compact.matches) return;
    const q = p * da.length; beelden.forEach((b, i) => { const t = i ? zacht(deel(q, i - .3, i + .1)) : 1; if (i) b.style.clipPath = `inset(${(1 - t) * 100}% 0 0 0)`; const v = i < da.length - 1 ? deel(q, i + .7, i + 1.1) : 0; b.style.transform = `scale(${1.12 - .12 * t + v * .08})`; });
    const i = klem(Math.floor(q + .12), 0, da.length - 1); if (i !== dn) { wissel(da, i, dn); dn = i; }
  });
  const st = $$('.stappen li'), loop = $('.wijzer .loop'), nova = $('.wijzer .nova'), cijfer = $('.wijzer b'), punten = $('.wijzer .punten'); let sn = 0;
  for (let i = 0; i < 4; i++) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'), a = (i / 4 - .25) * Math.PI * 2; c.setAttribute('cx', 200 + 150 * Math.cos(a)); c.setAttribute('cy', 200 + 150 * Math.sin(a)); c.setAttribute('r', 6); punten.append(c); }
  scene('.klok', p => {
    if (compact.matches) return;
    const t = deel(p, .02, .95), a = (t - .25) * Math.PI * 2;
    loop.style.strokeDasharray = `${t * 100} 100`; nova.setAttribute('transform', `translate(${200 + 150 * Math.cos(a)} ${200 + 150 * Math.sin(a)}) scale(1.7) rotate(${t * 360})`);
    const i = klem(Math.floor(t * 4), 0, 3); if (i !== sn) { wissel(st, i, sn); sn = i; cijfer.textContent = i + 1; gsap.fromTo(cijfer, { scale: .8, opacity: .2 }, { scale: 1, opacity: 1, duration: .5, ease: 'back.out(2)' }); }
  });

  /* ---- met de tab-toets: scroll mee naar het item dat focus krijgt ---- */
  const naar = (s, f) => { const y = s.start + (s.end - s.start) * f; scrollTo({ top: y, behavior: 'instant' }); };
  kaarten.forEach((k, i) => { const l = $('.los a', k); l.addEventListener('focus', () => { ba.classList.add('focus'); if (l.matches(':focus-visible')) naar(es, .03 + .94 * i / (kaarten.length - 1)); }); l.addEventListener('blur', () => ba.classList.remove('focus')); });
  da.forEach((d, i) => $('a', d).addEventListener('focus', e => { if (!compact.matches && e.target.matches(':focus-visible')) naar(as, (i + .4) / da.length); }));

  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
