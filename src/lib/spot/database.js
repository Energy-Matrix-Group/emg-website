// The monthly prices in the national-energy-market database, the table the National Energy Markets dashboard reads for
// its WA spot price. The four NEM_SQL_* settings are the dashboard's, with the same read-only login
// (its docs/sql/create-dashboard-reader.sql). The table holds prices only: no volumes and no auctions.
import { labelOf, periodOf } from './figures.js';

const SETTINGS = ['NEM_SQL_SERVER', 'NEM_SQL_DATABASE', 'NEM_SQL_USER', 'NEM_SQL_PASSWORD'];
const QUERY = `
  SELECT [month], max_price, ave_price, min_price
  FROM dbo.emg_spot_market_daily_price_history
  WHERE ave_price IS NOT NULL
  ORDER BY created_at`;

export const databaseIsSet = (env) => SETTINGS.every((name) => env[name]?.trim());

export async function readDatabasePrices(env) {
  const { default: sql } = await import('mssql');
  const pool = new sql.ConnectionPool({
    server: env.NEM_SQL_SERVER.trim().replace(/^tcp:/i, '').replace(/,1433$/, ''),
    database: env.NEM_SQL_DATABASE.trim(),
    user: env.NEM_SQL_USER.trim(),
    password: env.NEM_SQL_PASSWORD,
    options: { encrypt: true, trustServerCertificate: false },
    connectionTimeout: 30_000,
    requestTimeout: 60_000,
    pool: { max: 1, min: 0 },
  });
  try {
    await pool.connect();
    return (await pool.request().query(QUERY)).recordset;
  } finally {
    await pool.close();
  }
}

// Lays the database's months over the figures. `replace` is false when the figures came from the page, which is the
// newer of the two for a month both have, as on the dashboard.
export function addDatabasePrices(figures, rows, { replace }) {
  const prices = new Map(figures.daily_price.map((r) => [periodOf(r.Month), r]));
  const history = new Map(figures.price_history_months.map((r) => [r.period, r]));
  const firstWithHistory = figures.price_history_months.find((r) => r.avg !== null)?.period ?? '';
  for (const row of rows) {
    const period = periodOf(String(row.month).trim());
    const [max, avg, min] = [row.max_price, row.ave_price, row.min_price].map((v) => (v === null ? null : Number(v)));
    if (!period || !(avg > 0) || (prices.has(period) && !replace)) continue;
    const text = (v) => (v === null ? '-' : String(v));
    prices.set(period, { Month: labelOf(period), 'Max Price': text(max), 'Ave Price': text(avg), 'Min Price': text(min) });
    if (period >= firstWithHistory) history.set(period, { period, max, avg, min });
  }
  const inOrder = (map) => [...map].sort(([a], [b]) => a.localeCompare(b)).map(([, row]) => row);
  return { ...figures, daily_price: inOrder(prices), price_history_months: inOrder(history) };
}
