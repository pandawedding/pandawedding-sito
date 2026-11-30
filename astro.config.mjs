// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { renameSync, rmdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// La 404 italiana deve stare in dist/it/404.html: Cloudflare serve la 404.html più vicina
// all'indirizzo richiesto (Astro la genera come it/404/index.html)
const italian404 = {
  name: 'italian-404',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const from = fileURLToPath(new URL('it/404/index.html', dir));
      renameSync(from, fileURLToPath(new URL('it/404.html', dir)));
      rmdirSync(fileURLToPath(new URL('it/404/', dir)));
    },
  },
};

export default defineConfig({
  site: 'https://www.pandawedding.it',
  // Inglese principale su "/", italiano su "/it/"
  i18n: {
    locales: ['en', 'it'],
    defaultLocale: 'en',
    routing: { prefixDefaultLocale: false },
  },
  // Foto nel testo di guide e diari: più misure, il telefono scarica quella adatta allo schermo
  image: {
    layout: 'constrained',
    responsiveStyles: false,
    breakpoints: [640, 960],
  },
  integrations: [italian404],
  vite: {
    plugins: [tailwindcss()],
  },
});
