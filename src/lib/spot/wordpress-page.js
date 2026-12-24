// The figures as the WordPress site publishes them: a script variable on its spot market page, `var gasData = {...}`.
// The National Energy Markets dashboard reads the same variable (its server/app/feeds/emg-spot.js). This works only
// while WordPress is still online somewhere; see "Spot market figures" in README.md for what happens after that.
import { checkFigures } from './figures.js';

export const WORDPRESS_PAGE = 'https://www.energymatrix.com.au/gas-spot-market/';
// Every page this site makes carries this tag, so it can tell when the address now leads back to itself.
export const OWN_TAG = '<meta name="generator" content="emg-website">';

// The object after `var gasData =`, found by matching its braces outside strings, then read as JSON.
export function readGasData(html) {
  const marker = html.indexOf('var gasData =');
  const start = marker < 0 ? -1 : html.indexOf('{', marker);
  if (start < 0) throw new Error('the page has no market data (var gasData)');
  let depth = 0;
  let quoted = false;
  for (let i = start; i < html.length; i += 1) {
    const ch = html[i];
    if (quoted) {
      if (ch === '\\') i += 1;
      else if (ch === '"') quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return JSON.parse(html.slice(start, i + 1));
    }
  }
  throw new Error('the page\'s market data never ends');
}

export async function readWordpressFigures(url, { fetchImpl = fetch } = {}) {
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'emg-website' } });
  if (!response.ok) throw new Error(`the page answered ${response.status}`);
  const html = await response.text();
  if (html.includes(OWN_TAG)) throw new Error('the page is this website, not WordPress. Clear SPOT_PAGE_URL');
  return checkFigures(readGasData(html));
}
