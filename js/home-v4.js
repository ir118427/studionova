/* Homepage versie 4: avatar die beweegt en scènes die meelopen met het scrollen */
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

  /* ---- avatar: losse beelden op een canvas ---- */
  const REEKS = window.AVATAR || {};
  const laden = {};
  function haal(map) {
    if (laden[map]) return laden[map];
    const r = REEKS[map], b = [];
    if (!r) return (laden[map] = b);
    const een = i => new Promise(k => { const im = new Image(); im.onload = () => { b[i] = im; k(); }; im.onerror = k; im.src = `img/v4/${map}/${String(i).padStart(2, '0')}.webp`; });
    // eerst het rustbeeld, daarna grof naar fijn zodat de beweging snel werkt
    const volgorde = [r.rust];
    if (!rust) for (const stap of [8, 4, 2, 1]) for (let i = 0; i < r.aantal; i += stap) if (!volgorde.includes(i)) volgorde.push(i);
    if (!rust && r.dicht) for (let i = 0; i < r.aantal; i++) volgorde.push(r.dicht + i); // dezelfde beelden met dichte ogen
    (async () => { await een(volgorde.shift()); const rij = async () => { while (volgorde.length) await een(volgorde.shift()); }; for (let k = 0; k < 6; k++) rij(); })();
    return (laden[map] = b);
  }
  function dichtst(b, i) { for (let d = 0; d < 60; d++) { if (b[i - d]) return b[i - d]; if (b[i + d]) return b[i + d]; } }

  let muisX = null, muisTijd = -1e9;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { muisX = e.clientX / innerWidth; muisTijd = performance.now(); } }, { passive: true });

  /* ---- telefoon kantelen: de avatar kijkt naar de kant waar de telefoon naartoe gaat ----
     kantel is -1 (op de linkerzij) tot 1 (op de rechterzij), null als er niets bekend is */
  let kantel = null, sensorTijd = -1e9, veeg = null, veegTijd = -1e9;
  const grof = matchMedia('(pointer: coarse)').matches, DO = window.DeviceOrientationEvent;
  const opSensor = e => {
    if (e.beta == null || e.gamma == null) return;
    // aandeel van de zwaartekracht langs de breedte van het toestel: werkt rechtop, plat en op zijn zij
    const zij = Math.cos(e.beta * Math.PI / 180) * Math.sin(e.gamma * Math.PI / 180);
    const wil = klem((Math.abs(zij) < .05 ? 0 : zij - Math.sign(zij) * .05) / .5, -1, 1);
    kantel = kantel === null ? wil : kantel + (wil - kantel) * .25; sensorTijd = performance.now();
    document.documentElement.classList.add('kantelt');
  };
  const luister = () => { removeEventListener('deviceorientation', opSensor); addEventListener('deviceorientation', opSensor, { passive: true }); };
  const schermKant = () => { const h = ((screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0); return h === 90 ? -1 : h === 270 || h === -90 ? 1 : 0; };
  const knop = $('.kantelknop');
  if (grof && !rust) {
    const vooraf = window.KANTEL_VOORAF; // alleen in het voorbeeld: daar moet de omgeving de sensor eerst vrijgeven
    const werkt = ms => new Promise(k => setTimeout(() => k(performance.now() - sensorTijd < ms), ms));
    if (DO) (async () => {
      luister();
      const vrij = vooraf ? await vooraf.stand() : 'granted';
      if (vrij === 'unavailable' || await werkt(900)) return; // werkt al vanzelf, of kan hier niet
      if (vrij === 'granted' && typeof DO.requestPermission !== 'function') return;
      knop.hidden = false;
      knop.addEventListener('click', async () => { // iPhone: mag pas na een tik en een ja
        try {
          if (vrij !== 'granted') await vooraf.vraag();
          if (typeof DO.requestPermission === 'function') await DO.requestPermission();
        } catch (e) {}
        luister();
        if (await werkt(1200)) { knop.hidden = true; return; }
        knop.textContent = 'Veeg over het beeld, dan kijken we mee'; knop.disabled = true; setTimeout(() => { knop.hidden = true; }, 5000);
      });
    })();
    // zonder sensor kijkt de avatar met je vinger mee
    addEventListener('touchmove', e => { veeg = e.touches[0].clientX / innerWidth; veegTijd = performance.now(); }, { passive: true });
    addEventListener('touchstart', e => { veeg = e.touches[0].clientX / innerWidth; veegTijd = performance.now(); }, { passive: true });
  }
  const richting = t => { // 0 is links, 1 is rechts, null is zelf rondkijken
    if (t - sensorTijd < 1500) return .5 + kantel / 2;
    if (!grof) return t - muisTijd < 6000 ? klem(muisX * 1.16 - .08) : null;
    const s = schermKant(); if (s) return .5 + s / 2;
    return t - veegTijd < 2500 ? klem(veeg * 1.16 - .08) : null;
  };

  $$('canvas.avatar').forEach(c => {
    const map = c.dataset.map, r = REEKS[map]; if (!r) return;
    const x = c.getContext('2d'); let b = null, stand = r.rust, zicht = false, laatst = null, vorig = 0, begin = 0, knipper = 0;
    const teken = i => {
      const nu = performance.now(); if (nu > knipper + 130) knipper = nu + 1800 + Math.random() * 3200;
      i = Math.round(i); const im = (r.dicht && !rust && nu > knipper && b[r.dicht + i]) || dichtst(b, i); if (!im || im === laatst) return; laatst = im; x.clearRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); };
    const [li, re] = r.draai || [0, r.aantal - 1];
    const lus = t => {
      if (!zicht) return;
      requestAnimationFrame(lus);
      const dt = Math.min(60, t - vorig); vorig = t;
      if (rust) return teken(r.rust);
      if (c.dataset.doet === 'zwaai') { // heen en terug, zodat de beweging nergens verspringt
        const n = r.aantal - 1, s = (t - begin) / 1000 * r.fps % (2 * n);
        return teken(s > n ? 2 * n - s : s);
      }
      let doel; const kant = c.dataset.doet === 'volg' || grof ? richting(t) : null;
      if (kant !== null) doel = kant < .5 ? meng(li, r.rust, kant * 2) : meng(r.rust, re, kant * 2 - 1);
      else { const f = Math.sin((t - begin) / (c.dataset.doet === 'rond' ? 2300 : 1900)); doel = meng(li, re, .5 + .5 * Math.sign(f) * Math.pow(Math.abs(f), .6)); }
      stand += (doel - stand) * (1 - Math.exp(-dt / 210));
      teken(stand);
    };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !zicht) { b = b || haal(map); zicht = true; vorig = begin = performance.now(); requestAnimationFrame(lus); }
      else if (!e.isIntersecting) zicht = false;
    }, { rootMargin: c.dataset.doet === 'zwaai' ? '0px 0px -25% 0px' : '200px' }).observe(c);
    if (c.dataset.doet === 'zwaai') new IntersectionObserver(([e], o) => { if (e.isIntersecting) { b = haal(map); o.disconnect(); setTimeout(function eerste() { teken(r.rust); if (!laatst) setTimeout(eerste, 120); }, 60); } }, { rootMargin: '900px' }).observe(c);
  });

  if (!kan) return;
  gsap.registerPlugin(ScrollTrigger);
  const scene = (el, fn) => { const st = ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: s => fn(s.progress), onRefresh: s => fn(s.progress) }); fn(st.progress); return st; };

  /* ---- strook met werk achter de avatar ---- */
  const rol = $('.rol');
  $$('img', rol).forEach(i => rol.append(i.cloneNode()));
  let rx = 0, sy = scrollY;
  gsap.ticker.add((t, dt) => { if (scrollY > innerHeight * 1.2) return; const d = Math.abs(scrollY - sy); sy = scrollY; const gat = parseFloat(getComputedStyle(rol).columnGap) || 0, half = (rol.scrollWidth + gat) / 2; rx -= dt * .045 + d * .25; if (-rx >= half) rx += half; rol.style.transform = `translate3d(${rx}px,0,0)`; });
  gsap.from('.begin .avatar', { yPercent: 14, opacity: 0, duration: 1.5, ease: 'expo.out', delay: .15 });
  gsap.from('.begintekst > *, .beginlead', { y: 34, opacity: 0, duration: 1.1, stagger: .1, ease: 'expo.out', delay: .45, clearProps: 'transform,opacity' });
  gsap.to('.begin .avatar', { scale: 1.07, ease: 'none', scrollTrigger: { trigger: '.waarom', start: 'top bottom', end: 'top top', scrub: true } });

  /* ---- vlak krimpt tot kaart, feiten tellen, ster gaat open ---- */
  const vlak = $('.vlak'), deur = $('.sterdeur'), vt = $('.vlaktekst'), feiten = $$('.feiten li'), draden = $$('.draden path');
  draden.forEach(d => { const l = 1200; d.style.strokeDasharray = l; d.style.strokeDashoffset = l; });
  const ster = (cx, cy, r) => { const p = (a, b) => `${(cx + a * r).toFixed(1)} ${(cy + b * r).toFixed(1)}`; const i = .06, j = .38; return `path("M${p(0, -1)}C${p(i, -j)} ${p(j, -i)} ${p(1, 0)}C${p(j, i)} ${p(i, j)} ${p(0, 1)}C${p(-i, j)} ${p(-j, i)} ${p(-1, 0)}C${p(-j, -i)} ${p(-i, -j)} ${p(0, -1)}Z")`; };
  scene('.waarom', p => {
    const w = innerWidth, h = innerHeight, k = zacht(deel(p, .1, .36));
    const laag = h < 500, kw = laag ? Math.min(330, w * .4) : Math.min(360, w * .74), kh = laag ? h * .7 : Math.min(500, h * (w < 900 ? (h < 740 ? .35 : .43) : .66));
    const uit = zacht(deel(p, .62, .74));
    vlak.style.clipPath = `inset(${(h - kh) / 2 * k}px ${(w - kw) / 2 * k}px round ${28 * k}px)`;
    vt.style.opacity = 1 - uit; vt.style.transform = `translateY(${-20 * uit}px)`;
    feiten.forEach((f, i) => { const a = zacht(deel(p, .27 + i * .025, .4 + i * .025)) * (1 - uit), b = f.firstElementChild, t = zacht(deel(p, .3, .5)); f.style.opacity = a; f.style.transform = `translateY(${(1 - a) * 26}px)`; b.textContent = (b.dataset.voor || '') + Math.round(meng(+b.dataset.van, +b.dataset.tot, t)); });
    draden.forEach(d => { d.style.strokeDashoffset = 1200 * (1 - deel(p, .36, .5)); d.style.opacity = 1 - uit; });
    const s = deel(p, .68, .98), groot = Math.hypot(w, h) * 3.6;
    deur.style.clipPath = s <= 0 ? 'inset(50%)' : s >= 1 ? 'none' : ster(w / 2, h / 2, s < .3 ? zacht(s / .3) * Math.min(kw, kh) * .42 : meng(Math.min(kw, kh) * .42, groot, Math.pow((s - .3) / .7, 2.6)));
  });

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

  /* ---- ballen om mee te gooien ---- */
  const bak = $('.ballen'), spel = $('.spel');
  let B = [], W = 0, H = 0, actief = false, gestart = false, greep = null, rustTel = 0;
  const maat = () => {
    const ow = W; W = bak.clientWidth; H = bak.clientHeight - (innerWidth < 900 ? 34 : 0); // boven de ronde rand van de volgende sectie
    const basis = Math.max(36, Math.min(74, Math.sqrt(W * H) / 15.5));
    $$('li', bak).forEach((el, i) => {
      const r = basis * +el.dataset.r; el.style.width = el.style.height = r * 2 + 'px'; el.style.fontSize = Math.max(11, r * .25) + 'px';
      if (!B[i]) B[i] = { el, x: 0, y: 0, vx: 0, vy: 0, h: 0 };
      const b = B[i]; b.r = r; if (ow) b.x = b.x / ow * W;
    });
    if (gestart) { rustTel = 0; draai(); }
  };
  const strooi = () => B.forEach((b, i) => { b.x = meng(b.r, W - b.r, (i * .618) % 1); b.y = -b.r - (i * H * .075); b.vx = (i % 2 ? 1 : -1) * 90; b.vy = 0; });
  const stapje = dt => {
    for (const b of B) {
      if (greep && greep.b === b) { b.vx = (greep.x - b.x) * 16; b.vy = (greep.y - b.y) * 16; }
      else b.vy += 1900 * dt;
      b.vx *= .996; b.x += b.vx * dt; b.y += b.vy * dt;
    }
    for (let k = 0; k < 5; k++) {
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
        const a = B[i], b = B[j], dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r, d2 = dx * dx + dy * dy;
        if (d2 >= m * m || !d2) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, o = (m - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
        const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const s = -v * (v < -60 ? .68 : .5); a.vx -= nx * s; a.vy -= ny * s; b.vx += nx * s; b.vy += ny * s; }
      }
      for (const b of B) {
        if (b.x < b.r) { b.x = b.r; if (b.vx < 0) b.vx *= -.5; } if (b.x > W - b.r) { b.x = W - b.r; if (b.vx > 0) b.vx *= -.5; }
        if (b.y > H - b.r) { b.y = H - b.r; if (b.vy > 0) b.vy *= b.vy > 90 ? -.38 : 0; b.vx *= .985; }
      }
    }
  };
  let tv = 0, loopt = false;
  const teken = t => {
    if (!actief) { loopt = false; return; }
    const dt = Math.min(.032, (t - tv) / 1000 || .016); tv = t; stapje(dt / 2); stapje(dt / 2);
    let e = 0; for (const b of B) { b.h += b.vx * dt / b.r * 20; b.h *= .985; e += Math.abs(b.vx) + Math.abs(b.vy); b.el.style.transform = `translate3d(${b.x - b.r}px,${b.y - b.r}px,0) rotate(${klem(b.h, -28, 28)}deg)`; }
    rustTel = e < B.length * 26 && !greep ? rustTel + 1 : 0; if (rustTel > 90) { loopt = false; return; }
    requestAnimationFrame(teken);
  };
  function draai() { if (loopt || !actief) return; loopt = true; rustTel = 0; tv = performance.now(); requestAnimationFrame(teken); }
  maat(); strooi(); B.forEach(b => b.el.style.transform = 'translate3d(0,-400px,0)');
  addEventListener('resize', maat);
  new IntersectionObserver(([e]) => { actief = e.isIntersecting; if (actief) { gestart = true; draai(); } }, { rootMargin: '0px 0px -35% 0px' }).observe(spel);
  const plek = e => { const r = bak.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  bak.addEventListener('pointerdown', e => {
    const el = e.target.closest('li'); if (!el) return; const b = B.find(b => b.el === el), [x, y] = plek(e);
    if (e.pointerType === 'mouse') { e.preventDefault(); greep = { b, x, y }; el.classList.add('vast'); el.setPointerCapture(e.pointerId); } else { b.vy = -1050; b.vx = (b.x - x) * 14; }
    rustTel = 0; draai();
  });
  bak.addEventListener('pointermove', e => { if (greep) [greep.x, greep.y] = plek(e); });
  const los = () => { if (greep) { greep.b.el.classList.remove('vast'); const s = klem(1700 / (Math.hypot(greep.b.vx, greep.b.vy) || 1)); greep.b.vx *= s; greep.b.vy *= s; greep = null; } };
  addEventListener('pointerup', los); addEventListener('pointercancel', los);
  if (matchMedia('(pointer: coarse)').matches) $('.hint').textContent = 'Tik op een bal en hij springt weg.';
  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
