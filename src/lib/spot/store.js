// Holds the spot market figures the site is showing. They are the files in data/spot-market. When the market database is
// set up, any newer month's prices are added from it, in the background: a visitor never waits on it for more than
// FIRST_WAIT_MS, and a failed read leaves the last good prices up.
import { readCsvFigures } from './csv-files.js';
import { addDatabasePrices, databaseIsSet, readDatabasePrices } from './database.js';

const REFRESH_MS = 6 * 60 * 60 * 1000; // The figures change once a month.
const RETRY_MS = 15 * 60 * 1000;
const FIRST_WAIT_MS = 4000;

export function createSpotStore({ env = process.env, readFiles = readCsvFigures, readPrices = readDatabasePrices, log = console } = {}) {
  let lastPrices = null;
  let current = null;
  let first = null;

  async function refresh() {
    let ok = true;
    const files = await readFiles();
    if (databaseIsSet(env)) {
      try {
        lastPrices = await readPrices(env);
      } catch (error) {
        ok = false;
        log.error(`Spot market: could not read the database. ${error?.message ?? error}`);
      }
    }
    current = {
      figures: lastPrices ? addDatabasePrices(files, lastPrices) : files,
      from: lastPrices ? ['files', 'database'] : ['files'],
      readAt: new Date().toISOString(),
      failed: ok ? [] : ['database'],
    };
    return ok;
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
