{
  const EMAIL = 'info@studionova-creative.nl';
  const rust = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fijn = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const heeftGsap = typeof gsap !== 'undefined';
  const opslag = {
    get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} },
    weg: k => { try { sessionStorage.removeItem(k); } catch (e) {} }
  };

  // e-mail en jaar
  document.querySelectorAll('.maillink').forEach(a => { a.href = 'mailto:' + EMAIL; a.textContent = EMAIL; });
  document.querySelectorAll('.mailtekst').forEach(b => b.textContent = EMAIL);
  document.querySelectorAll('.jaar').forEach(j => j.textContent = new Date().getFullYear());

  const header = document.querySelector('header');
  // menu
  const knop = document.querySelector('.menuknop'), overlay = document.querySelector('.overlay');
  const zetMenu = open => { overlay.classList.toggle('open', open); knop.setAttribute('aria-expanded', open); knop.querySelector('b').textContent = open ? 'Sluit' : 'Menu'; document.documentElement.style.overflow = open ? 'hidden' : ''; document.documentElement.classList.toggle('menuopen', open); if (open) header.classList.remove('verstopt'); document.querySelectorAll('main, footer, .mobielcta').forEach(e => { e.inert = open; }); };
  if (knop && overlay) {
    knop.addEventListener('click', () => zetMenu(!overlay.classList.contains('open')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && overlay.classList.contains('open')) { zetMenu(false); knop.focus(); } });
  }

  // gordijn: laadscherm (eerste bezoek) en paginaovergangen
  const gordijn = document.querySelector('.gordijn');
  const eersteBezoek = !opslag.get('sn-bezocht');
  const viaLink = opslag.get('sn-nav') === '1';
  opslag.weg('sn-nav');
  let introKlaar = Promise.resolve();
  if (heeftGsap && gordijn && !rust) {
    if (eersteBezoek && document.body.dataset.pagina === 'home') {
      opslag.set('sn-bezocht', '1');
      gordijn.classList.add('aan');
      const lijn = gordijn.querySelector('.lijn'), lengte = lijn.getTotalLength();
      gsap.set(lijn, { strokeDasharray: lengte, strokeDashoffset: lengte });
      const tl = gsap.timeline();
      tl.to(lijn, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut' })
        .to(gordijn.querySelector('.vul'), { opacity: 1, duration: .5 }, '-=.3')
        .from(gordijn.querySelectorAll('.naam span'), { yPercent: 110, stagger: .04, duration: .8, ease: 'power3.out' }, '-=.6')
        .from(gordijn.querySelector('.sub'), { opacity: 0, y: 10, duration: .6 }, '-=.4')
        .to(gordijn.querySelector('.merk'), { opacity: 0, y: -20, duration: .5, ease: 'power2.in' }, '+=.35')
        .to(gordijn, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut', onComplete: () => { gordijn.classList.remove('aan'); document.documentElement.classList.remove('eerste'); } }, '-=.15');
      introKlaar = new Promise(r => tl.call(r, null, '-=.55'));
    } else if (viaLink) {
      opslag.set('sn-bezocht', '1');
      gordijn.querySelector('.merk').style.display = 'none';
      gordijn.classList.add('aan');
      const tl = gsap.timeline();
      tl.to(gordijn, { clipPath: 'inset(0 0 100% 0)', duration: .9, ease: 'expo.inOut', delay: .05, onComplete: () => { gordijn.classList.remove('aan'); document.documentElement.classList.remove('nav'); } });
      introKlaar = new Promise(r => tl.call(r, null, .35));
    } else { opslag.set('sn-bezocht', '1'); document.documentElement.classList.remove('nav', 'eerste'); }

    document.querySelectorAll('a[href]').forEach(a => {
      const url = a.getAttribute('href');
      if (!/^[a-z-]+\.html(#.*)?$/.test(url) || a.target) return;
      a.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        e.preventDefault();
        opslag.set('sn-nav', '1');
        gordijn.querySelector('.merk').style.display = 'none';
        gordijn.classList.add('aan');
        gsap.fromTo(gordijn, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: .7, ease: 'expo.inOut', onComplete: () => { location.href = url; } });
      });
    });
    addEventListener('pageshow', e => { if (e.persisted) { gordijn.classList.remove('aan'); gsap.set(gordijn, { clipPath: 'inset(0 0 100% 0)' }); } });
  }

  // vloeiend scrollen
  let lenis = null;
  if (heeftGsap && typeof Lenis !== 'undefined' && !rust) {
    lenis = new Lenis({ lerp: .09, wheelMultiplier: 1 });
    if (typeof ScrollTrigger !== 'undefined') lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const doel = a.getAttribute('href').length > 1 && document.querySelector(a.getAttribute('href'));
      if (doel) { e.preventDefault(); lenis.scrollTo(doel, { offset: -90 }); }
    }));
  }

  // header verbergen bij naar beneden scrollen
  let vorige = 0;
  const opScroll = () => {
    const y = scrollY;
    header.classList.toggle('vast', y > 30);
    header.classList.toggle('verstopt', y > 400 && y > vorige && !(overlay && overlay.classList.contains('open')));
    vorige = y;
  };
  addEventListener('scroll', opScroll, { passive: true }); opScroll();

  // mobiele knop verbergen bij formulier en footer
  const mcta = document.querySelector('.mobielcta');
  if (mcta && 'IntersectionObserver' in window) {
    const zicht = new Set();
    const mio = new IntersectionObserver(es => { es.forEach(x => x.isIntersecting ? zicht.add(x.target) : zicht.delete(x.target)); mcta.classList.toggle('weg', zicht.size > 0); });
    document.querySelectorAll('footer, #intakeForm, .hero .acties').forEach(el => mio.observe(el));
  }

  // tekst in regels splitsen en onthullen
  if (heeftGsap && typeof SplitText !== 'undefined' && !rust) {
    gsap.registerPlugin(SplitText);
    document.fonts.ready.then(() => {
      document.querySelectorAll('[data-split]').forEach(el => {
        const s = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'regelsplit' });
        gsap.set(s.lines, { yPercent: 110 });
        el.classList.add('gesplitst');
        const speel = () => gsap.to(s.lines, { yPercent: 0, duration: 1.2, stagger: .1, ease: 'expo.out', delay: +(el.dataset.split || 0) });
        if (el.closest('.hero, .kop')) introKlaar.then(speel);
        else ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: speel });
      });
    });
  }

  if (!heeftGsap || typeof SplitText === 'undefined' || rust) document.documentElement.classList.add('veilig');

  // onthullen bij scrollen
  const toon = el => el.classList.add('in');
  if ('IntersectionObserver' in window && !rust) {
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { toon(x.target); io.unobserve(x.target); } }), { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('.r, .masker').forEach(el => {
      if (el.dataset.d) el.style.transitionDelay = el.dataset.d + 's';
      if (el.closest('.hero, .kop')) introKlaar.then(() => setTimeout(() => toon(el), 150));
      else io.observe(el);
    });
  } else document.querySelectorAll('.r, .masker').forEach(toon);

  if (heeftGsap && typeof ScrollTrigger !== 'undefined' && !rust) {
    gsap.registerPlugin(ScrollTrigger);

    // parallax in beeldkaders
    document.querySelectorAll('[data-par] img').forEach(img => {
      gsap.fromTo(img, { yPercent: -8 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // hero: muis-parallax en zwevende ster
    const scene = document.querySelector('.scene');
    if (scene) {
      const lagen = [...scene.querySelectorAll('[data-diepte]')].map(l => ({ d: +l.dataset.diepte, x: gsap.quickTo(l, 'x', { duration: 1.2, ease: 'power3.out' }), y: gsap.quickTo(l, 'y', { duration: 1.2, ease: 'power3.out' }) }));
      if (fijn) addEventListener('mousemove', e => { const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5; lagen.forEach(l => { l.x(nx * l.d); l.y(ny * l.d); }); });
      const ster = scene.querySelector('.ster svg');
      gsap.to(ster, { rotate: 360, duration: 40, repeat: -1, ease: 'none' });
      gsap.to(scene.querySelector('.ster'), { yPercent: -14, duration: 3.2, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.to(scene, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: scene, start: 'top top', end: 'bottom top', scrub: true } });
      const foto = scene.querySelector('.foto');
      gsap.set(foto, { clipPath: 'inset(100% 0 0 0 round 200px 200px 16px 16px)' });
      gsap.set(scene.querySelectorAll('.tel, .label, .ster'), { opacity: 0, y: 40 });
      introKlaar.then(() => {
        gsap.to(foto, { clipPath: 'inset(0% 0 0 0 round 200px 200px 16px 16px)', duration: 1.6, ease: 'expo.inOut' });
        gsap.fromTo(foto.querySelector('img'), { scale: 1.3 }, { scale: 1, duration: 2, ease: 'expo.out' });
        gsap.to(scene.querySelectorAll('.tel, .label, .ster'), { opacity: 1, y: 0, duration: 1.2, stagger: .15, delay: .7, ease: 'expo.out' });
      });
    }

    // lint dat meebeweegt met de scrollsnelheid
    document.querySelectorAll('.lint .rol').forEach(rol => {
      let x = 0, richting = 1;
      const helft = () => rol.scrollWidth / 2;
      gsap.ticker.add(() => {
        const v = lenis ? lenis.velocity : 0;
        if (v) richting = v > 0 ? 1 : -1;
        x -= (0.6 + Math.min(Math.abs(v) * .35, 14)) * richting;
        const h = helft(); if (x <= -h) x += h; if (x > 0) x -= h;
        rol.style.transform = 'translate3d(' + x + 'px,0,0)';
      });
    });

    // horizontale galerij die vastpint
    const mm = gsap.matchMedia();
    mm.add('(min-width: 901px)', () => {
      document.querySelectorAll('.galerij').forEach(g => {
        const spoor = g.querySelector('.spoor');
        const afstand = () => spoor.scrollWidth - innerWidth;
        gsap.to(spoor, { x: () => -afstand(), ease: 'none', scrollTrigger: { trigger: g, start: 'center center', end: () => '+=' + afstand(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
      });
    });

    // tellers
    document.querySelectorAll('[data-tel]').forEach(el => {
      const doel = +el.dataset.tel, voor = el.dataset.voor || '', na = el.dataset.na || '', obj = { v: 0 };
      ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(obj, { v: doel, duration: 1.8, ease: 'power2.out', onUpdate: () => { el.textContent = voor + Math.round(obj.v).toLocaleString('nl-NL') + na; }, onComplete: () => { el.textContent = voor + doel.toLocaleString('nl-NL') + na; } }) });
    });

    // werkwijze-stapels krimpen als de volgende eroverheen schuift
    document.querySelectorAll('.stapel').forEach((k, i, alle) => {
      if (i === alle.length - 1) return;
      gsap.fromTo(k,{filter:'brightness(1)'},{ scale: .94, filter: 'brightness(.94)', ease: 'none', scrollTrigger: { trigger: alle[i + 1], start: 'top bottom', end: 'top 30%', scrub: true } });
    });

    addEventListener('load', () => ScrollTrigger.refresh());
  }

  // cursor en magnetische knoppen
  if (fijn && heeftGsap && !rust) {
    const c = document.querySelector('.cursor');
    if (c) {
      const cx = gsap.quickTo(c, 'x', { duration: .25, ease: 'power3.out' }), cy = gsap.quickTo(c, 'y', { duration: .25, ease: 'power3.out' });
      addEventListener('mousemove', e => { cx(e.clientX); cy(e.clientY); });
      document.querySelectorAll('.zoom, [data-cursor]').forEach(el => {
        el.addEventListener('mouseenter', () => { c.querySelector('span').textContent = el.dataset.cursor || 'Bekijk'; c.classList.add('groot'); });
        el.addEventListener('mouseleave', () => c.classList.remove('groot'));
      });
    }
    document.querySelectorAll('.magneet').forEach(b => {
      const bx = gsap.quickTo(b, 'x', { duration: .6, ease: 'elastic.out(1,.4)' }), by = gsap.quickTo(b, 'y', { duration: .6, ease: 'elastic.out(1,.4)' });
      b.addEventListener('mousemove', e => { const r = b.getBoundingClientRect(); bx((e.clientX - r.left - r.width / 2) * .3); by((e.clientY - r.top - r.height / 2) * .4); });
      b.addEventListener('mouseleave', () => { bx(0); by(0); });
    });
    // zwevend beeld bij dienstenlijst
    const zweef = document.querySelector('.zweef');
    if (zweef) {
      const zx = gsap.quickTo(zweef, 'x', { duration: .7, ease: 'power3.out' }), zy = gsap.quickTo(zweef, 'y', { duration: .7, ease: 'power3.out' });
      addEventListener('mousemove', e => { zx(e.clientX + 30); zy(e.clientY - 150); });
      document.querySelectorAll('.lijst a').forEach((a, i) => {
        a.addEventListener('mouseenter', () => { zweef.querySelectorAll('img').forEach((im, j) => im.classList.toggle('actief', i === j)); gsap.to(zweef, { opacity: 1, scale: 1, rotate: -3, duration: .5, ease: 'power3.out' }); });
        a.addEventListener('mouseleave', () => gsap.to(zweef, { opacity: 0, scale: .6, rotate: 0, duration: .4 }));
      });
    }
  }

  // lightbox
  const lb = document.getElementById('lb');
  if (lb) {
    const lbImg = lb.querySelector('img'), lbTekst = lb.querySelector('p');
    let groep = [], plek = 0, terug = null;
    const zet = i => { plek = (i + groep.length) % groep.length; const img = groep[plek].querySelector('img'); lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt; lbTekst.textContent = img.alt; lb.querySelectorAll('.vorige, .volgende').forEach(b => b.hidden = groep.length < 2); };
    document.querySelectorAll('.zoom').forEach(k => k.addEventListener('click', () => {
      groep = [...document.querySelectorAll('.zoom[data-groep="' + k.dataset.groep + '"]')]; terug = k; zet(groep.indexOf(k));
      if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
      if (lenis) lenis.stop();
    }));
    lb.querySelector('.vorige').addEventListener('click', () => zet(plek - 1));
    lb.querySelector('.volgende').addEventListener('click', () => zet(plek + 1));
    lb.querySelector('.sluit').addEventListener('click', () => lb.close());
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') zet(plek - 1); if (e.key === 'ArrowRight') zet(plek + 1); });
    lb.addEventListener('close', () => { if (lenis) lenis.start(); if (terug) terug.focus(); });
  }

  // stijlquiz
  const stijlen = {
    1: ['Klassiek, luxe en tijdloos', 'Serif-letters in kapitalen, veel witruimte, crème met goud of brons. Voelt verfijnd en blijft jaren mooi. Past bij ateliers, juweliers, bruidsmode en interieur.'],
    2: ['Modern, bold en direct', 'Strakke schreefloze letters, sterk contrast en donkere vlakken. Zelfverzekerd en to the point. Past bij coaches, sport, tech en merken die willen opvallen.'],
    3: ['Zacht, warm en creatief', 'Ronde vormen, aardetinten en een persoonlijke toon. Voelt toegankelijk en eigen. Past bij beauty, wellness, makers en kleine studio\'s.']
  };
  document.querySelectorAll('.stijl').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.stijl').forEach(x => x.setAttribute('aria-pressed', x === b));
    const s = stijlen[b.dataset.stijl];
    document.getElementById('uitslagTitel').textContent = 'Stijl ' + b.dataset.stijl + ': ' + s[0];
    document.getElementById('uitslagTekst').textContent = s[1];
    document.getElementById('uitslag').classList.add('toon');
    opslag.set('sn-stijl', s[0]);
  }));

  // pakketkeuze onthouden voor het formulier
  document.querySelectorAll('[data-pakket]').forEach(a => a.addEventListener('click', () => opslag.set('sn-pakket', a.dataset.pakket)));

  // intakeformulier
  const form = document.getElementById('intakeForm');
  if (form) {
    const pakket = opslag.get('sn-pakket'), stijl = opslag.get('sn-stijl'), bericht = document.getElementById('bericht');
    if (pakket) form.querySelectorAll('#interesse input').forEach(i => { if (i.value === pakket) i.checked = true; });
    if (stijl && !bericht.value) bericht.value = 'Voorkeur stijl: ' + stijl + '.\n';
    const velden = document.getElementById('formVelden'), bedankt = document.getElementById('bedankt');
    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      [['naam', v => v.trim().length > 1], ['email', v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())]].forEach(([id, test]) => {
        const inp = document.getElementById(id), veld = inp.closest('.veld'), goed = test(inp.value);
        veld.classList.toggle('ongeldig', !goed); inp.setAttribute('aria-invalid', !goed);
        if (!goed && ok) { inp.focus(); ok = false; }
      });
      if (!ok) return;
      const f = new FormData(form), interesse = f.getAll('interesse').join(', ') || 'Nog niet gekozen';
      const tekst = 'Interesse: ' + interesse + '\nNaam: ' + f.get('naam') + '\nE-mail: ' + f.get('email') + '\nBedrijf: ' + (f.get('bedrijf') || '-') + '\nTelefoon: ' + (f.get('tel') || '-') + '\nBudget: ' + f.get('budget') + '\nIntake: ' + f.get('vorm') + (f.get('plaats') ? ' (' + f.get('plaats') + ')' : '') + '\nVoorkeur moment: ' + f.get('moment') + '\n\n' + (f.get('bericht') || '');
      const knop = form.querySelector('button[type="submit"]');
      if (knop.disabled) return;
      knop.disabled = true;
      const data = Object.fromEntries(f); data.interesse = interesse;
      const toon = verstuurd => {
        knop.disabled = false;
        bedankt.querySelector('h3').innerHTML = verstuurd ? 'Je aanvraag is <em>verstuurd</em>' : 'Bijna <em>klaar</em>';
        document.getElementById('viaSite').hidden = !verstuurd; document.getElementById('viaMail').hidden = verstuurd;
        velden.hidden = true; bedankt.classList.add('toon'); if (window.toonPrijzen) window.toonPrijzen(f.getAll('interesse')); bedankt.querySelector('h3').focus();
        opslag.weg('sn-pakket'); opslag.weg('sn-stijl');
        if (!verstuurd) { try { location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Intake aanvraag: ' + interesse) + '&body=' + encodeURIComponent(tekst); } catch (err) {} }
      };
      // lukt versturen via de site niet, dan opent het mailprogramma van de bezoeker
      const stop = new AbortController(), klok = setTimeout(() => stop.abort(), 12000);
      fetch('/api/aanvraag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: stop.signal })
        .then(r => r.ok ? r.json() : null).then(j => toon(!!(j && j.ok))).catch(() => toon(false)).finally(() => clearTimeout(klok));
    });
    document.getElementById('opnieuw').addEventListener('click', () => { velden.hidden = false; bedankt.classList.remove('toon'); document.getElementById('naam').focus(); });
  }
}

// WhatsApp-knop op elke pagina
(function () {
  const a = document.createElement('a');
  a.className = 'whatsknop';
  a.href = 'https://wa.me/31685733289?text=' + encodeURIComponent('Hallo Studio Nova, ik heb een vraag.');
  a.target = '_blank';
  a.rel = 'noopener';
  a.setAttribute('aria-label', 'Stuur Studio Nova een WhatsApp-bericht');
  a.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" aria-hidden="true"><path d="M3.5 20.5l1.3-4.4a8.6 8.6 0 1 1 3.2 3.1z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.9 7.6c.3-.3.8-.3 1-.0l1.1 2.4-.8 1c.8 1.6 2 2.700 3.600 3.500l.9-1 2.300 1.1c.2.9-.5 2.100-1.800 2.200-2.900.2-7.200-3.900-7.200-6.700 0-1.100.4-2 .9-2.500z" fill="currentColor"/></svg>';
  document.body.appendChild(a);
})();
