// Brochure PDF di Servizi e FAQ (EN e IT), senza prezzi.
// Uso: npm run brochure:pdf  →  file in brochure/ (esclusa da git, si invia di persona)
// 1. build di Astro con BROCHURE_PDF=1 in una cartella a parte (le pagine di stampa non vanno mai in dist/)
// 2. piccolo server statico locale
// 3. Edge o Chrome headless stampano ogni pagina in PDF (A4, senza intestazioni)
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const outDir = join(root, '.brochure-build');
const pdfDir = join(root, 'brochure');
const files = { en: 'PandA-Wedding-services-faq.pdf', it: 'PandA-Wedding-servizi-faq.pdf' };

const browsers = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];
const browser = process.env.BROWSER_PATH ?? browsers.find(existsSync);
if (!browser) throw new Error('Edge o Chrome non trovati: indica il percorso con BROWSER_PATH');

console.log('Build delle pagine di stampa…');
rmSync(outDir, { recursive: true, force: true });
execFileSync(process.execPath, [join(root, 'node_modules/astro/bin/astro.mjs'), 'build', '--outDir', outDir], {
  cwd: root,
  stdio: ['ignore', 'ignore', 'inherit'],
  env: { ...process.env, BROCHURE_PDF: '1' },
});

const types = { '.html': 'text/html', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.css': 'text/css', '.js': 'text/javascript' };
const server = createServer((req, res) => {
  let path = join(outDir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
  if (!existsSync(path)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(readFileSync(path));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const { port } = server.address();

mkdirSync(pdfDir, { recursive: true });
for (const [lang, file] of Object.entries(files)) {
  const pdf = join(pdfDir, file);
  const profile = join(outDir, `.profile-${lang}`);
  // Processo asincrono: il server statico gira in questo stesso processo e deve poter rispondere
  await new Promise((done, fail) => {
    const child = spawn(browser, [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      `--user-data-dir=${profile}`,
      '--no-pdf-header-footer',
      '--virtual-time-budget=15000',
      `--print-to-pdf=${pdf}`,
      `http://127.0.0.1:${port}/brochure-pdf/${lang}/`,
    ]);
    child.on('error', fail);
    child.on('exit', (code) => (code === 0 ? done() : fail(new Error(`Stampa ${lang} fallita (codice ${code})`))));
  });
  console.log(`✓ ${pdf} (${Math.round(statSync(pdf).size / 1024)} KB)`);
}

server.close();
rmSync(outDir, { recursive: true, force: true });
