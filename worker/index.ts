// Worker di Cloudflare davanti ai file statici: gestisce solo /api/* e /ingest/* (vedi run_worker_first in wrangler.jsonc).
// POST /api/contact: richiesta dal form contatti (type "inquiry"), della brochure (type "brochure")
// o di un film completo dal riquadro dei Wedding Films (type "film": nomi, luogo, telefono, email e film scelto),
// inviata ai titolari con Resend. Nessun dato personale nei log.

interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  RESEND_API_KEY?: string; // segreto su Cloudflare (Settings → Variables and Secrets)
  CONTACT_TO?: string; // facoltativo: destinatario diverso da info@
}

const TO = 'info@pandawedding.it';
const FROM = 'PandA Wedding <sito@pandawedding.it>';
const MAX_BODY = 20_000; // byte: il form ne usa molti meno
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Campi del form (nomi come in Contact.astro) con l'etichetta usata nell'email ai titolari
const FIELDS = [
  ['names', 'Nomi'],
  ['email', 'Email'],
  ['date', 'Data del matrimonio'],
  ['venue', 'Location'],
  ['phone', 'Telefono'],
  ['planner', 'Wedding planner'],
  ['message', 'Messaggio'],
] as const;
type FieldName = (typeof FIELDS)[number][0];

// Link diretto alla chat WhatsApp, solo se il prefisso è certo: +…, 00…, oppure un cellulare italiano (3xx…)
function whatsappLine(phone: string): string {
  const digits = phone.replace(/\(0\)/g, '').replace(/\D/g, '');
  const number = phone.trim().startsWith('+')
    ? digits
    : digits.startsWith('00')
      ? digits.slice(2)
      : /^3\d{8,9}$/.test(digits)
        ? `39${digits}`
        : '';
  return /^[1-9]\d{7,14}$/.test(number) ? `\nWhatsApp: https://wa.me/${number}` : '';
}

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

// Testo pulito: niente caratteri di controllo (tranne gli a capo nel messaggio) e lunghezza massima
const clean = (v: unknown, max: number, multiline = false) =>
  typeof v === 'string'
    ? v
        .replace(multiline ? /[^\S\n]+/g : /\s+/g, ' ')
        .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '')
        .trim()
        .slice(0, max)
    : '';

async function handleContact(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'method' });

  // Solo dal sito stesso: l'Origin deve coincidere con l'host della richiesta
  const origin = request.headers.get('Origin');
  if (!origin || new URL(origin).host !== new URL(request.url).host) return json(403, { error: 'origin' });

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json(413, { error: 'size' });
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw);
  } catch {
    return json(400, { error: 'json' });
  }

  // Honeypot compilato = bot: risposta positiva ma nessun invio
  if (clean(data.company, 200)) return json(200, { ok: true });

  const type = data.type === 'brochure' || data.type === 'film' ? data.type : 'inquiry';
  const lang = data.lang === 'it' ? 'it' : 'en';
  const f = Object.fromEntries(
    FIELDS.map(([name]) => [name, clean(data[name], name === 'message' ? 5000 : 200, name === 'message')]),
  ) as Record<FieldName, string>;
  const film = clean(data.film, 200);

  if (!EMAIL_RE.test(f.email)) return json(400, { error: 'email' });
  // Form contatti: obbligatori nomi, email, location, data e telefono; planner e messaggio facoltativi
  if (type === 'inquiry' && (!f.names || !f.venue || !f.date || !f.phone)) return json(400, { error: 'required' });
  // Film e brochure: il telefono è obbligatorio nei riquadri; qui non blocca, per non perdere chi ha ancora aperta la pagina vecchia
  if (type === 'film' && (!f.names || !f.venue)) return json(400, { error: 'required' });

  if (!env.RESEND_API_KEY) {
    console.error('RESEND_API_KEY mancante: richiesta non inviata');
    return json(500, { error: 'config' });
  }

  const language = lang === 'it' ? 'italiano' : 'inglese';
  const subject =
    type === 'brochure'
      ? `Richiesta brochure: ${f.email}`
      : type === 'film'
        ? `Richiesta film completo: ${f.names} · ${f.venue}${film ? ` · ${film}` : ''}`
        : `Nuova richiesta: ${f.names} · ${f.venue}${f.date ? ` · ${f.date}` : ''}`;
  const phone = `Telefono: ${f.phone || 'non indicato'}${whatsappLine(f.phone)}`;
  const text =
    type === 'brochure'
      ? `Richiesta della brochure dal sito (pagina in ${language}).\n\n${phone}\nEmail: ${f.email}\n\nLa brochure va inviata di persona: scrivi su WhatsApp o rispondi a questa email.`
      : type === 'film'
        ? `Richiesta di un film completo dal riquadro "Watch a full film" (pagina in ${language}).\n\n` +
          `Nomi: ${f.names}\nDove si sposano: ${f.venue}\n${phone}\nEmail: ${f.email}\n` +
          (film ? `Film scelto: ${film}\n` : 'Film scelto: nessuno in particolare (uno simile al loro matrimonio)\n') +
          `\nScrivi su WhatsApp o rispondi a questa email per mandare il link privato del film.`
      : `Nuova richiesta dal form contatti del sito (pagina in ${language}).\n\n` +
        FIELDS.filter(([name]) => name !== 'message' && f[name])
          .map(([name, label]) => `${label}: ${f[name]}`)
          .join('\n') +
        whatsappLine(f.phone) +
        (f.message ? `\n\nMessaggio:\n${f.message}` : '\n\nNessun messaggio.') +
        `\n\nRispondi a questa email per scrivere direttamente alla coppia.`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [env.CONTACT_TO || TO], reply_to: f.email, subject, text }),
  });
  if (!res.ok) {
    // Solo lo stato: il corpo dell'errore di Resend può riportare l'indirizzo
    console.error(`Resend ha risposto ${res.status}`);
    return json(502, { error: 'send' });
  }
  return json(200, { ok: true });
}

// Proxy di PostHog sul dominio del sito (/ingest): gli ad-blocker non bloccano le richieste e i dati
// non si perdono. Lo script parte solo dopo "Accetta" nel banner, quindi senza consenso qui non arriva nulla.
// Ai server di PostHog Cloud EU non passano i cookie del sito; l'IP del visitatore sì, per la geolocalizzazione.
const POSTHOG_API = 'eu.i.posthog.com';
const POSTHOG_ASSETS = 'eu-assets.i.posthog.com';

async function proxyPostHog(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.slice('/ingest'.length) || '/';
  const host = path.startsWith('/static/') ? POSTHOG_ASSETS : POSTHOG_API;
  const target = new URL(path + url.search, `https://${host}`);
  const headers = new Headers(request.headers);
  headers.delete('cookie');
  headers.set('host', host);
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) headers.set('X-Forwarded-For', ip);
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  return fetch(target, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    redirect: 'manual',
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/contact') {
      try {
        return await handleContact(request, env);
      } catch {
        return json(500, { error: 'server' });
      }
    }
    if (pathname.startsWith('/api/')) return json(404, { error: 'not_found' });
    if (pathname === '/ingest' || pathname.startsWith('/ingest/')) return proxyPostHog(request);
    return env.ASSETS.fetch(request);
  },
};
