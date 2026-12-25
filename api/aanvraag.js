// Stuurt een aanvraag van het formulier naar de zakelijke mailbox via Resend.
const AAN = 'info@studionova-creative.nl';
const VAN = 'Studio Nova website <aanvraag@studionova-creative.nl>';
const HOSTS = /^https:\/\/(www\.)?studionova-creative\.(nl|com)$|^https:\/\/studionova[a-z0-9-]*\.vercel\.app$/;
const VELDEN = [['interesse', 'Interesse', 200], ['naam', 'Naam', 100], ['email', 'E-mail', 200], ['bedrijf', 'Bedrijf', 150], ['tel', 'Telefoon', 40],
  ['budget', 'Budget', 60], ['vorm', 'Intake', 40], ['plaats', 'Plaats', 100], ['moment', 'Voorkeur moment', 40], ['bericht', 'Bericht', 4000]];

module.exports = async (req, res) => {
  const klaar = (code, fout) => res.status(code).json(fout ? { ok: false, fout } : { ok: true });
  if (req.method !== 'POST') return klaar(405, 'methode');
  if (req.headers.origin && !HOSTS.test(req.headers.origin)) return klaar(403, 'herkomst');
  let data;
  try { data = req.body; } catch (e) { return klaar(400, 'invoer'); }
  if (!data || typeof data !== 'object') return klaar(400, 'invoer');
  if (data.website_url) return klaar(200); // verborgen veld: alleen robots vullen dit in

  const w = {};
  for (const [k, , max] of VELDEN) {
    const v = String(data[k] || '').slice(0, max);
    w[k] = (k === 'bericht' ? v : v.replace(/[\r\n]+/g, ' ')).trim();
  }
  if (w.naam.length < 2 || !/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(w.email)) return klaar(400, 'invoer');
  const sleutel = process.env.RESEND_API_KEY;
  if (!sleutel) return klaar(503, 'niet ingesteld');

  const tekst = VELDEN.map(([k, label]) => label + ': ' + (w[k] || '-')).join('\n');
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + sleutel, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: VAN, to: [AAN], reply_to: w.email, subject: 'Nieuwe aanvraag: ' + (w.interesse || 'nog niet gekozen') + ' (' + w.naam + ')', text: tekst })
    });
    if (!r.ok) { console.error('Resend', r.status, await r.text()); return klaar(502, 'verzenden'); }
  } catch (e) { console.error(e); return klaar(502, 'verzenden'); }
  return klaar(200);
};
