// Copia per il cliente di una brochure compilata: i campi del listino diventano testo fisso
// (niente riquadro grigio di Edge/Chrome, non più modificabili), link e qualità restano uguali.
// Uso: npm run brochure:flatten -- "brochure/PandA-Wedding-servizi-faq.pdf"  →  …-client.pdf accanto all'originale
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { PDFDocument } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

const root = resolve(import.meta.dirname, '..');
const files = process.argv.slice(2);
if (!files.length) {
  console.error('Indica il PDF compilato: npm run brochure:flatten -- "percorso/del/file.pdf"');
  process.exit(1);
}

for (const file of files) {
  const doc = await PDFDocument.load(readFileSync(file));
  doc.registerFontkit(fontkit);
  // stesso font dei campi (vedi make-brochure-pdf.mjs); colori e dimensioni restano quelli di ogni campo
  const font = await doc.embedFont(readFileSync(join(root, 'node_modules/@fontsource/josefin-sans/files/josefin-sans-latin-400-normal.woff2')), { subset: false });
  const form = doc.getForm();
  form.updateFieldAppearances(font);
  form.flatten();
  const out = file.replace(/(\.pdf)?$/i, '-client.pdf');
  writeFileSync(out, await doc.save());
  console.log(`✓ ${out}`);
}
