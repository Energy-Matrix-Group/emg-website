// Holds the spot market figures the site is showing, and keeps them current in the background. A visitor never waits
// on WordPress or the database for more than FIRST_WAIT_MS, and a failed read leaves the last good figures up.
import { readCsvFigures } from './csv-files.js';
import { addDatabasePrices, databaseIsSet, readDatabasePrices } from './database.js';
import { WORDPRESS_PAGE, readWordpressFigures } from './wordpress-page.js';

const REFRESH_MS = 6 * 60 * 60 * 1000; // The figures change once a month.
const RETRY_MS = 15 * 60 * 1000;
const FIRST_WAIT_MS = 4000;

export function createSpotStore({ env = process.env, readFiles = readCsvFigures, readPage = readWordpressFigures, readPrices = readDatabasePrices, log = console } = {}) {
  const pageUrl = (env.SPOT_PAGE_URL ?? WORDPRESS_PAGE).trim();
  let lastPage = null;
  let current = null;
  let first = null;

  async function refresh() {
    const errors = {};
    const attempt = async (name, read) => {
      try {
        return await read();
      } catch (error) {
        errors[name] = String(error?.message ?? error);
        log.error(`Spot market: could not read the ${name}. ${errors[name]}`);
        return null;
      }
    };
    const [page, prices] = await Promise.all([
      pageUrl ? attempt('page', () => readPage(pageUrl)) : null,
      databaseIsSet(env) ? attempt('database', () => readPrices(env)) : null,
    ]);
    lastPage = page ?? lastPage;
    const from = lastPage ? ['page'] : ['files'];
    let figures = lastPage ?? await readFiles();
    if (prices) {
      figures = addDatabasePrices(figures, prices, { replace: !lastPage });
      from.push('database');
    }
    current = { figures, from, readAt: new Date().toISOString(), failed: Object.keys(errors) };
    return Object.keys(errors).length === 0;
  }

  async function run() {
    let ok = false;
    try {
      ok = await refresh();
    } catch (error) {
      log.error(`Spot market: refresh failed. ${error?.message ?? error}`);
    }
    setTimeout(run, ok ? REFRESH_MS : RETRY_MS).unref();
  }

  return {
    refresh,
    // { figures, from, readAt, failed }: the figures, which sources they came from, and which could not be read.
    async get() {
      if (current) return current;
      first ??= run();
      await Promise.race([first, new Promise((resolve) => { setTimeout(resolve, FIRST_WAIT_MS).unref(); })]);
      return current ?? { figures: await readFiles(), from: ['files'], readAt: null, failed: [] };
    },
  };
}

export const spotStore = createSpotStore();
