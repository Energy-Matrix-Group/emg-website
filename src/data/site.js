// The address the site is published at, for canonical links, the sitemap and link previews.
export const SITE_URL = 'https://www.energymatrix.com.au';
export const SITE_NAME = 'The Energy Matrix Group';
export const TAG_MANAGER_ID = 'GTM-525JC6X7';

// Set SITE_LIVE=true when building the public site. Without it, search engines are told to keep out and Google Tag
// Manager is left off, so a test copy is not indexed and does not add to the real site's figures.
export const IS_LIVE = process.env.SITE_LIVE === 'true';
