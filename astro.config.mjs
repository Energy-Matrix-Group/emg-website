import node from '@astrojs/node';
import { defineConfig } from 'astro/config';
import { SITE_URL } from './src/data/site.js';

export default defineConfig({
  site: SITE_URL,
  redirects: { '/sitemap_index.xml': '/sitemap.xml', '/page-sitemap.xml': '/sitemap.xml' },
  // Spaces between inline elements show on these pages, so the HTML is left as written.
  compressHTML: false,
  adapter: node({ mode: 'standalone' }),
});
