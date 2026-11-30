// Worker separato per i redirect 301 al lancio (non fa parte del sito: si pubblica solo al lancio,
// con `npx wrangler deploy -c redirects/wrangler.jsonc`, quando i domini sono su Cloudflare).
//
// - Vecchio sito Squarespace (pandabrosproductions.com, con e senza www): ogni pagina
//   va alla pagina più vicina del nuovo sito italiano, il resto alla home italiana.
// - pandawedding.it senza www: stesso percorso su www.pandawedding.it.

export const TARGET = 'https://www.pandawedding.it';

// Pagine del vecchio sito (sitemap Squarespace del 30/11/2026) → nuovo sito.
// Chiavi in minuscolo, senza barra finale. L'indirizzo con "keidi" è un refuso del vecchio
// sito (la pagina parla di Heidi e Jukka) ma è quello indicizzato da Google: va tenuto così.
export const OLD_PAGES: Record<string, string> = {
  '/': '/it/',
  '/home': '/it/',
  '/film': '/it/#films',
  '/foto': '/it/#portfolio',
  '/inspiration': '/it/#portfolio',
  '/foto/matrimonio-keidi-e-jukka-villa-la-zambonina-verona': '/it/real-weddings/heidi-jukka/',
  '/foto/matrimonio-silvia-e-enrico-villa-ormaneto-cerea-verona': '/it/#real-weddings',
  '/foto/matrimonio-kathryn-e-peter-relais-maria-vittoria-custoza-verona': '/it/#real-weddings',
  '/foto/matrimonio-di-elisabeth-e-cesare-residenza-zinnenberg-bolzano-k6ye9': '/it/#real-weddings',
  '/chisiamo': '/it/#about',
  '/contatti': '/it/#contatti',
  '/faq': '/it/servizi/',
  '/drone': '/it/servizi/',
  '/privacy-e-cookies': '/it/privacy/',
  '/life': '/it/',
  '/branding': '/it/',
  '/more': '/it/',
};

const OLD_HOSTS = new Set(['pandabrosproductions.com', 'www.pandabrosproductions.com']);

/** Dove mandare una richiesta, oppure null se l'host non è gestito qui */
export function redirectFor(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  if (OLD_HOSTS.has(host)) {
    let path = url.pathname;
    try {
      path = decodeURIComponent(path);
    } catch {} // indirizzo malformato: resta com'è e va alla home
    path = path.toLowerCase().replace(/\/+$/, '') || '/';
    return TARGET + (OLD_PAGES[path] ?? '/it/');
  }
  if (host === 'pandawedding.it') return TARGET + url.pathname + url.search;
  return null;
}

export default {
  async fetch(request: Request): Promise<Response> {
    const location = redirectFor(new URL(request.url));
    if (!location) return new Response('Not found', { status: 404 });
    return new Response(null, {
      status: 301,
      headers: { Location: location, 'Cache-Control': 'public, max-age=86400' },
    });
  },
};
