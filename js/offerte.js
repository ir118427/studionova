// Prijzen verschijnen pas na een offerteaanvraag. Bedragen excl. btw.
(function () {
  const PRIJZEN = { 'Logo': ['Logo en monogram', 350], 'Website': ['Website op maat', 1600], 'Webshop': ['Webshop met dashboard (Shopify)', 459], 'Instagramstijl': ['Vaste Instagramstijl', 350], 'Canva-sjablonen': ['Twaalf Canva-sjablonen', 600] };
  const EXTRA = {
    'Website': [['Extra pagina', 80], ['Online boekingssysteem', 395], ['Pasafspraak-planner', 250], ['Engelse versie', 250], ['Interactieve garderobe-film', 300], ['Nieuwe collectie toevoegen (tot 8 items)', 75]],
    'Canva-sjablonen': [['Sjabloon geldvoucher', 75]]
  };
  const euro = n => '€' + n.toLocaleString('nl-NL', { minimumFractionDigits: n % 1 ? 2 : 0 });
  const regel = ([naam, p]) => '<li><span>' + naam + '</span><span>' + (window.ACTIE_LOOPT ? '<s>' + euro(p) + '</s> <b>' + euro(Math.round(p * 85) / 100) + '</b>' : '<b>' + euro(p) + '</b>') + '</span></li>';
  window.toonPrijzen = function (keuze) {
    const k = keuze.filter(n => PRIJZEN[n]); const lijst = k.length ? k : Object.keys(PRIJZEN);
    const extra = lijst.flatMap(n => EXTRA[n] || []);
    let h = '<h4>' + (window.ACTIE_LOOPT ? 'Jouw prijzen met 15% lanceringskorting' : 'Jouw prijzen') + '</h4><ul>' + lijst.map(n => regel(PRIJZEN[n])).join('') + '</ul>';
    if (extra.length) h += '<h4>Extra mogelijk</h4><ul>' + extra.map(regel).join('') + '</ul>';
    const los = [];
    if (lijst.includes('Logo') && lijst.includes('Instagramstijl')) los.push('Logo en Instagramstijl samen: €150 extra voordeel.');
    if (lijst.includes('Website') || lijst.includes('Webshop')) los.push('Onderhoud en hosting: €25 per maand.');
    if (lijst.includes('Webshop')) los.push('Producten toevoegen: €60 per uur.');
    if (window.ACTIE_LOOPT) los.push('De korting geldt voor elke volledige opdracht, zodra de offerte is getekend en de aanbetaling is gedaan. De volledige 15% gaat in één keer van de aanbetaling af.');
    los.push('Extra werk: €60 per uur. Bezoek op locatie: €0,35 per km plus parkeren.', 'Alle bedragen zijn exclusief btw. Je definitieve prijs staat in je offerte.');
    document.getElementById('prijsoverzicht').innerHTML = h + '<p class="klein">' + los.join(' ') + '</p>';
  };
})();
