// Brochure PDF di Servizi, FAQ e listino (EN e IT), più la versione senza prezzi (…-no-prices / …-senza-prezzi).
// Uso: npm run brochure:pdf  →  file in brochure/ (esclusa da git, si invia di persona)
// I prezzi sono campi compilabili: si apre il PDF in Edge o Acrobat, si scrive l'offerta del cliente
// e si salva una copia. Valori di partenza facoltativi in brochure/listino.json (mai nel repository).
// 1. build di Astro con BROCHURE_PDF=1 in una cartella a parte (le pagine di stampa non vanno mai in dist/)
// 2. piccolo server statico locale
// 3. Edge o Chrome headless stampano ogni pagina in PDF (A4, senza intestazioni)
// 4. pdf-lib aggiunge i campi compilabili sopra i riquadri vuoti del listino (posizioni lette dalla pagina)
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { PDFDocument, TextAlignment, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

const root = resolve(import.meta.dirname, '..');
const outDir = join(root, '.brochure-build');
const pdfDir = join(root, 'brochure');
// Per ogni lingua: con il listino compilabile e senza prezzi (servizi ed extra come semplice elenco)
const files = {
  en: 'PandA-Wedding-services-faq.pdf',
  it: 'PandA-Wedding-servizi-faq.pdf',
  'en-list': 'PandA-Wedding-services-faq-no-prices.pdf',
  'it-list': 'PandA-Wedding-servizi-faq-senza-prezzi.pdf',
};

// Prezzi di partenza facoltativi, per id del servizio: { "photography": "€ …", "client": "…" }
const defaultsFile = join(pdfDir, 'listino.json');
const defaults = existsSync(defaultsFile) ? JSON.parse(readFileSync(defaultsFile, 'utf8')) : {};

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
  const url = `http://127.0.0.1:${port}/brochure-pdf/${lang}/`;
  const base = ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${join(outDir, `.profile-${lang}`)}`, '--virtual-time-budget=15000'];
  await run([...base, '--no-pdf-header-footer', `--print-to-pdf=${pdf}`, url]);
  if (lang.endsWith('-list')) {
    console.log(`✓ ${pdf} (${Math.round(statSync(pdf).size / 1024)} KB)`);
    continue; // senza prezzi: nessun campo da compilare
  }
  // La pagina scrive le posizioni dei riquadri del listino in <script id="pdf-fields">
  const dom = await run([...base, '--dump-dom', url]);
  const json = dom.match(/<script type="application\/json" id="pdf-fields">(.*?)<\/script>/s)?.[1];
  if (!json) throw new Error(`Posizioni dei campi non trovate (${lang})`);
  await addFields(pdf, JSON.parse(json), lang);
  console.log(`✓ ${pdf} (${Math.round(statSync(pdf).size / 1024)} KB)`);
}

server.close();
rmSync(outDir, { recursive: true, force: true });

// Avvia il browser (in modo asincrono: il server statico gira in questo stesso processo) e restituisce stdout
function run(args) {
  return new Promise((done, fail) => {
    const child = spawn(browser, args);
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.on('error', fail);
    child.on('exit', (code) => (code === 0 ? done(out) : fail(new Error(`Il browser è uscito con codice ${code}`))));
  });
}

// Campi compilabili trasparenti sopra i riquadri .slot del listino
async function addFields(file, layout, lang) {
  const doc = await PDFDocument.load(readFileSync(file));
  // Josefin Sans come nella brochure, ma a peso fisso (400, da @fontsource): la versione variabile
  // nei campi veniva mostrata sottilissima e misurata male. Intera (subset: false) perché si possa scrivere qualsiasi lettera
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(readFileSync(join(root, 'node_modules/@fontsource/josefin-sans/files/josefin-sans-latin-400-normal.woff2')), { subset: false });
  const form = doc.getForm();
  const pt = 0.75; // 1 px CSS = 0,75 pt PDF
  for (const f of layout.fields) {
    const pageIndex = Math.floor(f.y / layout.pageHeight);
    const page = doc.getPage(pageIndex);
    const top = f.y - pageIndex * layout.pageHeight;
    // le righe di dettaglio sotto i servizi restano allineate al testo della descrizione
    const inset = f.name.startsWith('detail-') ? 0 : 12;
    const field = form.createTextField(`${lang}.${f.name}`);
    if (f.multiline) field.enableMultiline();
    field.setAlignment(f.align === 'right' ? TextAlignment.Right : TextAlignment.Left);
    const value = defaults[f.name.replace(/^price-/, '')] ?? defaults[f.name];
    if (value) field.setText(String(value));
    field.addToPage(page, {
      x: (f.x + inset) * pt,
      y: page.getHeight() - (top + f.h - (f.multiline ? inset / 2 : 0)) * pt,
      width: (f.w - inset * 2) * pt,
      height: (f.h - (f.multiline ? inset : 0)) * pt,
      font,
      // prezzi in rosso (#FF4040), cliente e note in bianco (#F5F5F7)
      textColor: f.name.startsWith('price-') ? rgb(1, 0.251, 0.251) : rgb(0.961, 0.961, 0.969),
      // trasparente: senza questi due valori pdf-lib mette fondo bianco e bordo nero
      backgroundColor: undefined,
      borderColor: undefined,
      borderWidth: 0,
    });
    field.setFontSize(f.size);
  }
  form.updateFieldAppearances(font);
  writeFileSync(file, await doc.save());
}
