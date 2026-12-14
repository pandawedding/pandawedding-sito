// Josefin Sans 400 statico come TrueType (.ttf) per i campi dei PDF della brochure.
// Il PDF accetta solo font TrueType/OpenType "nudi": un .woff2 inserito così com'è si vede in Chrome,
// ma in molti altri lettori (pdf.js, anteprime di app e posta) le lettere diventano puntini.
// @fontsource ha solo .woff/.woff2: qui il .woff (tabelle compresse con zlib) torna un .ttf normale.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

export function josefinTtf(root) {
  const woff = readFileSync(join(root, 'node_modules/@fontsource/josefin-sans/files/josefin-sans-latin-400-normal.woff'));
  if (woff.toString('latin1', 0, 4) !== 'wOFF') throw new Error('Josefin: file .woff non valido');
  const flavor = woff.readUInt32BE(4);
  const numTables = woff.readUInt16BE(12);
  const tables = [];
  for (let i = 0; i < numTables; i++) {
    const e = 44 + i * 20;
    const offset = woff.readUInt32BE(e + 4);
    const compLength = woff.readUInt32BE(e + 8);
    const origLength = woff.readUInt32BE(e + 12);
    const raw = woff.subarray(offset, offset + compLength);
    tables.push({
      tag: woff.subarray(e, e + 4),
      checksum: woff.readUInt32BE(e + 16),
      data: compLength < origLength ? inflateSync(raw) : raw,
    });
  }
  // Intestazione sfnt + elenco tabelle (16 byte l'una), poi le tabelle allineate a 4 byte
  const pow = 2 ** Math.floor(Math.log2(numTables));
  const head = Buffer.alloc(12 + numTables * 16);
  head.writeUInt32BE(flavor, 0);
  head.writeUInt16BE(numTables, 4);
  head.writeUInt16BE(pow * 16, 6);
  head.writeUInt16BE(Math.log2(pow), 8);
  head.writeUInt16BE(numTables * 16 - pow * 16, 10);
  const parts = [head];
  let offset = head.length;
  tables.forEach((t, i) => {
    const r = 12 + i * 16;
    t.tag.copy(head, r);
    head.writeUInt32BE(t.checksum, r + 4);
    head.writeUInt32BE(offset, r + 8);
    head.writeUInt32BE(t.data.length, r + 12);
    const padded = Buffer.alloc(Math.ceil(t.data.length / 4) * 4);
    t.data.copy(padded);
    parts.push(padded);
    offset += padded.length;
  });
  return Buffer.concat(parts);
}
