import { IS_LIVE, SITE_URL } from '../data/site.js';
export const GET = () => new Response(IS_LIVE ? `User-agent: *\nDisallow:\n\nSitemap: ${SITE_URL}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
