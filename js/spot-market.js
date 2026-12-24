// The Market data tabs on /gas-spot-market/. The figures come from data/trading.csv and data/auctions.csv, and the
// invitations from data/invitations.csv. README.md says how to add a month.
import { drawSpotMarket } from './spot-charts.js';
import { readAuctions, readTrading, spotFigures } from './spot-figures.js';
import { showInvitations } from './invitations.js';

// Asks the server whether the file has changed, so a new month shows as soon as it is published.
async function read(name) {
  const response = await fetch(new URL(`../data/${name}`, import.meta.url), { cache: 'no-cache' });
  if (!response.ok) throw new Error(`data/${name} answered ${response.status}`);
  return response.text();
}

async function table(name, parse) {
  try {
    const { rows, problems } = parse(await read(name));
    for (const problem of problems) console.error(`data/${name}, ${problem}. That line is not shown.`);
    return rows;
  } catch (error) {
    console.error(error);
    return [];
  }
}

read('invitations.csv').then(showInvitations).catch((error) => console.error(error));
const [trading, auctions] = await Promise.all([table('trading.csv', readTrading), table('auctions.csv', readAuctions)]);
drawSpotMarket(spotFigures(trading, auctions));
