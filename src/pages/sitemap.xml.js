import { pages } from '../data/pages.js';
import { absolute } from '../lib/head.js';

// The news articles and case studies are left out, and marked noindex, as they were on WordPress. To let search
// engines have one, set "index" to true in its file in src/content/pages.
export function GET() {
  const urls = pages.filter((page) => page.index).map((page) => `<url><loc>${absolute(page.path)}</loc><lastmod>${page.modified}</lastmod></url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`, { headers: { 'content-type': 'application/xml' } });
}
