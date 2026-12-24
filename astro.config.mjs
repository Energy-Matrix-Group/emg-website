import node from '@astrojs/node';
import { defineConfig } from 'astro/config';
import { SITE_URL } from './src/data/site.js';

export default defineConfig({
  site: SITE_URL,
  redirects: { '/sitemap_index.xml': '/sitemap.xml', '/page-sitemap.xml': '/sitemap.xml' },
  // Spaces between inline elements show on these pages, so the HTML is left as written.
  compressHTML: false,
  // The built site answers on every address, as a host needs. HOST changes it. `npm run dev` stays on this machine.
  server: ({ command }) => ({ host: command !== 'dev' }),
  adapter: node({ mode: 'standalone' }),
});
