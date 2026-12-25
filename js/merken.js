// Uitgewerkte merken: video's spelen alleen in beeld, en de schuif tussen voor en na
(() => {
  const rustig = matchMedia('(prefers-reduced-motion:reduce)').matches;
  document.querySelectorAll('.merkfilm').forEach(f => {
    const v = f.querySelector('video'), s = f.querySelector('.speel'), g = f.querySelector('.geluid');
    let zelf = rustig; // true: de bezoeker heeft zelf gepauzeerd (of wil weinig beweging)
    const speel = () => v.play().catch(() => {});
    const stand = () => { const p = !v.paused; f.classList.toggle('loopt', p); s.setAttribute('aria-label', p ? 'Video pauzeren' : 'Video afspelen'); };
    v.muted = true;
    v.addEventListener('play', stand); v.addEventListener('pause', stand);
    v.addEventListener('volumechange', () => { g.setAttribute('aria-pressed', !v.muted); g.setAttribute('aria-label', v.muted ? 'Geluid aanzetten' : 'Geluid uitzetten'); });
    s.addEventListener('click', () => { if (v.paused) { zelf = false; speel(); } else { zelf = true; v.pause(); } });
    g.addEventListener('click', () => {
      v.muted = !v.muted;
      if (!v.muted) { document.querySelectorAll('.merkfilm video').forEach(a => { if (a !== v) a.muted = true; }); zelf = false; speel(); }
    });
    new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!zelf) speel(); } else v.pause(); }, { threshold: .35 }).observe(f);
  });
  document.querySelectorAll('.voorna').forEach(b => {
    const i = b.querySelector('input'), zet = () => b.style.setProperty('--s', i.value + '%');
    i.addEventListener('input', zet); zet();
  });
})();
