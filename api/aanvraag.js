// Stuurt een aanvraag van het formulier naar de zakelijke mailbox via Resend.
const AAN = 'info@studionova-creative.nl';
const VAN = 'Studio Nova website <aanvraag@studionova-creative.nl>';
const HOSTS = /^https:\/\/(www\.)?studionova-creative\.(nl|com)$|^https:\/\/studionova[a-z0-9-]*\.vercel\.app$/;
const DIENSTEN = ['Website', 'Webshop', 'Logo', 'Complete huisstijl', 'Complete Instagram-branding', 'Iets anders'];
const LOGO = ['Ja, dat wil ik behouden', 'Ja, dat wil ik vernieuwen', 'Nee, nog niet'];
const AI = ['Ja, ik sta open voor AI-beelden.', 'Ja, zolang de beelden er natuurlijk en realistisch uitzien.', 'Alleen na overleg. Ik wil vooraf weten waarvoor je AI wilt gebruiken.', 'Nee, ik wil geen AI-gegenereerde beelden.', 'Ik weet het nog niet. Dit bespreek ik graag tijdens de intake.'];
const TYPES = { logo: /\.(png|jpe?g|webp|heic|svg|pdf|ai|eps)$/i, voorbeeld: /\.(png|jpe?g|webp|heic)$/i };
const MAIL = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/;

const regel = (v, max) => String(v || '').slice(0, max).replace(/[\r\n]+/g, ' ').trim();
const alinea = (v, max) => String(v || '').slice(0, max).trim();

module.exports = async (req, res) => {
  const klaar = (code, fout) => res.status(code).json(fout ? { ok: false, fout } : { ok: true });
  if (req.method !== 'POST') return klaar(405, 'methode');
  if (req.headers.origin && !HOSTS.test(req.headers.origin)) return klaar(403, 'herkomst');
  let data;
  try { data = req.body; } catch (e) { return klaar(400, 'invoer'); }
  if (!data || typeof data !== 'object') return klaar(400, 'invoer');
  if (data.website_url) return klaar(200); // verborgen veld: alleen robots vullen dit in

  const diensten = DIENSTEN.filter(d => Array.isArray(data.diensten) && data.diensten.includes(d));
  const wensen = data.wensen || {};
  const w = {
    bedrijf: regel(data.bedrijf, 150), doet: alinea(data.doet, 2000), voornaam: regel(data.voornaam, 80), achternaam: regel(data.achternaam, 80),
    email: regel(data.email, 200), tel: regel(data.tel, 40), anders: alinea(data.anders, 3000), vbLink: regel(data.vbLink, 500), vbUitleg: alinea(data.vbUitleg, 2000)
  };
  const adres = ['straat', 'huisnummer', 'toevoeging', 'postcode', 'plaats'].reduce((a, k) => (a[k] = regel(data[k], 150), a), {});
  const opLocatie = data.vorm === 'Op locatie';
  if (!diensten.length || !w.bedrijf || !w.doet || !w.voornaam || !w.achternaam || !MAIL.test(w.email) || w.tel.replace(/\D/g, '').length < 8 ||
    !LOGO.includes(data.logo) || !AI.includes(data.ai) || !(opLocatie || data.vorm === 'Telefonisch') ||
    (opLocatie && !(adres.straat && adres.huisnummer && adres.postcode && adres.plaats)) ||
    (diensten.includes('Iets anders') && !w.anders) || diensten.some(d => d !== 'Iets anders' && !alinea(wensen[d], 3000))) return klaar(400, 'invoer');

  const bestanden = (Array.isArray(data.bestanden) ? data.bestanden : []).slice(0, 2);
  let grootte = 0;
  const bijlagen = [];
  for (const b of bestanden) {
    const soort = b && b.soort, inhoud = String((b && b.inhoud) || '');
    if (!TYPES[soort] || (soort === 'logo' && data.logo === LOGO[2])) continue;
    const naam = regel(b.naam, 120).replace(/[\\/]/g, '_');
    if (!TYPES[soort].test(naam) || !/^[A-Za-z0-9+/]+=*$/.test(inhoud)) return klaar(400, 'bestand');
    grootte += inhoud.length * 0.75;
    bijlagen.push({ filename: soort + '-' + naam, content: inhoud });
  }
  if (grootte > 3.2 * 1024 * 1024) return klaar(413, 'te groot');
  const sleutel = process.env.RESEND_API_KEY;
  if (!sleutel) return klaar(503, 'niet ingesteld');

  const namen = soort => bijlagen.filter(b => b.filename.startsWith(soort + '-')).map(b => b.filename).join(', ');
  const delen = [
    ['CONTACT', 'Naam: ' + w.voornaam + ' ' + w.achternaam, 'E-mail: ' + w.email, 'Telefoon: ' + w.tel],
    ['KENNISMAKEN', data.vorm, ...(opLocatie ? [adres.straat + ' ' + adres.huisnummer + (adres.toevoeging ? ' ' + adres.toevoeging : ''), adres.postcode + ' ' + adres.plaats] : [])],
    ['BEDRIJF', 'Naam: ' + w.bedrijf, 'Wat en voor wie: ' + w.doet, 'Logo: ' + data.logo, 'Geüpload logo: ' + (namen('logo') || 'geen')],
    ['GEKOZEN DIENSTEN', diensten.join(', ')],
    ...diensten.map(d => [d.toUpperCase(), d === 'Iets anders' ? w.anders : alinea(wensen[d], 3000)]),
    ['VOORBEELDEN', 'Link: ' + (w.vbLink || 'geen'), 'Afbeelding: ' + (namen('voorbeeld') || 'geen'), 'Toelichting: ' + (w.vbUitleg || 'geen')],
    ['AI-BEELDEN', data.ai]
  ];
  const mail = {
    from: VAN, to: [AAN], reply_to: w.email,
    subject: 'Nieuwe intake: ' + diensten.join(', ') + ' (' + w.voornaam + ' ' + w.achternaam + ', ' + w.bedrijf + ')',
    text: delen.map(d => d.join('\n')).join('\n\n')
  };
  if (bijlagen.length) mail.attachments = bijlagen;
  const headers = { Authorization: 'Bearer ' + sleutel, 'Content-Type': 'application/json' };
  // zelfde aanvraag opnieuw (bijvoorbeeld na een trage verbinding) komt maar één keer aan
  if (/^[a-z0-9]{10,30}$/.test(data.kenmerk || '')) headers['Idempotency-Key'] = 'intake-' + data.kenmerk;
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers, body: JSON.stringify(mail) });
    if (!r.ok) { console.error('Resend', r.status, await r.text()); return klaar(502, 'verzenden'); }
  } catch (e) { console.error(e); return klaar(502, 'verzenden'); }
  return klaar(200);
};
