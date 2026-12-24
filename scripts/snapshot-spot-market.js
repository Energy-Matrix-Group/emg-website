// npm run spot:snapshot. Reads the WordPress spot market page and rewrites data/spot-market/*.csv from it.
import { writeCsvFigures } from '../src/lib/spot/csv-files.js';
import { labelOf } from '../src/lib/spot/figures.js';
import { WORDPRESS_PAGE, readWordpressFigures } from '../src/lib/spot/wordpress-page.js';

const url = process.argv[2] ?? WORDPRESS_PAGE;
const figures = await readWordpressFigures(url);
await writeCsvFigures(figures);
console.log(`Wrote data/spot-market from ${url}: prices to ${figures.daily_price.at(-1).Month}, auctions to ${labelOf(figures.bid_scheduled_months.at(-1).period)}.`);
