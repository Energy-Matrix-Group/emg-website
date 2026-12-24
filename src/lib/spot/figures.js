// The spot market figures, in the shape the charts read (src/scripts/spot-charts.js) and the National Energy Markets
// dashboard scrapes from the page:
//   daily_price            each month's highest, average and lowest traded price ($/GJ), from July 2009
//   monthly_volume         each month's total traded quantity (TJ)
//   daily_volume           each month's highest, average and lowest day (TJ)
//   forecast               each month's auction price and quantity beside what was then traded, from October 2012
//   price_history_months   the prices again as numbers, for the price history table. Null before November 2015
//   bid_scheduled_months   each month's auction: what was bid, what was scheduled, and the backup price
// months.js fills them all from one entry. The older months came from separate tables and do not all agree, so none is
// worked out from another here.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const PRICE = ['Max Price', 'Ave Price', 'Min Price'];
export const TOTAL = ['Total Monthly Quantity'];
export const DAILY = ['Max Daily Quantity', 'Ave Daily Quantity', 'Min Daily Quantity'];
export const FORECAST = ['Actual Ave Price', 'Actual Quantity', 'Forecast Ave Price', 'Forecast Quantity'];
export const HISTORY = ['max', 'avg', 'min'];
export const AUCTION = ['bid_qty', 'bid_avg', 'bid_high', 'bid_low', 'schd_qty', 'schd_avg', 'schd_high', 'schd_low', 'backup'];

// 'Jul-09' to '2009-07', and back. A label that is not a month is null.
export function periodOf(label) {
  const m = /^([A-Z][a-z]{2})-(\d{2})$/.exec(String(label));
  const month = m ? MONTHS.indexOf(m[1]) + 1 : 0;
  return month ? `20${m[2]}-${String(month).padStart(2, '0')}` : null;
}
export const labelOf = (period) => `${MONTHS[Number(period.slice(5)) - 1]}-${period.slice(2, 4)}`;

// '$6.24' to 6.24, and '-' or nothing to null. Anything else is NaN, which checkFigures refuses.
export function figure(value) {
  if (value === null || value === undefined) return null;
  const text = String(value).replace(/[$,\s]/g, '');
  if (text === '-') return null;
  return text === '' ? NaN : Number(text);
}

function checkList(data, key, fields, periodOfRow) {
  const rows = data?.[key];
  if (!Array.isArray(rows) || rows.length < 12) throw new Error(`${key} is missing or holds fewer than 12 months`);
  for (const row of rows) {
    const period = periodOfRow(row);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period ?? '')) throw new Error(`${key} has a month that reads "${row?.Month ?? row?.period}"`);
    for (const field of fields) {
      if (!(field in row)) throw new Error(`${key} has no "${field}" for ${period}`);
      if (Number.isNaN(figure(row[field]))) throw new Error(`${key}, ${period}: "${field}" reads "${row[field]}"`);
    }
  }
  return rows.map((row) => Object.fromEntries(['Month' in row ? 'Month' : 'period', ...fields].map((f) => [f, row[f]])));
}

// Returns only the lists and fields named above, or throws saying which figure is not one. A changed or half-loaded
// source is refused whole, so the page keeps the last good figures.
export function checkFigures(data) {
  const byLabel = (row) => periodOf(row?.Month);
  const byPeriod = (row) => row?.period;
  return {
    daily_price: checkList(data, 'daily_price', PRICE, byLabel),
    forecast: checkList(data, 'forecast', FORECAST, byLabel),
    monthly_volume: checkList(data, 'monthly_volume', TOTAL, byLabel),
    daily_volume: checkList(data, 'daily_volume', DAILY, byLabel),
    price_history_months: checkList(data, 'price_history_months', HISTORY, byPeriod),
    bid_scheduled_months: checkList(data, 'bid_scheduled_months', AUCTION, byPeriod),
  };
}

// The same figures as plain months, for /api/spot-market.json. The names are the ones the National Energy Markets
// dashboard's own /spot-market answer uses, so it can read this in place of scraping the page.
export function summarise(data) {
  const rowsBy = (rows) => new Map(rows.map((r) => [periodOf(r.Month), r]));
  const totals = rowsBy(data.monthly_volume);
  const daily = rowsBy(data.daily_volume);
  const months = data.daily_price.map((r) => {
    const month = periodOf(r.Month);
    const day = daily.get(month);
    return {
      month,
      maxPrice: figure(r['Max Price']),
      avgPrice: figure(r['Ave Price']),
      minPrice: figure(r['Min Price']),
      totalTj: figure(totals.get(month)?.['Total Monthly Quantity']),
      maxDailyTj: figure(day?.['Max Daily Quantity']),
      avgDailyTj: figure(day?.['Ave Daily Quantity']),
      minDailyTj: figure(day?.['Min Daily Quantity']),
    };
  }).sort((a, b) => a.month.localeCompare(b.month));
  const auctions = data.bid_scheduled_months.map((a) => ({
    month: a.period,
    bidTj: figure(a.bid_qty),
    bidAvg: figure(a.bid_avg),
    bidHigh: figure(a.bid_high),
    bidLow: figure(a.bid_low),
    scheduledTj: figure(a.schd_qty),
    scheduledAvg: figure(a.schd_avg),
    scheduledHigh: figure(a.schd_high),
    scheduledLow: figure(a.schd_low),
    backupPrice: figure(a.backup),
  })).sort((a, b) => a.month.localeCompare(b.month));
  return { months, auctions, latest: months.at(-1), current: auctions.at(-1) };
}
