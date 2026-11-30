// Controllo dei redirect del lancio: node redirects/check.mjs (dopo npm run build)
// Verifica ogni vecchia pagina, alcuni casi limite e che le destinazioni esistano in dist/.
import { existsSync, readFileSync } from 'node:fs';
import worker, { OLD_PAGES, TARGET, redirectFor } from './index.ts';

let failed = 0;
const expect = (label, got, want) => {
  const ok = got === want;
  if (!ok) failed++;
  console.log(`${ok ? 'ok ' : 'NO '} ${label} → ${got}${ok ? '' : `  (atteso ${want})`}`);
};

for (const [path, dest] of Object.entries(OLD_PAGES)) {
  expect(`www.pandabrosproductions.com${path}`, redirectFor(new URL(`https://www.pandabrosproductions.com${path}`)), TARGET + dest);
}
const cases = [
  ['https://pandabrosproductions.com/film', '/it/#films'],
  ['https://www.pandabrosproductions.com/FOTO/', '/it/#portfolio'],
  ['https://www.pandabrosproductions.com/contatti?utm_source=x', '/it/#contatti'],
  ['https://www.pandabrosproductions.com/pagina-che-non-esiste', '/it/'],
  ['https://www.pandabrosproductions.com/%E0%A4%A', '/it/'],
  ['https://pandawedding.it/it/servizi/?a=1', '/it/servizi/?a=1'],
];
for (const [from, dest] of cases) expect(from, redirectFor(new URL(from)), TARGET + dest);
expect('www.pandawedding.it (non gestito)', redirectFor(new URL('https://www.pandawedding.it/')), null);

const res = await worker.fetch(new Request('https://www.pandabrosproductions.com/chisiamo'));
expect('risposta HTTP', `${res.status} ${res.headers.get('Location')}`, `301 ${TARGET}/it/#about`);

// Le destinazioni devono esistere nel sito generato (pagina e ancora)
for (const dest of new Set(Object.values(OLD_PAGES))) {
  const [path, anchor] = dest.split('#');
  const file = `dist${path}index.html`;
  const ok = existsSync(file) && (!anchor || readFileSync(file, 'utf8').includes(`id="${anchor}"`));
  expect(`destinazione ${dest}`, ok ? 'esiste' : 'manca', 'esiste');
}

console.log(failed ? `\n${failed} controlli falliti` : '\nTutti i redirect sono corretti.');
process.exit(failed ? 1 : 0);
